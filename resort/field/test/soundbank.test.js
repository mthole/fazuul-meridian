import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { gameAudio, packAudio, cues } from '../audio/pack.js'
import { gameAsset } from '../assets.js'

const bytes = readFileSync(new URL('../audio/meridian.pack', import.meta.url))

test('the game bank round-trips losslessly and serves individual cues only', async () => {
  const clips = gameAudio(bytes)
  assert.equal(cues.filter((k) => k.startsWith('voice/')).length, 18)
  assert.equal(clips.size, 25)
  assert.equal(packAudio((key) => clips.get('/' + key)).compare(bytes), 0)
  const get = async (path) => {
    const response = {
      writeHead(code, headers) {
        this.code = code
        this.headers = headers
      },
      end(payload) {
        this.payload = payload
      },
    }
    await gameAsset({ url: path, method: 'GET', headers: {} }, response, path, true)
    return response
  }
  for (const [key, expected] of clips) {
    const { code, headers, payload } = await get(key)
    assert.equal(code, 200, key)
    assert.equal(headers['Content-Type'], 'audio/mpeg')
    assert.equal(headers['Content-Length'], expected.length)
    assert.equal(headers['Cache-Control'], 'private, no-store')
    assert.equal(payload.compare(expected), 0, key)
  }
  for (const path of [
    '/audio/meridian.pack',
    '/meridian.pack',
    '/audio/pack.js',
    '/voice/unknown.mp3',
    '/canopy-eleven.mp3',
    '/studio/music/arrival.mp3',
  ])
    assert.equal((await get(path)).code, 404, path)
})

test('a bad cue sheet cannot silently swap audio or smuggle unlisted bytes', () => {
  assert.throws(() => gameAudio(bytes.subarray(0, -1)), /Invalid audio cue/)
  assert.throws(() => gameAudio(Buffer.concat([bytes, Buffer.of(0)])), /Unindexed audio/)
  const prefix = bytes.indexOf(10)
  const sheet = JSON.parse(bytes.toString('utf8', 0, prefix))
  sheet[0][0] = 'unexpected.mp3'
  const wrong = Buffer.concat([Buffer.from(JSON.stringify(sheet) + '\n'), bytes.subarray(prefix + 1)])
  assert.throws(() => gameAudio(wrong), /Invalid audio cue/)
  assert.throws(() => gameAudio(packAudio(() => Buffer.from('not music'))), /Expected MP3/)
})
