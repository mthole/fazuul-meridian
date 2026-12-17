// Original fallback score. Render once with node music/compose.js and ffmpeg.
// Each movement has 24 bars in 4/4 at 75 bpm. Wrap every release and echo at the seam.
import { spawnSync } from 'node:child_process'
const sr = 44100,
  beat = 0.8,
  frames = sr * beat * 96,
  tau = Math.PI * 2
const audio = new Float32Array(frames * 2)
function voice(start, beats, note, level, pan, kind) {
  const f = 440 * 2 ** ((note - 69) / 12)
  const at = Math.round(start * beat * sr),
    length = Math.round(beats * beat * sr)
  const l = Math.sqrt((1 - pan) / 2) * level,
    r = Math.sqrt((1 + pan) / 2) * level
  for (let j = 0; j < length; j++) {
    const t = j / sr,
      q = j / length,
      theta = tau * f * t
    let y = 0
    if (kind === 'pad') {
      const vib = 0.18 * Math.sin(tau * 0.24 * t)
      y =
        Math.sin(Math.PI * q) ** 1.6 *
        (Math.sin(theta + vib) + 0.38 * Math.sin(theta * 1.003 - vib) + 0.12 * Math.sin(theta * 2.006))
    } else if (kind === 'bass') {
      y = Math.sin(Math.PI * q) ** 0.75 * (Math.sin(theta) + 0.28 * Math.sin(2 * theta))
    } else {
      const bell = kind === 'glass'
      const env = (1 - Math.exp(-t * (bell ? 58 : 170))) * Math.exp(-q * 6) * (1 - q)
      y =
        env *
        (Math.sin(theta + 0.23 * Math.sin(theta * 2.003) * Math.exp(-t * 3)) +
          0.28 * Math.sin(theta * (bell ? 2.018 : 3.998)) * Math.exp(-t * 3) +
          0.09 * Math.sin(theta * 5.27) * Math.exp(-t * 8))
    }
    const i = 2 * ((at + j) % frames)
    audio[i] += y * l
    audio[i + 1] += y * r
  }
}
const motifs = [
  [
    [0, 7],
    [1.5, 14],
    [3, 16],
    [6, 9],
    [9.5, 7],
    [10, 4],
    [12, 2],
  ],
  [
    [0, 0],
    [0.75, 7],
    [2.5, 12],
    [4, 3],
    [6, 7],
    [7, 14],
    [10.5, 12],
    [12, 7],
    [13.5, 3],
  ],
  [
    [1, 12],
    [4.5, 7],
    [8, 2],
    [11, 3],
    [11.75, 10],
  ],
  [
    [0, 7],
    [1.5, 14],
    [3, 19],
    [5.5, 11],
    [6.25, 9],
    [8, 7],
    [11.5, 4],
    [12, 11],
    [14, 14],
  ],
  [
    [0.5, 0],
    [2, 4],
    [3.5, 7],
    [5, 14],
    [10, 9],
    [13, 4],
    [14.5, 2],
  ],
  [
    [1, 7],
    [3.5, 10],
    [4.75, 14],
    [7, 12],
    [11.5, 5],
    [13, 7],
  ],
  [
    [0, 2],
    [2.5, 9],
    [5, 14],
    [8.25, 12],
    [10.5, 7],
    [13.5, 3],
  ],
]
for (const [z, name] of ['arrival', 'canopy', 'vault', 'vesper', 'atrium', 'storm', 'understory'].entries()) {
  if (process.argv[2] && process.argv[2] !== name) continue
  audio.fill(0)
  const chords = [
    [
      [38, 57, 61, 64, 66],
      [33, 52, 59, 61, 64],
      [35, 54, 57, 61, 62],
      [31, 50, 54, 57, 59],
    ],
    [
      [35, 54, 57, 61, 62],
      [31, 50, 54, 57, 59],
      [40, 55, 59, 62, 66],
      [33, 52, 55, 59, 62],
    ],
    [
      [35, 54, 57, 61, 62],
      [35, 50, 54, 59, 64],
      [31, 50, 54, 57, 61],
      [30, 49, 52, 59, 61],
    ],
    [
      [31, 54, 57, 59, 62],
      [35, 54, 57, 61, 64],
      [33, 52, 55, 59, 62],
      [38, 54, 57, 61, 64],
    ],
    [
      [38, 54, 57, 61, 64],
      [35, 54, 59, 62, 66],
      [31, 54, 57, 62, 66],
      [33, 52, 57, 61, 62],
    ],
    [
      [35, 50, 54, 59, 61],
      [30, 52, 54, 57, 61],
      [33, 52, 55, 59, 62],
      [35, 50, 54, 57, 61],
    ],
    [
      [35, 50, 54, 59, 64],
      [40, 52, 55, 59, 66],
      [31, 54, 57, 59, 62],
      [30, 52, 57, 59, 61],
    ],
  ][z]
  for (let bar = 0; bar < 12; bar++) {
    const [root, ...notes] = chords[(bar + (bar >= 8 ? 2 : 0)) % 4],
      at = bar * 8
    voice(at - 0.5, 9, root, 0.118, 0, 'bass')
    notes.forEach((n, i) =>
      voice(at - 1 + i * 0.22, 10.5, n, 0.044 - i * 0.003, [-0.68, 0.5, 0.72, -0.38][i], 'pad'),
    )
    if (z === 1)
      for (const j of [0, 1.5, 3.5, 5, 6.5])
        voice(at + j, 1.6, root + 12 + (j === 5 ? 7 : 0), 0.065, 0.22, 'wood')
    if (z === 3)
      for (const j of [0, 1.5, 2, 4, 5, 6.5]) {
        voice(at + j, 2.75, notes[(j * 2 + bar) % 4], 0.051, Math.sin(j + bar) * 0.54, 'wood')
        if (j === 0) voice(at + 1, 7, root + 19, 0.03, -0.36, 'glass')
      }
    if (z === 2) voice(at + 2.5, 9, root + 24, 0.033, 0.56, 'glass')
    if (z === 4) {
      for (const [i, b] of [0, 1.5, 3, 5.5].entries()) voice(at + b, 4, notes[i], 0.047, 0.33, 'wood')
    }
    if (z === 5) {
      voice(at + 0.5, 4, root + 12, 0.065, -0.32, 'wood')
      voice(at + 3.5, 3, root + 19, 0.036, 0.45, 'wood')
    }
    if (z === 6) {
      for (const b of [1.25, 3.5, 4, 6.25])
        voice(at + b, 1.5, root + 12 + (b > 4 ? 14 : 7), 0.042, Math.sin(b + bar) * 0.72, 'wood')
    }
    if (bar % 2 === 0)
      motifs[z].forEach(([t, n], i) => {
        const harmony = bar === 4 || bar === 10 ? 12 : 0
        const base = [62, 59, 59, 55, 62, 47, 59][z]
        voice(
          at + t,
          5,
          base + n + (i % 3 === 0 ? harmony : 0),
          0.079 - i * 0.003,
          Math.sin(i + bar) * 0.54,
          [1, 4, 6].includes(z) ? 'wood' : 'glass',
        )
      })
  }
  // Quiet cross-channel reflections and diffuse tails.
  for (const [s, g] of [
    [0.6, 0.27],
    [0.907, 0.16],
    [0.069, 0.18],
    [0.119, 0.15],
    [0.223, 0.12],
    [0.347, 0.1],
  ]) {
    const old = audio.slice(),
      lag = Math.round(s * sr)
    for (let i = 0; i < frames; i++) {
      const j = ((i + frames - lag) % frames) * 2
      audio[2 * i] += g * old[j + 1]
      audio[2 * i + 1] += g * old[j]
    }
  }
  const output = spawnSync(
    'ffmpeg',
    [
      '-v',
      'error',
      '-y',
      '-f',
      'f32le',
      '-ar',
      String(sr),
      '-ac',
      '2',
      '-i',
      '-',
      '-b:a',
      '160k',
      'music/' + name + '.mp3',
    ],
    { input: Buffer.from(audio.buffer) },
  )
  if (output.status !== 0) throw Error(output.stderr?.toString() || 'ffmpeg required')
  console.log(name)
}
