// Recordings are small, local, fixed takes. The live game never needs a
// credential or a round trip to a speech service. Never read player text.
// The cab and transporter only announce their own state. The names are
// also the allowlist for the server and the input to the offline renderer.
export const announcements = {
  arriving: 'Lift arriving.',
  closing: 'Doors closing.',
  citydeck: 'City level.',
  lowerdeck: 'Lower level.',
  coildeck: 'Coil level.',
  transport: 'Transporter engaged.',
  cleared: 'Departure confirmed.',
  beacon: 'Emergency beacon.',
}
const gainFor = {
  ...Object.fromEntries(Object.keys(announcements).map((k) => [k, 0.88])),
  snuge: 1,
  kwish: 1,
  drivel: 1,
  snaack: 1,
  bilge: 0.73,
  moolkoo: 1.17,
  quorum: 1.47,
  rommus: 0.68,
  ruckus: 1.52,
  wapple: 1.09,
}

export function speakers(ctx, bus, duck) {
  const cache = new Map(),
    live = new Set()
  function load(clip) {
    if (!Object.hasOwn(gainFor, clip)) return
    if (!cache.has(clip)) {
      cache.set(
        clip,
        (async () => {
          const r = await fetch('/voice/' + clip + '.mp3')
          if (!r.ok) throw Error('Recording unavailable')
          const buf = await ctx.decodeAudioData(await r.arrayBuffer())
          // Follow syllables rather than using the same oscillation for every
          // object. A short loudness envelope also works on older mobile Safari.
          const samples = buf.getChannelData(0),
            step = Math.round(buf.sampleRate / 30)
          const beats = new Float32Array(Math.ceil(samples.length / step))
          for (let i = 0; i < samples.length; i += step) {
            let sum = 0
            for (let j = i; j < Math.min(samples.length, i + step); j += 4) sum += samples[j] * samples[j]
            beats[i / step] = Math.min(1, Math.sqrt((sum * 4) / step) * gainFor[clip] * 5.8)
          }
          return { buf, beats }
        })().catch(() => {
          cache.delete(clip)
          return null
        }),
      )
    }
    return cache.get(clip)
  }
  function play({ clip, delay }, pan, gain) {
    const queued = ctx.currentTime
    let src,
      gate,
      panner,
      beats,
      when = queued + delay
    function done() {
      if (!live.delete(done)) return
      if (!live.size) duck.gain.setTargetAtTime(1, ctx.currentTime, 0.24)
    }
    live.add(done)
    load(clip)
      ?.then((take) => {
        if (!live.has(done)) return
        if (!take || document.hidden || ctx.currentTime > when + 0.41) return done()
        when = Math.max(ctx.currentTime + 0.005, when)
        beats = take.beats
        src = ctx.createBufferSource()
        src.buffer = take.buf
        gate = ctx.createGain()
        gate.gain.value = gainFor[clip] * gain
        panner = ctx.createStereoPanner?.() || ctx.createGain()
        if (panner.pan) panner.pan.value = pan
        src.connect(gate).connect(panner).connect(bus)
        src.onended = () => {
          panner.disconnect()
          done()
        }
        duck.gain.setTargetAtTime(0.44, ctx.currentTime, 0.115)
        src.start(when)
      })
      .catch(done)
    const stop = () => {
      if (!live.has(done)) return
      if (src) {
        gate.gain.setTargetAtTime(0, ctx.currentTime, 0.012)
        src.stop(ctx.currentTime + 0.047)
      }
      done()
    }
    done.stop = stop
    return {
      stop,
      beat: () => {
        if (!beats || !live.has(done)) return
        const f = (ctx.currentTime - when) * 30,
          i = Math.floor(f),
          s = f - i
        return (beats[i] ?? 0) * (1 - s) + (beats[i + 1] ?? 0) * s
      },
    }
  }
  return {
    play,
    load,
    clear() {
      for (const v of live) v.stop()
    },
  }
}
