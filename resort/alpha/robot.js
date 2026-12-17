// Regenerate the built-in robot performances with eSpeak NG and FFmpeg.
// Only prewritten game lines go into the local synthesizer.
import { execFileSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { outcome } from '../field/outcomes.js'
import { announcements } from '../field/public/speech.js'
const dir = resolve(process.argv[2] || '../field/robot')
mkdirSync(dir, { recursive: true })
const cast = [
  [3, 'en-us+m5', 65],
  [39, 'en-gb+m1', 37],
  [53, 'en-us+m3', 64],
  [66, 'en-gb+m2', 40],
  [7, 'en-us+m2', 50],
  [13, 'en-gb+f3', 40],
  [24, 'en-us+m3', 15],
  [25, 'en-gb+m3', 53],
  [41, 'en-us+m1', 38],
  [45, 'en-gb+f4', 65],
]
for (const [index, voice, pitch] of cast) {
  if (process.argv[3] && process.argv[3] !== outcome(index).clip) continue
  render(outcome(index), voice, pitch)
}
for (const [clip, text] of Object.entries(announcements)) {
  if (process.argv[3] && process.argv[3] !== clip) continue
  render(
    { clip, lines: [[0, text]], delay: 0, end: clip === 'transport' || clip === 'cleared' ? 1.44 : 1.12 },
    'en-gb+f3',
    48,
  )
}
function render({ clip, lines, delay, end }, voice, pitch) {
  const rate = 22050,
    length = end - delay
  const audio = Buffer.alloc(Math.ceil(length * rate) * 2)
  for (const [i, [start, text]] of lines.entries()) {
    const until = lines[i + 1]?.[0] ?? length
    const target = Math.max(0.3, until - start - 0.035)
    const speak = (speed) =>
      execFileSync('espeak-ng', [
        '-v',
        voice,
        '-p',
        String(pitch),
        '-s',
        String(speed),
        '-z',
        '--stdout',
        text,
      ]).subarray(44)
    const sample = speak(169)
    const speed = Math.max(105, Math.min(330, Math.round((169 * sample.length) / (2 * rate * target))))
    const buf = speak(speed)
    const ratio = Math.max(0.5, buf.length / (2 * rate * target))
    const fit = execFileSync(
      'ffmpeg',
      [
        '-nostdin',
        '-loglevel',
        'error',
        '-f',
        's16le',
        '-ar',
        String(rate),
        '-ac',
        '1',
        '-i',
        'pipe:0',
        '-af',
        'atempo=' + ratio + ',afade=t=out:st=' + Math.max(0, target - 0.04) + ':d=0.04',
        '-f',
        's16le',
        'pipe:1',
      ],
      { input: buf },
    )
    fit.copy(audio, Math.round(start * rate) * 2, 0, Math.round(target * rate) * 2)
  }
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-nostdin',
      '-loglevel',
      'error',
      '-f',
      's16le',
      '-ar',
      String(rate),
      '-ac',
      '1',
      '-i',
      'pipe:0',
      '-af',
      'highpass=f=105,lowpass=f=8300,acompressor=threshold=0.19:ratio=3:makeup=1.32,alimiter=limit=0.7:level=disabled:latency=1',
      '-ar',
      '44100',
      '-b:a',
      '96k',
      join(dir, clip + '.mp3'),
    ],
    { input: audio },
  )
  console.log(clip, length.toFixed(2) + 's')
}
