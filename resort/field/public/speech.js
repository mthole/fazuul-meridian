import { soundstage } from './soundstage.js'
// Recordings are small, local, fixed takes. The live game never needs a
// credential or a round trip to a speech service. Never read player text.
// Only the resort and its machines can make announcements. The names are
// also the allowlist for the server and the input to the offline renderer.
export const greeting = [
  'Welcome to Fazuul, the galaxy’s favorite resort planet.',
  'Our friendly staff will be waiting to greet you at the gate!',
]
export const announcements = {
  welcome: greeting.join(' '),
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
// Cinema tracks include the lead-in. Seek in seconds on the server's scene clock.
// The recordings contain scripted game dialogue only. No guest names or guesses.
export const roomTakes = {
  reel835: 13.959,
  reel836: 13.813,
  reel837: 13.179,
  reel838: 18.394,
  reel840: 15.119,
  reel841: 16.297,
  reel842: 15.669,
  reel843: 19.688,
  reel845: 13.831,
  reel846: 12.179,
  reel847: 13.482,
  reel848: 13.565,
  count1: 0.976,
  count2: 1.115,
  count3: 1.162,
  horizon: 3.234,
  hunger0: 1.564,
  hunger1: 1.564,
  hunger10: 1.613,
  hunger11: 1.564,
  hunger12: 1.467,
  hunger13: 1.613,
  hunger14: 1.564,
  hunger2: 1.613,
  hunger3: 1.711,
  hunger4: 1.369,
  hunger5: 1.613,
  hunger6: 1.418,
  hunger7: 1.467,
  hunger8: 1.418,
  hunger9: 1.418,
  lost: 3.931,
  wordcall: 2.126,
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
// The guest's private asides are short, fixed performances. The index
// pairs two readings of each line with their measured playback trims.
export const asides = {
  wing: 'No flights home. And yet, somehow, my ticket can fly.',
  button: 'A little blue button. Oh, go on then.',
  fit: 'I wonder if these two fit together.',
  think: "Hang on. I think it's trying to think at me.",
  memory: "I've never been there. How can I remember it?",
  here: "You are here. Well, that's half the mystery solved.",
}
export const innerVoices = {
  guest0button: 0.427,
  guest1button: 0.881,
  guest0fit: 0.525,
  guest1fit: 1.035,
  guest0here: 0.442,
  guest1here: 1,
  guest0memory: 0.398,
  guest1memory: 0.989,
  guest0think: 0.442,
  guest1think: 1.059,
  guest0wing: 0.452,
  guest1wing: 0.977,
}
const gainFor = {
  ...innerVoices,
  ...Object.fromEntries(Object.keys(roomTakes).map((k) => [k, 1])),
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
  let aside
  const stage = soundstage(ctx, bus, duck)
  const cache = new Map(),
    live = new Set()
  function load(clip) {
    if (!Object.hasOwn(gainFor, clip)) return
    if (!cache.has(clip)) {
      // Keep only the current and previous long takes decoded on small phones.
      if (clip.startsWith('reel')) {
        const reels = [...cache.keys()].filter((k) => k.startsWith('reel'))
        if (reels.length >= 2) cache.delete(reels[0])
      }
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
  function play({ clip, delay = 0, seek, cutoff, zone, track }, pan, gain, onEnd) {
    if (!Object.hasOwn(gainFor, clip)) return
    const thought = Object.hasOwn(innerVoices, clip)
    if (thought && live.size) return
    if (!thought) aside?.()
    const grace = Object.hasOwn(recitals, clip) ? 1.4 : thought ? 0.92 : 0.41
    const queued = ctx.currentTime
    let src,
      endVerse,
      speaker,
      beats,
      when = queued + delay,
      offset = 0
    function done() {
      if (!live.delete(done)) return
      if (aside === done.stop) aside = undefined
      speaker?.finish()
      endVerse?.()
      onEnd?.()
    }
    live.add(done)
    load(clip)
      ?.then((take) => {
        if (!live.has(done)) return
        if (!take || document.hidden || (seek == null && ctx.currentTime > when + grace)) return done()
        const start = Math.max(ctx.currentTime + 0.005, when)
        // Charge fetch + decoding time to the movie. Never replay the start of
        // a scene to someone who opened the door in the middle of a line.
        if (seek != null) offset = Math.max(0, seek + start - when)
        if (offset >= take.buf.duration) return done()
        when = start
        beats = take.beats
        src = ctx.createBufferSource()
        src.buffer = take.buf
        const kind = thought
          ? 'guest'
          : Object.hasOwn(announcements, clip)
            ? 'lift'
            : Object.hasOwn(recitals, clip)
              ? 'clue'
              : Object.hasOwn(roomTakes, clip)
                ? 'room'
                : 'device'
        speaker = stage.start(src, {
          clip,
          zone,
          kind,
          when,
          offset,
          pan,
          gain: gainFor[clip] * gain,
          cutoff,
          track,
        })
        src.onended = () => {
          speaker.disconnect()
          done()
        }
        src.start(when, offset)
        endVerse = followVerse(ctx, clip, when)
      })
      .catch(done)
    const stop = (immediate = false) => {
      if (!live.has(done)) return
      speaker?.stop(immediate === true)
      done()
    }
    done.stop = stop
    if (thought) aside = stop
    return {
      stop,
      beat: () => {
        if (!beats || !live.has(done)) return
        speaker?.move()
        const f = (ctx.currentTime - when + offset) * 30,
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
      for (const v of live) v.stop(true)
      stage.clear()
    },
  }
}
