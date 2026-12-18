// Cue times in seconds. The moving models and their sounds share a clock.
// In particular the pulses here carry no information about puzzle state.
export const goldRate = 1.6,
  shellRate = 1.41,
  orbitRate = 0.54
export const starBeats = [0.32, 0.975, 1.468]
export const channelBeats = [0.079, 0.223, 0.671, 0.716, 1.257, 1.882, 2.042]
export const notesAt = [0, 0.79, 1.27, 2.15, 2.91]
const sequence = [
  [0, 4, 7, 11, 9],
  [2, 7, 9, 11, 7],
  [4, 0, 2, 7, 4],
  [2, 4, 7, 2, 0],
]
export const pipeNote = (phrase, i) => sequence[(phrase || 0) % sequence.length][i]
export const durations = {
  arrivalStatic: 2.04,
  pollen: 3.62,
  canopy: 3.16,
  chill: 2.49,
  undertow: 3.64,
  sheltered: 3.61,
  rumble: 2.02,
  ozone: 2.84,
  singe: 1.42,
  golden: 3.63,
  choral: 5.41,
  starcall: 2.46,
  channels: 2.54,
  spectrum: 4.71,
  shell: 4.23,
}

export function ambientScore(m, { tone, air, snap, pan }) {
  const turn = (at, i) => pan(at, m.pans?.[i])
  const trill = (at, f) => {
    for (let i = 0; i < 5; i++) {
      const pitch = f * (1 + 0.016 * (i % 3))
      tone(at + i * 0.071, pitch, pitch * 1.165, 0.084, 0.018, 0.024)
      air(at + i * 0.071, pitch * 1.19, pitch * 1.48, 0.068, 0.065, 0.008, 4.8)
    }
  }
  switch (m.cue) {
    case 'arrivalStatic':
      snap(0.163, 0.69, 0.5)
      air(0.176, 4850, 848, 0.43, 0.197, 0.027, 0.43)
      air(0.36, 860, 3490, 0.153, 0.18, 0.009, 0.72)
      tone(0.36, 137, 101, 0.29, 0.069, 0.038, 'triangle')
      air(0.683, 2540, 231, 0.537, 0.118, 0.013, 0.48)
      tone(0.678, 318, 60, 1.02, 0.058, 0.012, 'triangle')
      break
    case 'pollen':
      air(0.05, 1135, 324, 2.86, 0.081, 0.756, 0.51)
      for (let i = 0; i < 6; i++) air(0.486 + i * 0.297, 2373 + 401 * (i % 3), 694, 0.296, 0.064, 0.087, 0.73)
      break
    case 'canopy':
      // Each call has its own compass bearing. Hold the first position
      // through the trill, then let the answering whistle cross the gap.
      turn(0, 0)
      turn(0.933, 0)
      trill(0.042, 2464)
      trill(0.564, 1993)
      turn(1.31, 1)
      for (const [i, f] of [1175, 988, 784].entries()) {
        tone(1.365 + i * 0.289, f, f * (i === 2 ? 0.76 : 1.07), i === 2 ? 0.93 : 0.363, 0.033, 0.068)
        tone(1.392 + i * 0.289, 2 * f, 1.634 * f, 0.431, 0.009, 0.044)
      }
      break
    case 'chill':
      air(0.03, 1491, 481, 1.921, 0.162, 0.437, 0.66)
      air(0.166, 4386, 1488, 1.236, 0.048, 0.376, 0.92)
      for (let i = 0; i < 3; i++) snap(0.49 + i * 0.218, 1.83 + i * 0.37, 0.071)
      break
    case 'undertow':
      for (let j = 0; j < 3; j++) {
        air(j * 1.02, 151 + j * 37, 71, 1.53, 0.142, 0.522, 1.87)
        tone(0.039 + j * 1.02, 63 - j * 3, 86, 1.49, 0.058, 0.493, 'triangle')
      }
      tone(0.084, 113, 94, 3.45, 0.039, 1.11)
      break
    case 'sheltered':
      turn(0, 0)
      turn(0.68, 0)
      trill(0.03, 2655)
      turn(1.014, 1)
      trill(1.068, 2982)
      air(0.37, 616, 964, 2.603, 0.073, 0.961, 3.43)
      turn(1.877, 2)
      for (const [i, hz] of [189, 253, 151].entries())
        tone(1.975 + 0.312 * i, hz, hz * 2.173, 0.24, 0.05, 0.046)
      break
    case 'rumble':
      tone(0.006, m.near ? 62 : 56, 58, 1.96, 0.074, 0.264, 'triangle')
      tone(0.074, 117, m.near ? 128 : 119, 1.83, 0.061, 0.382)
      air(0.033, 311, 131, 1.85, 0.145, 0.31, 1.33)
      break
    case 'ozone':
      air(0.063, 5734, 2090, 1.82, 0.055, 0.32, 0.62)
      air(0.61, 5628, 4882, 0.65, 0.047, 0.063, 0.54)
      tone(0.631, 236, 219, 0.482, 0.021, 0.043, 'triangle')
      air(1.44, 1984, 4985, 0.992, 0.059, 0.082, 1.11)
      break
    case 'singe':
      air(0.092, 5673, 1354, 0.289, 0.145, 0.007, 0.78)
      tone(0.09, 1658, 209, 0.103, 0.043, 0.004, 'triangle')
      air(0.219, 7106, 2153, 0.844, 0.085, 0.073, 0.48)
      break
    case 'golden':
      tone(0, 73.42, 73.42, 3.6, 0.083, 1.196)
      tone(0.081, 146.83, 147.18, 3.46, 0.038, 1.095)
      tone(0.121, 220, 219.4, 3.18, 0.033, 1.054)
      break
    case 'choral':
      for (const [i, at] of notesAt.entries()) {
        turn(at, i)
        const f = 293.665 * 2 ** (pipeNote(m.phrase, i) / 12)
        // A lazy swell and a quiet inharmonic attack for glass pipes.
        tone(at, f, f * 0.999, 2.33, 0.042, 0.284)
        tone(at + 0.012, f * 2.003, f * 2, 1.634, 0.018, 0.193)
        tone(at, f * 3.56, f * 3.53, 0.73, 0.007, 0.012)
        if (i === 0) tone(at, f / 2, f / 2, 3.38, 0.047, 0.42)
      }
      break
    case 'starcall':
      for (const [i, at] of starBeats.entries()) {
        turn(at, i)
        const f = [987.77, 1318.51, 1174.66][i]
        tone(at, f, f * 1.003, 0.399, 0.027)
        air(at, 4240, 1800, 0.193, 0.116, 0.003, 0.76)
        tone(at + 0.082, f * 0.498, f * 0.5, 0.569, 0.034, 0.027)
      }
      break
    case 'channels':
      channelBeats.forEach((at, i) => {
        turn(at, i)
        snap(at, 0.64 + 0.157 * (i % 4), 0.157)
        tone(at + 0.037, 204 + 133 * (i % 3), 169, 0.094, 0.026, 0.012, 'triangle')
      })
      break
    case 'spectrum':
      for (const [i, f] of [220, 329.63, 440, 587.33, 659.25].entries())
        tone(i * 0.524, f * 0.984, f, 2.37, 0.028, 0.667)
      break
    case 'shell':
      tone(0, 98, 99, 4.2, 0.063, 1.226)
      tone(0.083, 147, 145, 3.97, 0.047, 1.144)
      air(0.041, 288, 653, 3.36, 0.093, 1.182, 2.643)
      break
  }
}
