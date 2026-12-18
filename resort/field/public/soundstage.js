// A voice takes the direct path plus a much quieter group of reflections.
// Seconds to decay, first reflection (ms), high cut on returning sound.
const rooms = {
  visor: [0.115, 5, 4450],
  cabin: [0.32, 11, 3510],
  plaza: [0.78, 26, 4080],
  stone: [1.18, 39, 3450],
  leaves: [0.49, 32, 2440],
}
const forest = (zone) => zone === 'jungle' || zone === 'storm'
const surface = (zone) => (forest(zone) ? 'leaves' : zone === 'city' || zone === 'port' ? 'plaza' : 'stone')

// The spoken takes are already matched within each family. The ancient
// stones in particular have a long decay printed into the recording.
function voice(clip, zone, kind) {
  if (clip === 'welcome') return { level: 0.261, room: 'plaza', send: 0.33, low: 219, high: 5260, dip: 0.8 }
  if (kind === 'guest') return { level: 0.704, room: 'visor', send: 0.115, low: 94, high: 9700, dip: 0.91 }
  if (kind === 'lift') return { level: 0.368, room: 'cabin', send: 0.33, low: 211, high: 4750, dip: 0.86 }
  if (clip.startsWith('echo'))
    return { level: 0.339, room: 'stone', send: 0.143, low: 110, high: 7900, dip: 0.81 }
  if (kind === 'clue')
    return {
      level: 0.227,
      room: clip === 'oracle' ? 'stone' : 'leaves',
      send: 0.105,
      low: 86,
      high: 7600,
      dip: 0.83,
    }
  if (clip.startsWith('reel'))
    return { level: 0.39, room: 'plaza', send: 0.15, low: 130, high: 7000, dip: 0.84 }
  if (kind === 'room')
    return {
      level: 0.336,
      room: clip === 'wordcall' || clip.startsWith('count') ? 'stone' : surface(zone),
      send: 0.206,
      low: 117,
      high: 7600,
      dip: 0.9,
    }
  return {
    level: 0.297,
    room: surface(zone),
    send: forest(zone) ? 0.18 : 0.29,
    low: 150,
    high: 6650,
    dip: 0.86,
  }
}

// Two different reflection patterns keep the spoken centre stable on
// headphones. A little diffuse energy fills in between the first bounces.
function response(ctx, room) {
  const [decay, first] = rooms[room],
    rate = ctx.sampleRate
  const impulse = ctx.createBuffer(2, Math.ceil(rate * decay), rate)
  let seed = first * 113
  for (let c = 0; c < 2; c++) {
    const a = impulse.getChannelData(c)
    const start = Math.floor(rate * first * 0.001)
    const slope = -6.91 / (a.length - start)
    for (let i = start; i < a.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
      const f = i - start
      a[i] = (seed / 2147483648 - 1) * Math.exp(slope * f) * Math.min(1, f / (start * 1.2))
    }
    // Normalise separately from the discrete reflections. No automatic
    // reverb gain correction when Safari changes the hardware sample rate.
    const norm = 0.63 / Math.sqrt(a.reduce((sum, x) => sum + x * x, 0))
    for (let i = start; i < a.length; i++) a[i] *= norm
    a[Math.floor(start * (c ? 1.23 : 1))] += 0.61
    a[Math.floor(start * (c ? 1.66 : 2.03))] -= 0.38
    a[Math.floor(start * (c ? 2.9 : 2.37))] += 0.23
  }
  return impulse
}

export function soundstage(ctx, bus, duck) {
  const returns = new Map(),
    dips = new Set()
  function filter(type, hz) {
    const f = ctx.createBiquadFilter()
    f.type = type
    f.frequency.value = Math.min(hz, ctx.sampleRate * 0.45)
    f.Q.value = 0.58
    return f
  }
  function reflection(room) {
    if (!returns.has(room)) {
      const front = filter('lowpass', rooms[room][2])
      const air = ctx.createConvolver()
      air.normalize = false
      air.buffer = response(ctx, room)
      front.connect(air).connect(bus)
      returns.set(room, { front, air })
    }
    return returns.get(room).front
  }
  // Plan from the actual playback time. A downloaded clip is often queued
  // well before its action. Overlapping lines share one dip. Stopping one cancels its future ramps.
  function music() {
    const now = ctx.currentTime
    const times = new Set([now])
    for (const d of dips) {
      if (d.at > now) times.add(d.at)
      if (d.end > now) times.add(d.end)
    }
    duck.gain.cancelScheduledValues(now)
    for (const time of [...times].sort((a, b) => a - b)) {
      let level = 1
      for (const d of dips) if (d.at <= time && d.end > time) level = Math.min(level, d.level)
      duck.gain.setTargetAtTime(level, time, level === 1 ? 0.31 : 0.137)
    }
  }
  function start(src, { clip, zone, kind, when, offset, gain, pan, cutoff, track }) {
    const v = voice(clip, zone, kind)
    const gate = ctx.createGain()
    const end = when + src.buffer.duration - offset
    const fade = Math.min(0.085, (end - when) * 0.32)
    gate.gain.setValueAtTime(0.4, when)
    gate.gain.linearRampToValueAtTime(1, when + fade)
    gate.gain.setValueAtTime(1, end - fade)
    gate.gain.linearRampToValueAtTime(0, end)
    const high = filter('highpass', v.low)
    const ceiling = filter('lowpass', Math.min(cutoff || Infinity, v.high))
    const trim = ctx.createGain()
    const brightness = ceiling.frequency.value
    trim.gain.value = v.level * gain * (track?.().level ?? 1)
    const out = ctx.createStereoPanner?.() || ctx.createGain()
    if (out.pan) out.pan.value = pan
    src.connect(gate).connect(high).connect(ceiling).connect(trim)
    trim.connect(out).connect(bus)
    const wet = ctx.createGain()
    wet.gain.value = v.send
    trim.connect(wet).connect(reflection(v.room))
    const dip = { at: Math.max(ctx.currentTime, when - 0.09), end, level: v.dip }
    dips.add(dip)
    music()
    let check = when
    return {
      move() {
        if (!track || ctx.currentTime < check) return
        check = ctx.currentTime + 0.065
        const pos = track()
        if (out.pan) out.pan.setTargetAtTime(pos.pan, ctx.currentTime, 0.06)
        ceiling.frequency.setTargetAtTime(brightness * pos.tone, ctx.currentTime, 0.085)
        trim.gain.setTargetAtTime(v.level * gain * pos.level, ctx.currentTime, 0.085)
      },
      stop(immediate = false) {
        const now = ctx.currentTime
        gate.gain.cancelScheduledValues(now)
        if (immediate || now < when) {
          gate.disconnect()
          src.stop()
        } else {
          gate.gain.setTargetAtTime(0, now, 0.016)
          src.stop(now + 0.071)
        }
      },
      finish() {
        dips.delete(dip)
        music()
      },
      disconnect() {
        out.disconnect()
        wet.disconnect()
      },
    }
  }
  function clear() {
    dips.clear()
    duck.gain.cancelScheduledValues(ctx.currentTime)
    duck.gain.setValueAtTime(1, ctx.currentTime)
    for (const { air } of returns.values()) air.disconnect()
    returns.clear()
  }
  return { start, clear }
}
