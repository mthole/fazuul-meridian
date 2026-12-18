import { durations, ambientScore } from './acoustics.js'
import { spin, letterAt } from './arcade.js'
// Durations are in wall-clock seconds. Voices play independently of the pilot's
// hands, and all the sounds of a room can be stopped on a single boundary.
export const lifetime = {
  ...durations,
  letters: 1.68,
  roulette: 2.68,
  glance: 1.51,
  clearcourt: 1.64,
  doze: 2.6,
  radio: 1.32,
  reel: 2.21,
  iris: 1.87,
  refund: 1.12,
  latch: 0.62,
  winding: 3.71,
  resonator: 3.91,
  misfit: 1.57,
  converter: 2.09,
  reading: 3.63,
  pinpricks: 2,
  cloak: 1.4,
  detector: 1.2,
  flow: 3.4,
  projector: 3.8,
  tremor: 3,
  uncoil: 2.5,
  seam: 2.25,
  lid: 2.1,
  station: 4.7,
  silhouettes: 4.9,
  pulse: 3.9,
  vacuum: 2.43,
  wordcall: 3,
  wordwin: 3.5,
  lostword: 4,
  serve: 2.5,
  hop: 1.2,
  bells: 2.8,
  victory: 3,
  hunger: 3.6,
  hatch: 2.4,
  groan: 2.5,
  leaves: 3.5,
  chorus: 2.8,
  seal: 2.2,
  discharge: 1.77,
  pulses: 2.6,
  link: 2.9,
  flood: 2.1,
  clamp: 2.3,
  globes: 2.66,
  circuit: 2.69,
  contour: 4,
  resonate: 3.2,
  shaft: 3.4,
  relay: 2.4,
  refused: 2.5,
  transfer: 3.6,
  horizon: 4.7,
  scatter: 2.6,
  granfalloon: 2.2,
  payout: 3.3,
  wind: 4.4,
  movie: 20,
  breath: 3.8,
  motor: 0.91,
  mirror: 2.25,
  whispers: 2.2,
  tapping: 1.8,
  idle: 3.4,
  tick: 0.41,
}
export const chimes = [261.63, 329.63, 392, 523.25]
const spots = [329.63, 392, 493.88, 587.33, 293.66, 220, 261.63]
export function lineFor(m) {
  switch (m.cue) {
    case 'movie':
      return { clip: 'reel' + m.frame, seek: m.elapsed }
    case 'wordcall':
      return { clip: 'wordcall', delay: 0.42 }
    case 'hunger':
      return {
        clip: 'hunger' + m.want,
        delay: m.room === 299 ? 0.54 : 0.68,
        cutoff: m.room === 299 ? null : 1080,
      }
    case 'chorus':
      if (m.room === 303 && m.rising) return { clip: 'count' + m.count, delay: 0.49 }
      break
    case 'horizon':
      return { clip: 'horizon', delay: 0.75 }
    case 'wind':
      return { clip: 'lost', delay: 0.21, cutoff: 2920 }
  }
}
// The same short oscillators and filters as the hand sounds. No timers run
// between frames. A late viewer skips past hits just as they skip past words.
export function roomScore(m, { tone, air, bell, thump, snap, slide, pan }) {
  const { cue, count: n, on, room, trail, frame } = m
  const hum = (at, f, tail = 1.1, g = 0.055) => tone(at, f, f * 1.003, tail, g, 0.09, 'triangle')
  const brass = (at, f, g = 0.07) => {
    for (let j = 1; j <= 4; j++) tone(at, j * f * 0.968, j * f, 0.57, g / j, 0.043, 'triangle')
  }
  const taps = (at, base, step, amount, g) => {
    for (let i = 0; i < amount; i++) snap(at + i * step, base + (i % 3) * 0.11, g)
  }
  const sigh = (at, g = 0.13) => air(at, 1460, 355, 0.98, g, 0.21, 0.51)
  function coil(at, up = true) {
    tone(at, up ? 97 : 290, up ? 294 : 77, 1.4, 0.079, 0.23, 'triangle')
    air(at, up ? 254 : 2100, up ? 1970 : 292, 1.12, 0.095, 0.26, 2.95)
  }
  if (Object.hasOwn(durations, cue)) return ambientScore(m, { tone, air, snap, pan })
  switch (cue) {
    case 'warm':
      snap(0.239, 1.28, 0.32)
      tone(0.243, 368, 243, 0.146, 0.052)
      break
    case 'blur':
      for (let i = 0; i < 3; i++) tone(0.167 + 0.18 * i, 355, 221, 0.132, 0.073, 0.018, 'triangle')
      break
    case 'fan':
      air(0.491, 4037, 1535, 0.61, 0.154, 0.05, 1.84)
      for (let i = 0; i < 5; i++) tone(0.531 + 0.041 * i, 1416 + i * 129, 428 + i * 36, 0.243, 0.032, 0.044)
      break
    case 'antenna':
      bell(0.38, 874, 0.069, 0.82)
      tone(0.446, 219, 177, 0.534, 0.055, 0.038, 'triangle')
      break
    case 'reading': {
      if (room === 7) {
        for (const [i, f] of [197, 294, 393].entries()) {
          const at = 0.247 + i * 0.714
          pan(at, (i - 1) * 0.42)
          air(at, 715, 2876, 0.488, 0.073, 0.062, 0.94)
          hum(at, f, 0.512, 0.041)
        }
      } else if (room === 24 || room === 294) {
        air(0.143, 390, room === 24 ? 4235 : 1677, 1.87, 0.111, 0.476, 1.49)
        if (room === 24) bell(0.681, 1098, 0.031, 1.267)
      } else if (room === 152) {
        for (let i = 0; i < 3; i++) tone(0.29 + i * 0.48, 387 + i * 49, 128, 0.549, 0.025, 0.028, 'triangle')
      } else if (room === 202 || room === 262) {
        for (let i = 0; i < (room === 262 ? 5 : 12); i++) {
          const t = 0.158 + i * (room === 262 ? 0.407 : 0.17)
          snap(t, 0.441 + 0.043 * (i % 3), 0.172)
          if (i % 2 === 0) hum(t, 121 + (i % 3) * 7, 0.436, 0.036)
        }
        air(0.36, 227, 112, 2.003, 0.098, 0.43, 2.87)
      } else if (room === 319) {
        tone(0.18, 338, 440, 0.489, 0.042, 0.12)
        bell(0.655, 660, 0.044, 0.618)
      } else if (room === 296) {
        hum(0.084, 82.46, 2.82, 0.067)
        hum(0.172, 124.33, 2.77, 0.032)
        bell(0.981, 494, 0.029, 2)
      } else if (room === 317) {
        for (let i = 0; i < 10; i++) {
          pan(0.173 * i, i < 5 ? 0.48 : -0.48)
          snap(0.09 + 0.173 * i, 0.487 + 0.177 * (i % 3), 0.229)
        }
      } else if (room === 315) {
        for (let i = 0; i < 3; i++) {
          pan(0.158 + i * 0.724, (i - 1) * 0.64)
          bell(0.43 + i * 0.724, [523, 698, 784][i], 0.036, 1.244)
        }
      } else if (room === 329 || room === 338) {
        pan(0.165, -0.58)
        pan(2.08, 0.58)
        tone(0.143, 119, 387, 1.68, 0.043, 0.31, 'triangle')
        tone(1.526, 385, 171, 0.98, 0.036, 0.093)
      } else if ([86, 172, 295, 314, 337].includes(room)) {
        air(0.053, 377, 1378, 1.064, 0.087, 0.251, 1.74)
        if (room === 337)
          for (let i = 0; i < 3; i++) tone(0.29 + 0.366 * i, 344, 719 + i * 96, 0.295, 0.048, 0.049)
      } else {
        // A constant cadence for all nine. No digit or answer is sung.
        for (let i = 0; i < 4; i++) {
          hum(0.113 + i * 0.477, [147, 196, 164.81, 147][i], 1.03, 0.044)
          air(0.146 + i * 0.477, 456, 2744, 0.311, 0.119, 0.121, 1.263)
        }
      }
      break
    }
    case 'pinpricks':
      if (!m.parts.length) {
        taps(0.34, 0.75, 0.14, 2, 0.39)
        sigh(0.54, 0.055)
        break
      }
      for (const j of m.parts.keys()) {
        const at = 0.69 + j * 0.108
        pan(at, m.pans?.[j])
        snap(at, 0.9 + j * 0.16, 0.48)
        tone(at - 0.18, 399, 1440 + j * 101, 0.32, 0.043, 0.15)
      }
      sigh(0.69 + 0.108 * m.parts.length)
      break
    case 'cloak':
      for (let i = 0; i < 4; i++)
        tone(
          0.23 + i * 0.076,
          on ? 187 + i * 31 : 1940 - i * 130,
          on ? 2240 - i * 182 : 124 + i * 39,
          0.77,
          0.044,
          0.15,
        )
      air(0.17, on ? 261 : 2830, on ? 3270 : 227, 0.83, 0.156, 0.19)
      break
    case 'detector':
      for (let i = 0; i < 2; i++) tone(0.05 + 0.14 * i, 880, on ? 1320 : 660, 0.155, 0.065, 0.008)
      break
    case 'flow':
      if (on) {
        snap(0.15, 0.7, 0.59)
        air(0.22, 568, 84, 2.55, 0.19, 0.27, 0.67)
        for (let i = 0; i < 16; i++) {
          const f = 212 + 117 * Math.sin(2.4 * i) + i * 12
          tone(0.21 + i * 0.062 + i * i * 0.006, f, f * 1.66, 0.167, 0.083 * (1 - i / 17), 0.028)
        }
      } else {
        tone(0.05, 270, 670, 0.3, 0.093, 0.018)
        bell(0.22, 746, 0.048)
      }
      break
    case 'projector':
      snap(0.08, 0.62, 0.7)
      thump(0.25, 0.51)
      for (let i = 0; i < 16; i++)
        snap(0.31 + i * 0.215 - 0.005 * i * i, room === 333 ? 0.82 : 0.42, 0.24 - i * 0.008)
      tone(0.42, 63, 198, 3.21, 0.083, 1.11, 'triangle')
      air(1.55, 360, 2230, 1.86, 0.122, 0.66)
      break
    case 'movie':
      // The first 20 seconds correspond exactly to the server's frame.
      if (frame < 840) {
        for (let i = 0; i < 32; i++) {
          const at = i * 0.59
          if ((frame === 837 && at > 4.9) || (frame === 838 && at > 11.3)) break
          if (i % 4 === 0) thump(at, 0.24)
          else snap(at, i % 2 ? 0.61 : 1.18, 0.103)
        }
        if (frame === 836) {
          slide(4.9, 0.57)
          snap(7.78, 0.77, 0.68)
          sigh(10, 0.05)
        }
        if (frame === 837) {
          coil(1)
          taps(6.49, 1.05, 0.17, 6, 0.23)
        }
        if (frame === 838) {
          slide(8.3, 0.87)
          thump(10.56, 0.57)
          snap(11.5, 1, 0.52)
          ;[392, 493.88, 587.33, 784, 987.77].forEach((f, i) => bell(12.64 + i * 0.143, f, 0.047, 1.3))
        }
      } else if (frame < 845) {
        for (let i = 0; i < 6; i++)
          air(0.1 + i * 3.3, 251 + i * 46, frame === 842 ? 122 : 1300, 3.65, 0.068, 1.18, 0.49)
        if (frame === 841) for (let i = 0; i < 18; i++) air(i * 0.96, 910, 410, 0.52, 0.041, 0.09, 0.46)
        if (frame === 842) for (let i = 0; i < 5; i++) hum(1 + i * 3.2, 94 - i * 3, 3.7, 0.035)
        if (frame === 843) {
          taps(18.44, 0.73, 0.166, 5, 0.26)
          tone(19.13, 610, 63, 0.54, 0.072)
          sigh(19.21)
        }
      } else {
        for (let j = 0; j < 8; j++) {
          const at = j * 2.37 + 0.57
          bell(at, 720 + (j % 3) * 110, 0.014, 0.24)
          bell(at + 0.072, 830 + (j % 2) * 110, 0.012, 0.23)
          air(at + 0.113, 382, 220, 0.88, 0.036, 0.143, 2.3)
        }
        if (frame === 845) thump(7.97, 0.82)
        if (frame === 846) {
          for (const at of [0.08, 0.49]) air(at, 323, 81, 0.52, 0.28, 0.115, 1.65)
          thump(8.77, 0.46)
          taps(13.57, 0.52, 0.178, 8, 0.22)
        }
        if (frame === 847) {
          tone(0.36, 1940, 107, 0.67, 0.099, 0.029, 'triangle')
          thump(1.61, 0.9)
          for (let j = 0; j < 14; j++) snap(1.07 + j * 0.126, 0.53 + 0.17 * (j % 6), 0.33)
          sigh(4.1, 0.24)
          bell(8.56, 988, 0.031)
        }
        if (frame === 848) {
          taps(0.14, 0.51, 0.148, 18, 0.15)
          sigh(4.48, 0.083)
          for (let j = 0; j < 3; j++) hum(14.4 + j * 0.16, [196, 246.9, 329.6][j], 3.5, 0.042)
        }
      }
      break
    case 'breath':
      air(0.07, 280, 769, 1.67, 0.079, 0.72, 1.35)
      sigh(1.72, 0.097)
      air(1.64, 5040, 2501, 0.86, 0.036, 0.32)
      break
    case 'tremor':
      for (let i = 0; i < 8; i++) thump(0.4 + i * 0.19, 0.46 - 0.037 * i)
      air(0.67, 354, 4980, 1.87, 0.19, 0.53, 0.63)
      break
    case 'uncoil':
      for (let i = 0; i < 5; i++) {
        tone(0.18 + i * 0.112, 239 + i * 80, 118, 0.26, 0.069, 0.02, 'triangle')
        air(0.21 + i * 0.112, 2500, 820, 0.29, 0.096)
      }
      sigh(1.12, 0.24)
      bell(1.38, 845, 0.045)
      break
    case 'seam':
      air(0.23, on ? 635 : 3310, on ? 3300 : 650, 1.62, 0.27, 0.21, 0.39)
      tone(0.34, on ? 197 : 1047, on ? 1047 : 197, 1.19, 0.057, 0.23)
      if (!on) {
        taps(0.48, 1.38, 0.095, 8, 0.22)
        snap(1.43, 0.56, 0.97)
        thump(1.47, 0.68)
      }
      break
    case 'lid':
      if (room === 349) {
        snap(0.33, 0.74, 0.68)
        slide(0.43, 0.72)
      }
      if (m.charged) {
        tone(0.34, 660, 116, 1.63, 0.093, 0.08, 'triangle')
        for (let i = 0; i < 3; i++) bell(0.47 + i * 0.19, 784 * 2 ** (-i / 4), 0.046)
      }
      break
    case 'station':
      taps(0.29, 1.49, 0.077, 3, 0.32)
      bell(0.61, 932, 0.047)
      break
    case 'silhouettes':
      for (let i = 0; i < 3; i++) {
        const at = 0.4 + i * 0.52
        tone(at, 955, 1120, 0.24, 0.079)
        tone(at + 0.214, 973, 942, 0.33, 0.025)
      }
      break
    case 'pulse':
      for (let i = 0; i < 3; i++) {
        const at = 0.32 + i * (m.warm ? 0.676 : 0.982)
        tone(at, 132, 48, 0.32, 0.19, 0.012)
        tone(at + 0.194, 94, 52, 0.24, 0.142, 0.019)
      }
      break
    case 'motor':
      for (let i = 0; i < 3; i++) tone(i * 0.173, 116 + i * 43, 106 + i * 45, 0.58, 0.039, 0.13, 'triangle')
      air(0.05, 1382, 832, 0.84, 0.068, 0.18, 2.8)
      snap(0.28, 0.53, 0.098)
      break
    case 'vacuum':
      tone(0.067, 132, 243, 0.74, 0.063, 0.21, 'triangle')
      air(0.62, 291, 2370, 1.49, 0.194, 0.69, 0.51)
      tone(0.93, 273, 984, 1.24, 0.091, 0.69, 'triangle')
      snap(2.08, 0.9, 0.66)
      break
    case 'snap':
      snap(0.61, 0.92, 0.94)
      tone(0.19, 141, 97, 0.71, 0.04, 0.24, 'triangle')
      break
    case 'dodge':
      taps(0.12, 0.73, 0.104, 4, 0.36)
      tone(0.08, 97, 230, 0.51, 0.08, 0.16, 'triangle')
      break
    case 'catch':
      snap(0.15, 0.63, 0.63)
      snap(0.31, 1.36, 0.77)
      tone(0.27, 246, 63, 0.62, 0.097, 0.15, 'triangle')
      break
    case 'mesh':
      for (let j = 0; j < 7; j++) bell(0.43 + j * 0.036, 855 + 111 * j, 0.032, 0.47)
      break
    case 'shield':
      bell(0.47, 398, 0.093, 0.47)
      tone(0.47, 917, 1631, 0.48, 0.054, 0.044)
      break
    case 'burst':
    case 'full':
      tone(0.18, 1167, 239, 0.44, 0.086, 0.048)
      thump(0.512, m.cue === 'full' ? 0.2 : 0.77)
      break
    case 'grab':
      slide(0.14, 0.61)
      snap(0.62, 0.72, 0.64)
      tone(0.64, 172, 669, 0.66, 0.053, 0.06, 'triangle')
      break
    case 'payout':
      for (let i = 0; i < n; i++) bell(0.55 + i * 0.091, 590 + (i % 4) * 102, 0.044, 0.416)
      if (n === 12) brass(1.66, 523, 0.048)
      break

    case 'letters':
      for (const [i, k] of m.fresh.entries()) {
        const at = letterAt(i)
        pan(at, m.pans?.[i])
        bell(at, 493.88 * 2 ** (k / 12), 0.041, 0.34)
        snap(at, 1.64, 0.113)
      }
      break
    case 'roulette': {
      const { steps, at, end } = spin(m.previous, m.number)
      // Thin out the fastest teeth. Keep the last eight and the exact stop.
      for (let j = steps; j > 0; j -= j > steps - 8 ? 1 : 6)
        snap(at(j), 1.31 - (0.611 * j) / steps, j === steps ? 0.73 : 0.24)
      thump(end, 0.45)
      bell(end, 440 * 2 ** ((m.number % 12) / 12), 0.072, 0.756)
      break
    }
    case 'glance':
      tone(0.31, spots[trail.at(-1)], spots[trail.at(-1)] * 0.77, 0.464, 0.074, 0.013, 'triangle')
      air(0.31, 2927, 448, 0.45, 0.15)
      break
    case 'clearcourt':
      for (const [i, k] of trail.entries()) {
        const t = i * 0.15
        pan(t, m.pans?.[i])
        tone(t, spots[k], 105 - i * 13, 0.716, 0.058, 0.045, 'triangle')
      }
      snap(1.11, 0.68, 0.41)
      break
    case 'doze':
      tone(0.069, 112, 57, 1.52, 0.073, 0.23, 'triangle')
      sigh(0.36, 0.117)
      break
    case 'radio':
      for (const at of [0.016, 0.876]) {
        air(at, 2518, 1378, 0.184, 0.086, 0.019, 0.84)
        snap(at, 1.13, 0.267)
      }
      tone(0.12, 920, 788, 0.17, 0.033)
      hum(0.18, 128, 0.76, 0.028)
      break
    case 'reel':
      for (let i = 0; i < 12; i++) {
        const at = i * 0.179
        air(at, 689, 337, 0.107, 0.113, 0.003, 1.44)
        tone(at, 267, 113, 0.07, 0.046, 0.002, 'triangle')
      }
      hum(0.029, 88, 2.12, 0.026)
      break
    case 'iris':
      for (let i = 0; i < 8; i++)
        snap(0.083 + i * 0.056 + i * i * 0.013, room === 333 ? 0.794 : 0.43, 0.19 - i * 0.012)
      tone(0.04, 213, 47, 1.36, 0.058, 0.14, 'triangle')
      snap(1.21, 0.61, 0.54)
      break
    case 'refund':
      snap(0.637, 1.44, 0.49)
      snap(0.748, 0.73, 0.33)
      break
    case 'latch':
      snap(0.09, 0.73, 0.52)
      tone(0.12, 724, 655, 0.19, 0.031)
      break
    case 'winding':
      for (let j = 1; j <= n; j++) {
        const f = 98 * j
        tone(
          0.39 + (n - j) * 0.059,
          f + (j === n ? 26 : 0),
          f,
          3.03,
          (j === n ? 0.08 : 0.048) / Math.sqrt(j),
          0.51,
          'triangle',
        )
      }
      slide(0.291, 0.71)
      bell(0.703, 392 * n, 0.047)
      break
    case 'resonator':
      for (let i = 1; i <= n; i++) hum(0.037 * i, 98 * i, 3.66, 0.041 / Math.sqrt(i))
      break
    case 'misfit':
      snap(0.54, 0.71, 0.44)
      snap(0.685, 1.27, 0.46)
      break
    case 'converter':
      if (room === 137) {
        air(0.092, 243, 2186, 0.67, 0.273, 0.38, 1.46)
        tone(0.121, 71, 299, 0.61, 0.081, 0.157)
        bell(0.861, 1092, 0.067)
      } else if (room === 251) {
        air(0.121, 312, 1327, 1.12, 0.296, 0.478, 0.812)
        for (let i = 0; i < 7; i++) tone(0.47 + i * 0.078, 1245 - i * 68, 312, 0.097, 0.043, 0.009)
        thump(0.871, 0.627)
      } else if (room === 284) {
        for (const [i, hz] of [116, 149, 182].entries())
          tone(0.49 + i * 0.148, hz, hz * 2.79, 0.302, 0.107, 0.041)
        air(0.429, 142, 348, 0.687, 0.182, 0.27)
      } else {
        slide(0.334, 0.648)
        taps(0.461, 0.83, 0.186, 3, 0.68)
        thump(0.89, 0.48)
      }
      break
    case 'wordcall':
      air(0.04, 294, 1630, 0.46, 0.213, 0.17, 0.35)
      break
    case 'wordwin':
      ;[293.66, 369.99, 440, 587.33].forEach((f, i) => brass(0.32 + 0.152 * i, f))
      bell(1.16, 1174, 0.059, 1.51)
      break
    case 'lostword':
      sigh(0.06, 0.24)
      tone(0.37, 294, 98, 2.45, 0.071, 0.51, 'triangle')
      break
    case 'serve':
    case 'hop':
    case 'victory': {
      if (cue === 'serve') {
        tone(0.14, 104, 550, 0.79, 0.087, 0.42, 'triangle')
        thump(0.87, 0.47)
      }
      const notes = cue === 'victory' ? trail : trail.slice(-1)
      notes.forEach((i, j) => {
        const at = cue === 'serve' ? 0.92 : cue === 'hop' ? 0.04 : 0.28 + 0.31 * j
        if (cue === 'victory') pan(at, m.pans?.[j])
        bell(at, spots[i], 0.112, 0.93)
        tone(at, spots[i] / 2, spots[i] * 0.49, 0.52, 0.066, 0.019, 'triangle')
      })
      if (cue === 'victory') brass(1.25, spots[notes.at(-1)], 0.066)
      break
    }
    case 'bells':
      bell(0.27, 224, 0.128, 1.45)
      bell(0.97, 197, 0.131, 1.56)
      tone(1.33, 231, 56, 1.16, 0.076, 0.22)
      break
    case 'hunger':
      air(0.06, 116, 619, 0.59, 0.17, 0.24, 1.47)
      hum(0.21, 87, 1.46, 0.068)
      break
    case 'hatch':
      snap(0.82, 1.21, 0.71)
      for (let i = 0; i < 3; i++) tone(0.89 + i * 0.133, 440 + i * 160, 1400 - i * 142, 0.21, 0.064, 0.033)
      break
    case 'groan':
      for (const f of [219, 167, 126]) tone(0.73, f, f * 0.37, 1.41, 0.069, 0.197, 'triangle')
      sigh(0.88, 0.17)
      break
    case 'leaves':
      for (let i = 0; i < 6; i++) air(0.26 + i * 0.16, 920 + i * 179, 4190, 0.63, 0.083, 0.18, 0.61)
      break
    case 'chorus':
      if (m.rising) {
        for (let i = 0; i < n; i++) hum(0.25 + 0.089 * i, [293.66, 369.99, 440][i], 2.21, 0.077)
        bell(0.31, 2 * [293.66, 369.99, 440][n - 1], 0.058)
      } else {
        const f = [293.66, 369.99, 440][n]
        tone(0.02, f, f * 0.5, 1.63, 0.066, 0.21)
        sigh(0.13)
      }
      break
    case 'seal':
      snap(0.09, 0.6, 0.68)
      air(0.17, 146, 891, 1.04, 0.28, 0.33, 0.79)
      tone(0.19, on ? 92 : 57, on ? 57 : 92, 1.26, 0.102, 0.25, 'triangle')
      thump(1.12, 0.94)
      snap(1.19, 0.49, 0.62)
      if (!on) snap(1.328, 0.87, 0.56)
      break
    case 'tick':
      snap(0, 0.69, 0.19)
      break
    case 'discharge':
      tone(0.086, 77, 841, 0.46, 0.114, 0.161)
      thump(0.34, 1.1)
      air(0.34, 1200, 87, 0.86, 0.23, 0.15)
      break
    case 'pulses':
      if (!n) {
        tone(0.06, 143, 53, 1.4, 0.085, 0.23)
        break
      }
      for (let i = 0; i < n; i++) {
        thump(0.13 + 0.49 * i, 0.47)
        hum(0.13 + 0.49 * i, [130.81, 164.81, 196][room - 310], 0.63, 0.131)
      }
      break
    case 'link':
      for (const f of chimes.slice(0, 3))
        tone(on ? 1.44 : 0.25, f, on ? f : f * 0.49, 1.34, 0.068, 0.226, 'triangle')
      break
    case 'flood':
      for (let i = 0; i < 5; i++) {
        snap(0.2 + i * 0.213, 0.82 + i * 0.09, 0.41)
        hum(0.26 + i * 0.213, (on ? 104 : 156) + i * 11, 0.53, 0.052)
      }
      break
    case 'shrink':
    case 'restore':
      tone(0.126, cue === 'shrink' ? 1070 : 198, cue === 'shrink' ? 196 : 820, 1.07, 0.085, 0.181)
      if (cue === 'restore') {
        thump(1.04, 0.59)
        thump(1.169, 0.5)
        hum(1.2, 99, 0.59)
      } else snap(1.12, 1.38, 0.53)
      break
    case 'clamp':
      slide(0.27, 0.61)
      thump(0.9, 0.71)
      snap(0.962, 0.62, 0.63)
      if (m.swap) bell(1.22, 623, 0.059)
      break
    case 'globes':
      if (n > m.previous) {
        tone(0.17, 718, 210, 0.76, 0.054, 0.13, 'triangle')
        bell(0.884, [392, 493.88, 587.33, 698.46, 784][n - 1], 0.089, 1.61)
      } else {
        for (let i = 0; i < m.previous; i++)
          tone(0.087 + i * 0.193, 722 - i * 88, 1750 - i * 123, 0.55, 0.062, 0.128)
        snap(1.28, 0.81, 0.43)
      }
      break
    case 'circuit':
      coil(0.24, on)
      bell(0.58, on ? 784 : 392, 0.071, 1.45)
      break
    case 'contour':
      tone(0.63, 125, 96, 0.39, 0.117, 0.032, 'sawtooth')
      snap(0.759, 0.82, 0.32)
      break
    case 'resonate':
      for (let i = 1; i <= 4; i++) {
        const f = i * 98
        tone(0.126, f + (on ? 22 : 0), f + (on ? 0 : -44), 2.87, 0.081 / Math.sqrt(i), 0.91)
      }
      snap(1.06, 0.76, 0.39)
      break
    case 'shaft':
      if (on) snap(0.077, 1.09, 0.76)
      coil(0.17, on)
      for (let i = 0; i < 12; i++) snap(0.19 + i * 0.18, 0.69 + 0.14 * (i % 2), 0.32 - i * 0.021)
      break
    case 'relay':
      m.switched.forEach((i, j) => {
        const at = 0.41 + j * 0.21
        pan(at, m.pans?.[j])
        snap(at, 0.93, 0.46)
        if (m.lights[i]) bell(at + 0.081, chimes[i], 0.093)
        else tone(at + 0.052, chimes[i], chimes[i] / 2, 0.54, 0.063, 0.037)
      })
      if (m.lights.every(Boolean)) for (const f of chimes) hum(0.875, f, 1.26, 0.061)
      break
    case 'refused':
      if (m.fault === 'channels') {
        m.lights.forEach((ready, i) => {
          if (!ready) tone(0.37 + 0.19 * i, chimes[i], chimes[i] * 0.44, 0.32, 0.078, 0.033, 'triangle')
        })
      } else if (m.fault === 'load') {
        thump(0.39, 0.78)
        tone(0.52, 196, 87, 0.75, 0.093, 0.126, 'triangle')
        thump(1.03, 0.44)
      } else {
        bell(0.4, 699, 0.077, 0.31)
        bell(0.73, 699, 0.078, 0.31)
      }
      break
    case 'transfer':
      snap(0.127, 0.81, 0.72)
      coil(0.29)
      for (const f of chimes) hum(0.77, f * 2, 1.68, 0.039)
      air(1.37, 191, 3150, 1.21, 0.199, 0.39)
      break
    case 'horizon':
      for (let j = 0; j < 3; j++) bell(0.1 + j * 0.23, [293, 440, 587][j], 0.042, 1.06)
      break
    case 'scatter':
      for (const [i, f] of [587, 440, 275].entries())
        tone(0.18 + i * 0.156, f, f * 0.41, 0.894, 0.092, 0.046, 'triangle')
      air(0.34, 2200, 71, 0.89, 0.13)
      break
    case 'mirror':
      tone(0.02, 219, 232, 2.18, 0.032, 0.63, 'triangle')
      air(0.1, 1200, 1780, 2, 0.044, 0.41, 4)
      break
    case 'wind':
      air(0.01, 327, 1080, 3.83, 0.132, 1.37, 1.28)
      break
    case 'whispers':
      for (let i = 0; i < 7; i++) {
        air(0.13 + i * 0.246, 640 + (i % 3) * 137, 291, 0.46, 0.083, 0.161, 3.1)
        air(i * 0.241, 2457, 4012, 0.29, 0.027, 0.12, 1.16)
      }
      break
    case 'tapping':
      for (const t of [0, 0.069, 0.227, 0.314, 0.709, 1.27, 1.412]) snap(t, 0.78, 0.24)
      break
    case 'idle':
      hum(0.01, 147, 3.15, 0.042)
      hum(0.024, 151, 3.28, 0.031)
      break
    case 'granfalloon':
      tone(0.61, 147, 185, 1.18, 0.084, 0.19, 'triangle')
      bell(0.91, 370, 0.063)
      break
  }
}
