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
// Running times include the decay of each room. Only the server selects
// the line. There is no catalogue of undiscovered hints in the browser.
export const recitals = {
  oracle: 11.44,
  stone1: 13.31,
  stone2: 11.92,
  stone3: 9.69,
  stone4: 11.8,
  echo0: 2.3,
  echo1: 3.65,
  echo2: 3.88,
  echo3: 2.16,
  echo4: 3.74,
  echo5: 2.53,
  echo6: 3.56,
  echo7: 2.91,
  echo8: 3.32,
  echo9: 3.14,
}
// Cues are offsets into the mastered takes, independent of fetch time.
const verseStarts = {
  oracle: [0, 2.5, 4.64, 7.27],
  stone1: [0, 3.73, 6.57, 9.65],
  stone2: [0, 2.9, 4.86, 8.36],
  stone3: [0, 2.2, 4.38, 6.79],
  stone4: [0, 2.78, 5.76, 8.55],
}
export function spokenWords(clip, text) {
  const words = text.slice(text.indexOf(':') + 1).trim()
  if (clip === 'oracle')
    return words.split(' ').reduce((out, word, i) => out + (i === 0 ? '' : i % 5 ? ' ' : '\n') + word, '')
  return words
}
function followVerse(ctx, clip, when) {
  const starts = verseStarts[clip]
  if (!starts) return
  let active
  const timers = starts.map((at, i) =>
    setTimeout(
      () => {
        active?.classList.remove('sounding')
        active = document.querySelector(
          'dialog[open] [data-verse="' + clip + '"] em:nth-child(' + (i + 1) + ')',
        )
        active?.classList.add('sounding')
      },
      1000 * (when + at - ctx.currentTime),
    ),
  )
  return () => {
    for (const timer of timers) clearTimeout(timer)
    active?.classList.remove('sounding')
  }
}
export function recital(clip) {
  if (!Object.hasOwn(recitals, clip)) return
  const delay = clip.startsWith('echo') ? 0.64 : clip === 'oracle' ? 0.86 : 0.62
  return { clip, delay, end: delay + recitals[clip] + 1.6 }
}
const gainFor = {
  ...Object.fromEntries(Object.keys(recitals).map((k) => [k, 1])),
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
  function play({ clip, delay }, pan, gain, onEnd) {
    if (!Object.hasOwn(gainFor, clip)) return
    const grace = Object.hasOwn(recitals, clip) ? 1.4 : 0.41
    const queued = ctx.currentTime
    let src,
      endVerse,
      gate,
      panner,
      beats,
      when = queued + delay
    function done() {
      if (!live.delete(done)) return
      if (!live.size) duck.gain.setTargetAtTime(1, ctx.currentTime, 0.24)
      endVerse?.()
      onEnd?.()
    }
    live.add(done)
    load(clip)
      ?.then((take) => {
        if (!live.has(done)) return
        if (!take || document.hidden || ctx.currentTime > when + grace) return done()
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
        endVerse = followVerse(ctx, clip, when)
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
