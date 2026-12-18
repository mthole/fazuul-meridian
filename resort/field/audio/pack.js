// One set of recordings for every copy of the game. The first line is a
// JSON list of [relative cue path, byte length], followed by the original
// MP3 frames. The server returns a view of one cue, never the whole bank.
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { tracks } from '../public/soundtrack.js'
import { announcements, recitals, roomTakes, innerVoices } from '../public/speech.js'
import { recordings } from '../outcomes.js'

export const cues = [
  ...Object.keys(tracks).map((k) => k + '.mp3'),
  ...[
    ...recordings,
    ...Object.keys(innerVoices),
    ...Object.keys(announcements),
    ...Object.keys(recitals),
    ...Object.keys(roomTakes),
  ].map((k) => 'voice/' + k + '.mp3'),
].sort()

export function packAudio(readCue) {
  const data = cues.map((key) => readCue(key))
  const index = cues.map((key, i) => [key, data[i].length])
  return Buffer.concat([Buffer.from(JSON.stringify(index) + '\n'), ...data])
}

export function gameAudio(bytes = readFileSync(new URL('./meridian.pack', import.meta.url))) {
  const line = bytes.indexOf(10)
  if (line < 1 || line > 16384) throw Error('Missing audio cue sheet')
  const index = JSON.parse(bytes.toString('utf8', 0, line))
  if (!Array.isArray(index) || index.length !== cues.length) throw Error('Unexpected audio cue count')
  const clips = new Map()
  let pos = line + 1
  for (const row of index) {
    const [key, size] = row
    if (key !== cues[clips.size] || !Number.isSafeInteger(size) || size < 3 || size > bytes.length - pos)
      throw Error('Invalid audio cue at ' + pos)
    const sound = bytes.subarray(pos, pos + size)
    if (sound.toString('latin1', 0, 3) !== 'ID3' && !(sound[0] === 255 && (sound[1] & 224) === 224))
      throw Error('Expected MP3 audio for ' + key)
    clips.set('/' + key, sound)
    pos += size
  }
  if (pos !== bytes.length) throw Error('Unindexed audio bytes')
  return clips
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [input, output] = process.argv.slice(2)
  if (!input || !output) throw Error('Pass an input directory and a new output file.')
  const bank = packAudio((key) => readFileSync(resolve(input, key)))
  gameAudio(bank)
  writeFileSync(output, bank, { flag: 'wx' })
}
