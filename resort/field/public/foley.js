import { roomScore } from './orchestra.js'
import { duration, revealAt } from './acting.js'

// A short, stereo foley mix per action. Timing uses the same fraction of
// each gesture as the animation, independent of the display's frame rate.
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const pitches = { red: 293.66, purple: 349.23, green: 440, yellow: 523.25, blue: 659.26 }
// Faster steps overlap more, so each one sits further under the score.
export const stepGain = (local, sprint = 0) => (local ? 0.37 : 0.25) * (1 - 0.117 * sprint)
export function foley(ctx, bus) {
  const events = new Set()
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 3.6), ctx.sampleRate)
  let seed = 21017
  const samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) {
    seed = (1664525 * seed + 1013904223) >>> 0
    samples[i] = seed / 2147483648 - 1
  }
  function halt(voice) {
    voice.out.disconnect()
    for (const n of voice.sources) n.stop()
    events.delete(voice)
  }
  function clear() {
    for (const v of events) halt(v)
  }
  // Independent stream so another player's actions don't cycle the
  // left and right boots through a fixed pair of tones.
  let stepSeed = 8173
  const stepNoise = () => (stepSeed = (1664525 * stepSeed + 1013904223) >>> 0) / 4294967296
  let next = 0
  function play(m, { pan = 0, end = pan, gain = 1, cutoff } = {}, time = ctx.currentTime + 0.008) {
    const v = m.what
    if (gain < 0.009) return
    const id = v === 'loss' ? undefined : m.id
    for (const a of events) {
      if (v !== 'walk' && id && a.id === id && a.what !== 'walk' && a.until > time) {
        // A second action replaces the previous pose. Fade its unfinished
        // sounds too, including hits that have not happened yet.
        a.level.gain.setTargetAtTime(0, time, 0.023)
        a.until = time
      }
    }
    while (events.size >= 24) halt(events.values().next().value)
    const len = v === 'room' ? 1 : duration(v, m)
    const seek = v === 'room' ? m.elapsed || 0 : 0
    const level = ctx.createGain()
    level.gain.value = gain
    const out = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain()
    if (out.pan) out.pan.setValueAtTime(clamp(pan, -1, 1), time)
    if (out.pan && !m.pans?.length) {
      out.pan.setValueAtTime(clamp(pan, -1, 1), time + 0.17 * len)
      out.pan.linearRampToValueAtTime(clamp(end, -1, 1), time + 0.73 * len)
    }
    if (cutoff) {
      const veil = ctx.createBiquadFilter()
      veil.type = 'lowpass'
      veil.frequency.value = cutoff
      veil.Q.value = 0.32
      level.connect(veil).connect(out)
    } else level.connect(out)
    out.connect(bus)
    const sources = new Set()
    const event = { sources, id, what: v, level, out, until: time + len }
    function voice(src, amplitude, at, tail, attack, filter) {
      const start = time + (at - seek) * len,
        stop = start + tail
      const a = ctx.createGain()
      a.gain.setValueAtTime(0, start)
      a.gain.linearRampToValueAtTime(amplitude, start + Math.min(attack, tail * 0.87))
      // A rolling sole stays in contact well past the heel strike.
      if (v === 'walk' && attack < tail * 0.49)
        a.gain.exponentialRampToValueAtTime(amplitude * 0.12, start + tail * 0.54)
      a.gain.exponentialRampToValueAtTime(0.00001, stop)
      if (filter) src.connect(filter).connect(a)
      else src.connect(a)
      a.connect(level)
      src.onended = () => {
        sources.delete(src)
        if (!sources.size) {
          out.disconnect()
          events.delete(event)
        }
      }
      events.add(event)
      sources.add(src)
      if (filter) src.start(start, (next++ * 0.199) % 1.12)
      else src.start(start)
      src.stop(stop + 0.01)
    }
    function tune(param, at, tail, f, g) {
      const start = time + (at - seek) * len
      param.setValueAtTime(f, start)
      param.exponentialRampToValueAtTime(g, start + tail * 0.84)
    }
    function tone(at, hz, to, tail, amp, rise = 0.008, type = 'sine') {
      if (at < seek) return
      const n = ctx.createOscillator()
      n.type = type
      tune(n.frequency, at, tail, hz, to)
      voice(n, amp, at, tail, rise)
    }
    function air(at, hz, to, tail, amp, rise = 0.012, q = 1) {
      if (at < seek) return
      const n = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter()
      n.buffer = noise
      filter.type = 'bandpass'
      filter.Q.value = q
      tune(filter.frequency, at, tail, hz, to)
      voice(n, amp, at, tail, rise, filter)
    }
    function bell(at, f, amp = 0.075, tail = 0.9) {
      tone(at, f, f, tail, amp)
      tone(at, f * 2.02, f * 2.01, tail * 0.63, amp * 0.38, 0.004)
      tone(at, f * 4.19, f * 4.19, tail * 0.37, amp * 0.17, 0.004)
    }
    function snap(at, pitch = 1, volume = 1) {
      air(at, 3620 * pitch, 940, 0.099, 0.275 * volume, 0.002, 0.77)
      tone(at, 835 * pitch, 273 * pitch, 0.094, 0.128 * volume, 0.002, 'triangle')
      tone(at + 0.015, 175 * pitch, 83, 0.116, 0.121 * volume, 0.005)
    }
    function thump(at, g = 1) {
      tone(at, 155, 48, 0.29, g * 0.157, 0.006)
      air(at, 406, 93, 0.231, g * 0.334, 0.009, 0.52)
    }
    function slide(at = 0.09, g = 1) {
      air(at, 431, 1988, 0.39, 0.129 * g, 0.163, 0.69)
    }
    function miss(at = 0.54) {
      tone(at, 213, 104, 0.267, 0.115, 0.009, 'triangle')
      tone(at + 0.074, 165, 83, 0.317, 0.109, 0.014, 'triangle')
      air(at, 860, 128, 0.287, 0.128)
    }
    function echo(atTime = (x) => x) {
      const rising = m.vision === 'stars',
        orbit = m.vision === 'galaxies'
      const count = m.vision === 'dancers' ? 6 : 4
      for (let i = 0; i < count; i++) {
        const f = [277.18, 329.63, 415.3, 554.37][i % 4]
        const at = atTime(0.254 + (0.458 * i) / count)
        tone(at, f, rising ? f * 3 : orbit ? f * 1.5 : f, 0.727, 0.056, 0.116)
        if (count === 6) thump(at, 0.239)
      }
      if (m.vision === 'particles') air(atTime(0.487), 5865, 501, 1.2, 0.137, 0.111, 0.83)
    }
    const pitch = pitches[m.tone] ?? [392, 440, 493.88, 587.33, 659.26][(m.k ?? 0) % 5]
    const failed = m.bad
    switch (v) {
      case 'holiday':
        bell(0, 587.33, 0.052, 1.35)
        bell(0.2 / len, 880, 0.043, 1.17)
        break
      case 'resortBeam':
        air(0, 410, 2450, 0.92, 0.072, 0.36, 0.71)
        for (const f of [162, 324, 486]) tone(0, f, f * 2.26, 0.92, 0.016, 0.44)
        thump(0.47 / len, 0.33)
        bell(0.52 / len, 1174.66, 0.021, 0.87)
        break
      case 'deskBell':
        snap(0, 1.23, 0.193)
        bell(0.016, 1107.6, 0.048, 1.93)
        tone(0.018, 1111, 1111, 1.45, 0.014)
        break
      case 'flaps':
        snap(0, 0.56, 0.38)
        for (let i = 0; i < 19; i++) {
          const at = (0.06 + i * 0.045 + 0.006 * Math.cos(i * 1.7)) / len
          const f = 1 + 0.24 * Math.sin(i * 12.1)
          air(at, 3100 * f, 1100, 0.069, 0.071, 0.0018, 0.69)
          tone(at, 580 * f, 276, 0.061, 0.031, 0.0017, 'triangle')
        }
        snap(0.916 / len, 0.48, 0.51)
        bell(0.982 / len, 329.63, 0.043, 0.93)
        bell(1.196 / len, 220, 0.04, 1.19)
        break
      case 'paper':
      case 'crease':
        for (const at of [0, 0.166, 0.288]) {
          air(at / len, 4100, 1690, 0.244, 0.044, 0.074, 0.71)
          air(at / len, 758, 432, 0.219, 0.079, 0.069, 0.62)
        }
        if (v === 'crease') {
          snap(0.351 / len, 1.49, 0.18)
          air(0.42 / len, 488, 1497, 1.18, 0.054, 0.345, 0.63)
        }
        break
      case 'paperFlight':
        bell(0, 587.33, 0.03, 1.22)
        bell(0.24 / len, 880, 0.026, 1.14)
        bell(0.51 / len, 1174.66, 0.015, 1.11)
        break
      case 'room':
        roomScore(m, {
          tone,
          air,
          bell,
          thump,
          slide,
          snap,
          pan(at, value) {
            if (out.pan && value != null && at >= seek)
              out.pan.linearRampToValueAtTime(clamp(value, -1, 1), time + at - seek)
          },
        })
        break
      case 'recall':
        break
      case 'recital': {
        const sec = (s) => s / len
        const clip = m.vocal.clip
        if (clip === 'oracle') {
          tone(sec(0.07), 59, 73, 2.84, 0.068, 0.39, 'triangle')
          air(sec(0.41), 252, 1381, 1.56, 0.19, 0.35, 0.67)
          for (let i = 0; i < 7; i++) snap(sec(0.48 + i * 0.097), 0.41 + 0.15 * (i % 4), 0.13)
        } else if (clip.startsWith('stone')) {
          const n = Number(clip.at(-1))
          const f = [0, 98, 123.47, 146.83, 82.41][n]
          air(sec(0.019), 191, 94, 0.73, 0.23, 0.18, 0.46)
          tone(sec(0.028), f * 0.85, f, 1.36, 0.102, 0.22, 'triangle')
          if (n === 3) for (let j = 0; j < 5; j++) snap(sec(0.081 + j * 0.075), 0.28, 0.49)
          if (n === 4) thump(sec(0.219), 0.82)
          bell(sec(0.413), f * 3, 0.035, 1.81)
        } else {
          // Narrow the moving air to the listener's right ear.
          air(sec(0.04), 691, 4398, 0.775, 0.103, 0.204, 0.7)
          tone(sec(0.09), 311, 784, 0.688, 0.028, 0.326)
          if (out.pan) {
            out.pan.cancelScheduledValues(time)
            out.pan.setValueAtTime(-0.71, time)
            out.pan.linearRampToValueAtTime(0.1, time + 0.61)
          }
        }
        break
      }
      case 'loss':
        if (m.cause === 'steam') {
          for (let j = 0; j < 4; j++)
            tone(0.079 + j * 0.069, 175 + 28 * j, 450 + 105 * j, 0.168, 0.083, 0.024)
          air(0.299, 1264, 4671, 1.21, 0.241, 0.144, 0.42)
          air(0.418, 3948, 2268, 0.853, 0.117, 0.165, 1.54)
        } else if (m.cause === 'beam') {
          for (const hz of [596, 604]) tone(0.085, hz, 1568, 0.734, 0.041, 0.311)
          snap(0.415, 1.52, 0.66)
          tone(0.432, 2121, 251, 0.4, 0.076, 0.052, 'triangle')
          air(0.466, 4742, 493, 0.526, 0.212, 0.04)
        } else if (m.cause === 'wongum') {
          for (const f of [305, 458, 917]) tone(0.061, f, 53, 0.977, 0.069, 0.592)
          air(0.036, 2551, 144, 0.939, 0.212, 0.54, 0.42)
          thump(0.492, 0.85)
          tone(0.52, 211, 969, 0.153, 0.067, 0.016)
        } else {
          for (let i = 0; i < 3; i++) tone(0.017 + i * 0.131, 830 - i * 127, 239, 0.493, 0.063, 0.253)
          air(0.413, 4215, 482, 0.263, 0.391, 0.002, 0.34)
          snap(0.431, 1.77, 1.04)
          snap(0.451, 0.51, 0.73)
          thump(0.456, 0.87)
          bell(0.551, 987.77, 0.044, 0.83)
        }
        break

      case 'press':
      case 'switch':
      case 'touch':
      case 'slap':
        air(0.127, 639, 1641, 0.23, 0.089, 0.07)
        snap(0.399, v === 'switch' ? 0.73 : v === 'slap' ? 0.46 : 1, v === 'touch' ? 0.46 : 1)
        if (v === 'slap') thump(0.407)
        if (v === 'switch') tone(0.411, 93, 68, 0.46, 0.105, 0.012, 'triangle')
        if (!failed) bell(0.436, pitch, 0.067, v === 'press' ? 0.596 : 0.878)
        if (v === 'press' || v === 'switch') snap(0.558, 1.34, 0.53)
        break
      case 'feed':
        if (failed) {
          slide(0.23, 0.61)
          snap(0.602, 0.916, 0.531)
          if ([290, 330, 346, 351].includes(m.room)) {
            tone(0.608, 185, 735, 0.211, 0.071, 0.038, 'triangle')
            tone(0.632, 209, 116, 0.242, 0.049, 0.011)
          } else air(0.621, 2060, 613, 0.263, 0.128)
          break
        }
        slide(0.18)
        snap(0.571, 0.6)
        thump(0.623)
        if (!failed) {
          tone(0.61, 107, 313, 0.477, 0.094, 0.081, 'triangle')
          bell(0.726, 659)
          if (m.out != null) bell(0.794, 988, 0.05)
        }
        break
      case 'combine':
      case 'split': {
        const make = v === 'combine'
        slide(0.086, 0.51)
        for (const f of [0.976, 1.024]) {
          tone(0.12, (make ? 162 : 493) * f, make ? 493 : 196, 0.76, 0.063, 0.591)
        }
        air(0.157, 240, 3200, 0.693, 0.215, 0.52, 0.8)
        snap(0.467, make ? 1 : 0.73)
        thump(0.49, 0.79)
        if (!failed) {
          const notes = make ? [293.66, 440, 587.33, 880] : [880, 587.33, 440]
          for (const [i, f] of notes.entries()) bell(0.489 + i * 0.046, f, 0.066, 0.868 - i * 0.06)
          air(0.468, 4544, 941, 0.507, 0.101, 0.026)
        }
        break
      }
      case 'think':
        air(0.021, 365, 1940, 1.39, 0.084, 0.715, 0.33)
        tone(0.038, 138.59, 277.18, 1.61, 0.065, 0.646)
        for (const [i, f] of [554.37, 830.61, 1108.73].entries()) {
          tone(0.14 + i * 0.126, f * 0.997, f * 1.003, 1.12, 0.064, 0.053)
          tone(0.14 + i * 0.126, f * 2.006, f * 2, 0.864, 0.018, 0.032)
        }
        if (!failed) bell(0.55, 1396.91, 0.037, 1.25)
        // A fine second layer for the thinker alone. The shared rising
        // chime above reveals no detail about the scene or its subject.
        if (m.vision === 'coils') {
          for (let i = 0; i < 4; i++) {
            const t = 0.274 + i * 0.067
            tone(t, 76 + i * 37, 110 * (1 + i * 0.5), 0.507, 0.061, 0.034, 'triangle')
            bell(t, 330 * (1 + i * 0.5), 0.036, 0.652)
          }
        } else if (m.vision === 'tower') {
          air(0.173, 483, 3340, 2.31, 0.103, 0.953, 0.64)
          for (const [i, f] of [523.25, 783.99, 1567.98].entries())
            bell(0.341 + i * 0.122, f, 0.049 - i * 0.01, 1.12)
        } else if (m.vision === 'hunter') {
          air(0.245, 75, 403, 1.36, 0.171, 0.89, 0.65)
          tone(0.34, 111, 242, 1.03, 0.074, 0.45, 'triangle')
          snap(0.572, 0.56, 0.83)
          snap(0.612, 0.39, 0.56)
          thump(0.618, 0.616)
        } else if (m.vision === 'probe') {
          for (let j = 0; j < 3; j++) {
            const at = 0.31 + j * 0.151
            tone(at, 305, 915, 0.461, 0.039, 0.22)
            tone(at + 0.075, 997, 526, 0.422, 0.054, 0.02)
          }
        } else if (m.vision === 'statues') {
          air(0.218, 1244, 264, 2.68, 0.087, 1.174, 1.3)
          for (const [i, f] of [293.66, 369.99, 440, 554.37].entries())
            tone(0.235 + i * 0.102, f, f * 1.004, 1.06, 0.061, 0.219)
        } else if (m.vision === 'haze' || m.vision === 'contact') {
          for (let i = 0; i < 4; i++) {
            const hz = m.vision === 'contact' ? 784 : 620 + i * 44
            tone(0.306 + i * 0.081, hz, 523.25, 0.312, 0.058 / (i * 0.51 + 1), 0.025)
          }
        } else if (m.vision) echo()
        break
      case 'radio':
        air(0, 1371, 1104, 0.23, 0.032, 0.019, 2.7)
        tone(0.013, 688, 706, 0.157, 0.047, 0.011, 'triangle')
        tone(0.108, 1051, 1062, 0.263, 0.041, 0.012, 'triangle')
        break
      case 'ray': {
        const h = m.high ? 1.13 : 0.91
        if (m.fright) {
          // A snap of the fins and two thin descending alarm calls.
          for (const t of [0, 0.162, 0.269]) air(t, 720, 2216, 0.29, 0.088, 0.037, 0.7)
          for (const t of [0.03, 0.143]) tone(t, 1868 * h, 682 * h, 0.178, 0.036, 0.014, 'triangle')
        } else {
          // Pitch slides up and curls back, like a curious question.
          air(0, 1547, 2683, 0.51, 0.031, 0.066, 4)
          for (const [at, from, to, hold] of [
            [0, 775, 1312, 0.186],
            [0.139, 1298, 896, 0.243],
            [0.391, 976, 1768, 0.341],
          ]) {
            tone(at, from * h, to * h, hold, 0.054, 0.049)
            tone(at + 0.008, from * h * 1.502, to * h * 1.51, hold * 0.87, 0.014, 0.077)
          }
        }
        break
      }
      case 'sign':
        for (let i = 0; i < 5; i++) {
          const t = 0.339 + i * 0.207
          air(t, 1386 + i * 117, 3640 - i * 186, 0.101, 0.073, 0.007, 0.84)
          tone(t, 1173 + i * 36, 1582, 0.071, 0.011, 0.012, 'triangle')
        }
        bell(1.45, 1046.5, 0.047, 0.47)
        break
      case 'read':
      case 'study':
      case 'inspect':
        air(0.048, 760, 2808, 0.323, 0.13, 0.119, 0.59)
        tone(0.109, 395, 721, 0.34, 0.055, 0.057)
        if (v === 'inspect') {
          // Texture responses are performed once, as the object tips into the light.
          // None of these samples is an actual device action or a notebook clue.
          switch (m.k) {
            case 2:
            case 12:
            case 23:
              air(0.31, 843, 3946, 0.64, 0.094, 0.21, 1.45)
              for (let i = 0; i < 3; i++)
                tone(0.33 + i * 0.17, 1816 + i * 81, 1760 + i * 81, 0.227, 0.016, 0.03)
              break
            case 8:
              tone(0.28, 215, 515, 0.522, 0.052, 0.14)
              break
            case 11:
              air(0.29, 234, 773, 0.38, 0.213, 0.121, 1.41)
              tone(0.37, 94, 158, 0.328, 0.052, 0.082)
              break
            case 13:
              for (const t of [0.246, 0.641])
                tone(t, 337, t > 0.4 ? 376 : 522, 0.19, 0.051, 0.023, 'triangle')
              break
            case 15:
              tone(0.206, 67, 187, 0.77, 0.061, 0.21, 'triangle')
              air(0.24, 338, 1986, 0.59, 0.126, 0.124, 2.68)
              thump(0.683, 0.69)
              snap(0.718, 0.81, 0.33)
              break
            case 18:
            case 52:
              bell(0.41, 1266, 0.032, 0.71)
              bell(0.61, 1552, 0.025, 0.51)
              break
            case 19:
              air(0.23, 2115, 5329, 0.482, 0.071, 0.091)
              break
            case 21:
              for (const t of [0.319, 0.736]) {
                snap(t, 0.91, 0.682)
                bell(t, 689, 0.049, 0.333)
              }
              break
            case 32:
            case 38:
              tone(0.126, 167, 59, 0.74, 0.077, 0.272, 'triangle')
              thump(0.684, 0.54)
              break
            case 35:
              tone(0.348, 441, 881, 0.483, 0.056, 0.135)
              break
            case 49:
              for (const t of [0.279, 0.648]) air(t, 4400, 2381, 0.141, 0.108, 0.006, 1.381)
              break
            case 58:
              tone(0.329, 110, 237, 0.34, 0.071, 0.091)
              tone(0.623, 232, 107, 0.275, 0.051, 0.068)
              break
            case 60:
              tone(0.296, 265, 516, 0.24, 0.026, 0.045, 'triangle')
              tone(0.55, 516, 265, 0.32, 0.026, 0.044, 'triangle')
              break
            case 61:
              for (const t of [0.366, 0.626]) tone(t, 846, 823, 0.151, 0.041, 0.016)
              break
            case 63:
              tone(0.319, 220, 441, 0.291, 0.043, 0.038, 'triangle')
              break
            case 64:
              air(0.258, 231, 765, 0.634, 0.173, 0.229, 0.69)
              break
            case 68:
              if (out.pan) {
                out.pan.linearRampToValueAtTime(clamp(pan - 0.36, -1, 1), time + 0.331 * len)
                out.pan.linearRampToValueAtTime(clamp(pan + 0.36, -1, 1), time + 0.688 * len)
              }
              for (const t of [0.173, 0.486]) {
                for (let j = 0; j < 5; j++) snap(t + 0.037 * j, 1.37 - 0.131 * j, 0.163)
                thump(t + 0.183, 0.37)
              }
              break
          }
        } else if (v === 'read' && [6, 9, 29].includes(m.k)) {
          air(0.29, 721, 3201, 0.49, 0.072, 0.118, 2.5)
          bell(0.556, { 6: 587.33, 9: 659.25, 29: 783.99 }[m.k], 0.037, 0.432)
        }
        if (v !== 'inspect') {
          air(0.253, 3581, 741, 0.495, 0.109, 0.154, 0.48)
          tone(0.38, 720, 724, 0.371, 0.038)
          tone(0.585, 923, 926, 0.448, 0.047)
        }
        break
      case 'kick':
        slide(0.227, 1.33)
        thump(0.425, 1.51)
        snap(0.428, 0.81, 0.71)
        if ([34, 44, 65].includes(m.k) && m.out != null) {
          snap(0.337, 1.42, 0.73)
          snap(0.516, 0.79, 0.81)
          bell(0.574, 611, 0.071)
          break
        }
        if (m.outcome?.clip === 'ruckus') {
          // Three distinct notes between the thud and the dry punchline.
          for (const [i, hz] of [392, 659.25, 523.25].entries()) bell(0.513 + i * 0.119, hz, 0.096, 0.32)
        } else {
          if (!failed) tone(0.438, 233, 963, 0.49, 0.071, 0.025, 'triangle')
          snap(0.874, 0.75, 0.43)
        }
        break
      case 'crack':
        for (let j = 0; j < 5; j++) snap(0.375 + j * 0.017, 0.77 + j * 0.19, 0.56)
        if (!failed) bell(0.571, 1046.5)
        break
      case 'aim':
        if (m.response === 'antenna') {
          snap(0.196, 0.91, 0.27)
          break
        }
        if ([28, 36, 46].includes(m.k) && m.out != null) {
          tone(0.132, 271, 734, 0.241, 0.047, 0.024)
          snap(0.386, 1.432, 0.611)
          bell(0.474, 754, 0.051)
        }
        tone(0.112, 126, 422, 0.425, 0.092, 0.29, 'triangle')
        air(0.301, 3133, 710, 0.417, 0.142, 0.018)
        tone(0.291, 1510, 211, 0.387, 0.068, 0.012, 'triangle')
        if (!failed && !m.response) bell(0.46, pitch, 0.059)
        if (m.out != null) snap(0.87, 1.13)
        break
      case 'wheel':
        air(0.053, 166, 575, 1.31, 0.217, 0.411, 0.77)
        tone(0.082, 78, 211, 1.35, 0.072, 0.32, 'triangle')
        // The room owns the decelerating clicks, even when the spinner is cloaked.
        break
      case 'take':
      case 'drop':
      case 'give':
      case 'throw':
      case 'shuffle': {
        const grab = v === 'take',
          swap = v === 'shuffle'
        if (v === 'give' || v === 'throw') snap(0.13, 0.89, 0.37)
        air(grab ? 0.077 : 0.234, grab ? 473 : 1310, grab ? 1917 : 401, 0.55, 0.169, 0.254, 0.7)
        if (v === 'throw') tone(0.27, 608, 203, 0.501, 0.069, 0.12)
        if (swap) {
          slide(0.309)
          snap(0.295, 1, 0.51)
        }
        const hit = swap ? 0.704 : 0.776
        if (v === 'drop') thump(hit)
        snap(hit, v === 'drop' ? 0.76 : 1.04, 0.71)
        if (!failed && !swap) bell(hit + 0.035, v === 'drop' ? 246.94 : pitch, 0.062, 0.603)
        break
      }
      case 'wave':
      case 'salute':
      case 'bow':
      case 'sit':
      case 'shrug':
      case 'spin':
        slide(0.047)
        if (v === 'wave' || v === 'salute') {
          tone(0.213, 440, 659, 0.229, 0.074, 0.039)
          if (v === 'wave') {
            slide(0.379, 0.69)
            tone(0.42, 659, 987.77, 0.263, 0.068, 0.049)
          }
        } else if (v === 'spin') air(0.16, 3004, 413, 0.737, 0.209, 0.329, 0.52)
        else {
          snap(0.324, 0.85, 0.34)
          air(0.661, 1826, 443, 0.293, 0.122, 0.104)
        }
        break
      case 'clap':
      case 'applaud': {
        const n = v === 'clap' ? 3 : 4
        for (let j = 0; j < n; j++) {
          const p = (j + 0.5) / n
          for (let t = 0; t < 3; t++) air(p + t * 0.006, 1034 + j * 137, 388, 0.08, 0.38, 0.002, 0.6)
          air(p + 0.011, 1321, 591, 0.302, 0.17, 0.009, 0.79)
        }
        break
      }
      case 'dance':
      case 'jump':
      case 'stand':
      case 'tumble':
      case 'cheer':
        slide(0.076, 1.35)
        if (v === 'dance')
          for (const [j, f] of [147, 196, 246.94, 293.66, 220, 293.66].entries()) {
            thump(0.07 + j / 6, 0.81)
            tone(0.088 + j / 6, f, f, 0.26, 0.097, 0.02, 'triangle')
            if (j % 2) air(0.067 + j / 6, 4690, 3312, 0.216, 0.132, 0.004)
          }
        else {
          tone(0.125, 221, 618, 0.418, 0.089, 0.062)
          if (v === 'cheer') {
            bell(0.326, 783.99)
            bell(0.47, 987.77)
          } else thump(0.82)
        }
        break
      case 'whisper':
      case 'listen':
      case 'hush':
      case 'sigh':
      case 'yawn':
        air(0.046, 940, 2710, 0.462, 0.128, 0.136, 0.49)
        air(0.18, 2580, 466, 0.527, 0.089, 0.203, 0.7)
        if (v === 'listen') tone(0.233, 330, 494, 0.776, 0.045, 0.205)
        if (v === 'yawn' || v === 'sigh') tone(0.113, 192, 97, 0.827, 0.089, 0.233, 'triangle')
        break
      case 'say':
      case 'yell':
      case 'laugh':
      case 'giggle':
      case 'snort': {
        const speak = v === 'say' || v === 'yell'
        const n = speak ? 2 : v === 'snort' ? 1 : 3
        const f = v === 'yell' ? 308 : v === 'giggle' ? 494 : v === 'snort' ? 146 : 246
        for (let i = 0; i < n; i++) {
          const u = 0.102 + i * (speak ? 0.139 : 0.193)
          tone(
            u,
            f + i * 42,
            (i % 2 ? 0.893 : 1.59) * f,
            0.224,
            v === 'yell' ? 0.1 : 0.066,
            0.037,
            'triangle',
          )
          air(u, 1200, 337, 0.194, speak ? 0.065 : 0.135, 0.028)
        }
        break
      }
      case 'whistle':
        tone(0.112, 883, 1318, 0.478, 0.066, 0.045)
        tone(0.409, 1318, 1007, 0.463, 0.057, 0.053)
        air(0.127, 2700, 1300, 0.839, 0.056, 0.16)
        break
      case 'wink':
      case 'smile':
      case 'grin':
      case 'blush':
      case 'nod':
        tone(0.21, 364, v === 'nod' ? 247 : 925, 0.175, 0.085, 0.026)
        if (v === 'nod') tone(0.58, 308, 201, 0.182, 0.088, 0.025)
        else if (v === 'blush') bell(0.424, 987.77, 0.051)
        else snap(0.271, 1.61, 0.315)
        break
      case 'hum':
      case 'answer': {
        if (m.voice) break
        const sung = v === 'hum'
        const notes = sung ? [196, 220, 246.94, 196] : [293.66, 369.99, 440, 587.33]
        for (const [i, f] of notes.entries()) {
          const at = 0.014 + i * 0.202
          tone(at, f * 0.994, f, 1.12, 0.11, 0.196)
          tone(at, 2.013 * f, 2.007 * f, 0.977, 0.046, 0.168)
          if (!sung) bell(at, f * 2, 0.067)
        }
        break
      }
      case 'departure':
        if (m.quiet) {
          bell(0.01, 523.25, 0.05, 0.68)
          break
        }
        thump(0.063, 0.62)
        air(0.054, 156, 1588, 2.86, 0.25, 0.74, 0.51)
        tone(0.072, 51, 119, 2.57, 0.127, 0.541, 'triangle')
        for (const [i, f] of [196, 246.94, 293.66, 392, 493.88, 587.33, 783.99].entries()) {
          tone(0.132 + i * 0.089, f * 0.993, f, 1.55, 0.081, 0.184)
          bell(0.164 + i * 0.089, f * 2, 0.029, 1.48)
        }
        break
      case 'liftCall':
        // Relay, winding drum, then the wheels ticking over the rail joints.
        snap(0.008, 0.85, 0.54)
        bell(0.014, 523.25, 0.052, 0.68)
        bell(0.069, 783.99, 0.049, 0.77)
        tone(0.064, 66, 108, 2.76, 0.088, 1.7, 'triangle')
        tone(0.133, 130, 195, 2.51, 0.037, 1.86)
        air(0.18, 182, 552, 2.48, 0.222, 1.49, 0.72)
        for (const [j, at] of [0.225, 0.401, 0.56, 0.68, 0.79].entries()) {
          thump(at, 0.105 + 0.037 * j)
          air(at, 1040, 548, 0.18, 0.047 + j * 0.011, 0.04)
        }
        air(0.815, 1231, 161, 0.604, 0.146, 0.24)
        tone(0.822, 151, 55, 0.572, 0.092, 0.24, 'triangle')
        break
      case 'liftOpen':
        thump(0.006, 0.8)
        bell(0.035, 783.99, 0.075, 1.2)
        bell(0.254, 1046.5, 0.055, 1.05)
        slide(0.145, 1.06)
        air(0.32, 438, 131, 0.489, 0.192, 0.22)
        snap(0.87, 0.58, 0.4)
        break
      case 'liftStep':
        thump(0.02, 0.38)
        bell(0.056, 659.25, 0.032, 0.49)
        break
      case 'liftWarn':
        tone(0.02, 554.37, 554.37, 0.222, 0.077, 0.02)
        bell(0.026, 1108.73, 0.025, 0.26)
        break
      case 'liftShut':
        bell(0.01, 659.25, 0.057, 0.49)
        bell(0.124, 493.88, 0.053, 0.56)
        air(0.14, 296, 1387, 0.697, 0.226, 0.356, 0.71)
        tone(0.192, 103, 64, 0.695, 0.067, 0.293, 'triangle')
        snap(0.731, 0.671, 0.721)
        thump(0.776, 0.684)
        break
      case 'liftAway':
        thump(0.02, 0.36)
        tone(0.04, 131, 54, 1.8, 0.089, 0.43, 'triangle')
        air(0.125, 711, 139, 1.716, 0.232, 0.39, 0.57)
        break
      case 'ride':
      case 'portal':
      case 'sail': {
        if (m.quiet) {
          bell(0.02, 523.25, 0.041, 0.64)
          break
        }
        if (v === 'ride') {
          slide(0.014, 0.91)
          snap(0.098, 0.71, 0.55)
          thump(0.119, 0.81)
          air(0.1, 155, 325, 1.82, 0.41, 0.58, 0.63)
          tone(0.113, m.up ? 62 : 113, m.up ? 113 : 57, 1.89, 0.122, 0.62, 'triangle')
          for (const at of [0.29, 0.453, 0.62]) air(at, 840, 364, 0.23, 0.093, 0.067, 0.76)
          thump(0.759, 0.75)
          bell(0.794, 659.25, 0.058, 0.73)
          bell(0.855, 523.25, 0.045, 0.72)
          slide(0.84, 0.74)
        } else {
          const full = v === 'sail'
          bell(0.014, full ? 391.99 : 523.25, 0.047)
          air(0.028, 202, 1869, len * 0.936, 0.24, len * 0.46, 0.52)
          tone(0.067, full ? 51 : 103, full ? 267 : 419, len * 0.74, 0.097, len * 0.28)
          for (let i = 0; i < 6; i++) tone(0.186 + 0.083 * i, 196 + i * 65, 392 + i * 131, 0.52, 0.039, 0.13)
          tone(0.53, 438, 98, len * 0.415, 0.081, 0.24)
          bell(0.781, 783.99, 0.042, 0.77)
          bell(0.855, 1046.5, 0.04, 0.68)
        }
        break
      }
      case 'dock':
      case 'undock':
        air(0.035, v === 'dock' ? 1920 : 343, v === 'dock' ? 379 : 1888, 1.24, 0.22, 0.23)
        thump(v === 'dock' ? 0.649 : 0.058, 0.73)
        if (v === 'dock') {
          bell(0.64, 880, 0.063, 0.39)
          bell(0.719, 1318.5, 0.057, 0.48)
        }
        break
      case 'arrive':
      case 'depart':
      case 'launch':
      case 'travel': {
        const d = v === 'depart'
        air(0.014, d ? 471 : 2903, d ? 2500 : 207, len * 0.84, 0.21, len * 0.363, 0.5)
        tone(0.011, d ? 131 : 497, d ? 497 : 131, len * 0.717, 0.091, 0.23)
        if (v === 'launch') {
          thump(0.168)
          tone(0.14, 49, 147, 1.79, 0.171, 0.237, 'triangle')
          air(0.087, 222, 1740, 1.92, 0.247, 0.77, 0.33)
        } else if (!d) bell(0.437, 587.33, 0.057)
        break
      }
      case 'drink':
        if (failed) {
          tone(0.101, 211, 428, 0.145, 0.065, 0.027)
          tone(0.27, 156, 332, 0.13, 0.044, 0.021)
          break
        }
        tone(0.386, 223, 98, 0.214, 0.095, 0.061)
        tone(0.443, 137, 76, 0.137, 0.073, 0.016)
        for (const [i, f] of [164, 221, 292, 183].entries())
          tone(0.126 + 0.145 * i, f, f * 3, 0.157, 0.094, 0.02)
        air(0.082, 968, 1833, 0.939, 0.076, 0.248)
        break
      case 'teleport':
      case 'miss':
        miss(0.18)
        return
      case 'rustle': {
        // The broad frond scrapes the suit, then smaller leaflets flick
        // back at slightly different times. Larger plants sound lower.
        const f = clamp(1.25 / Math.max(0.3, m.size ?? 1.2), 0.72, 1.45)
        const variation = ((next * 37) % 89) / 89
        const spread = 0.56 + 0.41 * variation
        air(0, 646 * f, 2180 * f, 0.51, 0.142, 0.042 + 0.064 * variation, 0.58)
        air(0.012, 2384 * f, 849 * f, 0.53, 0.127, 0.138 * spread, 0.7)
        for (let i = 0; i < 6; i++) {
          const n = ((next * 47) % 101) / 101
          air(
            (0.046 + 0.108 * i + 0.098 * n) * spread,
            (2340 + n * 3000) * f,
            (1182 + n * 1196) * f,
            0.097 + 0.117 * n,
            (0.04 + 0.041 * n) * (1 - 0.094 * i),
            0.003 + 0.018 * n,
            0.71,
          )
        }
        air(0.37 * spread, 1401 * f, 420 * f, 0.37, 0.038 + 0.039 * variation, 0.074, 0.53)
        break
      }
      case 'walk': {
        // Keep the heel on the exact animation frame. Change the pressure,
        // material and roll of the sole, never the player's cadence.
        const { soft, wet, metal, foot } = m
        const rush = m.sprint ?? 0
        const weight = 0.65 + stepNoise() * 0.58
        const f = (foot ? 1.016 : 0.984) * (0.88 + 0.25 * stepNoise())
        const grain = 0.76 + 0.51 * stepNoise()
        const roll = (0.061 + stepNoise() * 0.178) * (1 - 0.31 * rush)
        const toe = 0.28 + 1.05 * stepNoise()
        const tail = (0.81 + stepNoise() * 0.34) * (1 - 0.16 * rush)
        if (m.carpet) {
          tone(0.023, 93 * f, 45, 0.169 * tail, 0.021 * weight, 0.021)
          air(0.011, 380 * grain, 127, 0.25 * tail, 0.099 * weight, 0.029, 0.58)
          air(roll, 1154 * grain, 466, 0.165 * tail, 0.052 * toe, 0.047, 1.25)
          break
        }
        // A little weight low down with a softer, noisy edge on top.
        tone(0.012, (metal ? 145 : soft ? 96 : 100) * f, 57 * f, 0.133 * tail, 0.031 * weight, 0.011)
        air(
          0.004,
          (soft ? 598 : 436) * grain,
          120 * f,
          0.184 * tail,
          (soft ? 0.124 : 0.151) * weight,
          0.007 + stepNoise() * 0.012,
          0.51,
        )
        air(
          roll,
          (wet ? 2680 : soft ? 2140 : 1630) * grain,
          wet ? 454 : 580,
          0.152 * tail,
          (wet ? 0.097 : soft ? 0.084 : 0.051) * toe,
          0.013 + stepNoise() * 0.019,
          0.69,
        )
        if (stepNoise() < (soft ? 0.65 : 0.32)) {
          const drag = 0.28 + 0.18 * stepNoise()
          air(roll * 0.4, 401 * f, (soft ? 2159 : 1423) * grain, 0.25 * tail, 0.048 * toe, drag * 0.23, 0.69)
          air(drag, 1860 * grain, 920 * f, 0.122 * tail, 0.027 * weight, 0.013, 0.78)
        }
        if (metal) tone(roll * 0.41, 343 * f, 317 * f, 0.154 * tail, 0.023 * toe, 0.008, 'triangle')
        if (wet) air(roll + 0.079, 1260 * f, 1911 * grain, 0.197 * tail, 0.066 * toe, 0.031, 0.59)
        break
      }
      case 'bells':
        for (const [j, f] of [587.33, 440, 293.66].entries()) bell(j * 0.37, f, 0.059, 1.66)
        break
      case 'rain':
        air(0.001, 1481, 1790, 2.46, 0.106, 0.847, 0.31)
        air(0.21, 7040, 4500, 1.84, 0.072, 0.52, 0.47)
        for (let i = 0; i < 6; i++) air(0.199 * i, 2800 + i * 201, 945, 0.086, 0.038, 0.007, 1.4)
        break
      case 'win':
        for (const [i, f] of [196, 293.66, 392, 493.88, 587.33, 783.99, 1174.66].entries())
          bell(i * 0.133, f, 0.079, 1.7)
        break
      case 'postmark':
        air(0.01, 1020, 3812, 0.143, 0.076, 0.069, 0.64)
        thump(0.132, 0.34)
        snap(0.135, 0.72, 0.28)
        snap(0.188, 1.14, 0.105)
        bell(0.207, 784, 0.017, 0.54)
        break
      case 'key':
        snap(0, 1.42, 0.34)
        break
      case 'ready':
        for (const [i, f] of [392, 523.25, 659.26].entries()) bell(i * 0.082, f, 0.053, 0.669)
        break
      default:
        slide()
        snap(0.34, 0.93, 0.42)
    }

    // This plays once, offset from the swallow or the foot touching the
    // platform. Stop the entire timeline on dismiss, including future hits.
    if (m.vision && v !== 'think') {
      const delay = revealAt(m)
      const sec = (x) => (delay + x) / len
      if (m.vision === 'port') {
        const panAt = (t, x) => out.pan?.linearRampToValueAtTime(x, time + delay + t)
        panAt(0.71, -0.39)
        panAt(1.65, 0.62)
        panAt(3.68, 0.1)
        panAt(5.2, 0.12)
        panAt(8.05, -0.38)
        panAt(9.12, 0)
        // Flyby, descent, the little landing shoes, a sliding hatch.
        air(sec(0.14), 523, 2843, 1.43, 0.166, 0.8, 0.34)
        tone(sec(0.32), 730, 354, 1.64, 0.029, 0.59)
        for (const f of [147, 219.7, 294.8]) tone(sec(1.28), f * 1.6, f * 0.56, 2.69, 0.048, 1.81, 'triangle')
        air(sec(1.63), 1800, 137, 2.36, 0.31, 1.48, 0.47)
        thump(sec(3.68), 0.93)
        snap(sec(3.76), 0.71, 0.46)
        air(sec(4.08), 1338, 3589, 0.81, 0.16, 0.24, 0.56)
        tone(sec(4.13), 197, 399, 0.81, 0.051, 0.25)
        snap(sec(4.78), 1.46, 0.48)
        // Five soft contacts, then three clusters of four pitched marks.
        for (let i = 0; i < 5; i++) {
          const at = sec(5.37 + i * 0.449)
          tone(at, 334 + i * 12, 109, 0.194, 0.068 - i * 0.006, 0.05)
          air(at, 2312, 749, 0.148, 0.076, 0.043)
        }
        air(sec(7.92), 251, 2075, 1.43, 0.111, 0.62, 0.39)
        for (let j = 0; j < 3; j++)
          for (let i = 0; i < 4; i++) {
            bell(
              sec(8.79 + j * 0.411 + i * 0.075),
              [392, 493.88, 587.33, 783.99][i] * [1, 1.25, 1.5][j],
              0.036,
              0.553,
            )
          }
        for (const f of [880, 440, 220]) tone(sec(12.06), f, f * 0.187, 1.67, 0.049, 0.31)
        air(sec(12.02), 3541, 154, 2.06, 0.21, 0.81, 0.58)
        thump(sec(13.81), 0.68)
        bell(sec(13.91), 523.25, 0.032, 1.21)
        event.until = time + delay + 15.12
      } else {
        air(sec(0.02), 373, 2012, 1.06, 0.074, 0.53, 0.43)
        tone(sec(0.02), 151, 277, 1.62, 0.071, 0.44)
        echo((at) => sec((at - 0.17) * 3.92))
        bell(sec(2.29), 1396.91, 0.038, 1.31)
        event.until = time + delay + 3.6
      }
    }
    if (m.outcome) {
      // The device keeps going after the physical button or kick finishes.
      const sec = (t) => t / len
      switch (m.k) {
        case 0:
          for (let j = 0; j < 4; j++)
            tone(sec(0.83 + j * 0.307), 226 - j * 22, 88 + j * 15, 0.38, 0.093, 0.058, 'triangle')
          break
        case 3:
        case 26:
          for (const [i, f] of [330, 440, 554, 659].entries()) bell(sec(1.1 + i * 0.51), f, 0.047, 1.18)
          break
        case 24:
          slide(0.555, 0.86)
          snap(0.738, 1.4, 0.42)
          slide(sec(2.24), 0.64)
          break
        case 33:
          air(0.459, 682, 4103, 1.44, 0.252, 0.091)
          for (let j = 0; j < 15; j++) bell(sec(0.745 + j * 0.114), 311 * 1.12246 ** (j % 12), 0.031, 1.37)
          for (const f of [392, 587, 784]) tone(sec(1.79), f * 0.98, f, 2.77, 0.046, 0.721)
          break
        case 39:
          for (let j = 0; j < 28; j++)
            tone(sec(1.04 + j * 0.276), 699 + (j % 5) * 78, 328, 0.112, 0.039, 0.013)
          break
        case 41:
          air(0.418, 148, 827, 1.66, 0.147, 0.384, 0.33)
          tone(0.422, 74, 225, 1.95, 0.072, 0.32)
          break
        case 45:
          air(0.396, 151, 1820, 2.74, 0.18, 0.967, 0.42)
          for (let i = 0; i < 2; i++) tone(0.457, 79 + i * 2, 294 + i * 3, 2.16, 0.052, 0.82)
          for (const [i, n] of [0, 3, 7, 10, 7, 3, 5, 7, 10, 12, 10, 7, 5, 3, 0].entries()) {
            const f = 293.66 * 2 ** (n / 12)
            tone(sec(1.46 + i * 0.548), f * 0.991, f, 1.29, 0.043, 0.146)
            tone(sec(1.49 + i * 0.548), f / 2, f / 2, 1.36, 0.036, 0.117)
          }
          break
        case 53:
          for (let i = 0; i < 3; i++) {
            tone(sec(1.03 + i * 1.9), 87 + i * 23, 329 + i * 52, 1.59, 0.078, 0.31)
            air(sec(1.32 + i * 1.9), 852, 3225, 0.918, 0.084, 0.29)
          }
          break
        case 66:
          for (let j = 0; j < 12; j++) tone(sec(0.91 + j * 1.113), 99 + (j % 3) * 7, 83, 1.19, 0.105, 0.23)
          break
      }
      event.until = time + m.outcome.end
    }
    if (failed) miss(['give', 'drop', 'throw'].includes(v) ? 0.741 : v === 'feed' ? 0.612 : 0.518)
    return () => {
      if (events.has(event)) halt(event)
    }
  }
  return {
    play,
    clear,
    get active() {
      return events.size
    },
  }
}
