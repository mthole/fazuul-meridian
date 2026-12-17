import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync, statSync, writeFileSync, readFileSync } from 'node:fs'
import { request } from 'node:http'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { WebSocket } from 'ws'
import { publication } from '../publication.js'
import { startAlpha } from '../service.js'

const origin = 'https://island.example.org'
const direct = 'http://127.0.0.1:4281'
const desk = { host: '127.0.0.1:4281', origin: direct }
const player = {
  host: 'island.example.org',
  origin,
  'x-forwarded-proto': 'https',
  'cf-connecting-ip': '203.0.113.7',
}

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'fz-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const published = publication(origin, root)
  const start = () => startAlpha({ folder: join(root, 'island'), hostPort: 4281, published })
  return { ...published, start }
}

function call(socketPath, path, headers, data) {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        socketPath,
        path,
        agent: false,
        method: data ? 'POST' : 'GET',
        headers: { 'content-type': 'application/json', ...headers },
      },
      (res) => {
        let raw = ''
        res.setEncoding('utf8')
        res.on('data', (chunk) => {
          raw += chunk
        })
        res.on('end', () =>
          resolve({ code: res.statusCode, headers: res.headers, json: () => JSON.parse(raw) }),
        )
      },
    )
    req.on('error', reject)
    req.end(data && JSON.stringify(data))
  })
}

test('fixed hosting accepts one exact HTTPS origin and requires private socket paths', () => {
  assert.equal(publication(), null)
  for (const invalid of [
    undefined,
    '',
    'http://island.org',
    'https://localhost',
    'https://127.0.0.1',
    'https://a.example.org/',
    'https://a.example.org?a',
    'https://a.example.org:8443',
    'https://u@island.org',
    'https://a..org',
    'https://*.org',
    'https://a-.org',
    origin + '\n',
  ])
    assert.throws(() => publication(invalid, '/run/fz'))
  assert.throws(() => publication(origin, 'relative/path'))
  assert.throws(() => publication(origin, '/run/fz', true))
  assert.throws(() => publication(origin, '/run/' + 'x'.repeat(110)))
})

test('fixed tunnel isolates host controls, checks origins and resumes a secure pilot over WebSockets', async (t) => {
  const p = fixture(t)
  let service = await p.start()
  t.after(() => service.close())
  assert.equal(service.play, origin)
  assert.equal(service.desk, direct)
  for (const file of [p.player, p.desk]) assert.equal(statSync(file).mode & 0o777, 0o600)
  const status = (extra) => call(p.player, '/api/status', { ...player, ...extra })
  assert.equal((await status()).code, 200)
  for (const extra of [
    { host: 'wrong.example.org' },
    { host: desk.host },
    { 'x-forwarded-proto': 'http' },
    { 'cf-connecting-ip': '' },
    { 'cf-connecting-ip': 'garbage' },
  ])
    assert.equal((await status(extra)).code, 403)
  for (const path of [
    '/control',
    '/desk.js',
    '/island.sqlite',
    '/host/http.sock',
    '/audio/meridian.pack',
    '/arrival.mp3',
    '/voice/ruckus.mp3',
  ])
    assert.equal((await call(p.player, path, player)).code, 404, path)
  assert.equal((await call(p.player, '/control', player, { action: 'invite' })).code, 404)
  assert.equal((await call(p.desk, '/control', player)).code, 403)
  assert.equal((await call(p.desk, '/control', { ...desk, 'cf-connecting-ip': '203.0.113.7' })).code, 403)
  assert.equal((await call(p.desk, '/control', { ...desk, origin }, { action: 'invite' })).code, 403)
  const report = (await call(p.desk, '/control', desk)).json()
  assert.equal(report.link, origin)
  assert.equal(report.fixed, true)
  const { code } = (await call(p.desk, '/control', desk, { action: 'invite' })).json()
  const entry = { code, handle: 'Diver', password: randomBytes(16).toString('hex') }
  assert.equal((await call(p.player, '/api/join', { ...player, origin: direct }, entry)).code, 403)
  const joined = await call(p.player, '/api/join', player, entry)
  assert.equal(joined.code, 200)
  const set = joined.headers['set-cookie'][0]
  assert.ok(set.startsWith('__Host-fazuul=') && set.includes('Secure') && set.includes('HttpOnly'))
  const cookie = set.split(';')[0]
  for (const path of ['/arrival.mp3', '/voice/ruckus.mp3']) {
    const result = await call(p.player, path, { ...player, cookie })
    assert.equal(result.code, 200)
    assert.equal(result.headers['content-type'], 'audio/mpeg')
  }
  assert.equal((await call(p.player, '/audio/meridian.pack', { ...player, cookie })).code, 404)
  const socket = () => new WebSocket('ws+unix://' + p.player + ':/', { headers: { ...player, cookie } })
  const ws = socket()
  await once(ws, 'open')
  ws.send(JSON.stringify({ t: 'join' }))
  const [message] = await once(ws, 'message')
  assert.equal(JSON.parse(message).t, 'hello')
  assert.equal((await status()).json().online, 1)
  ws.close()
  await once(ws, 'close')
  service.close()
  service = await p.start()
  assert.equal((await status({ cookie })).json().account, 'Diver')
})

test('an unrelated file at a socket path is never replaced', async (t) => {
  const p = fixture(t)
  const server = await p.start()
  server.close()
  writeFileSync(p.player, 'keep', { flag: 'wx' })
  await assert.rejects(p.start(), /Unexpected file/)
  assert.equal(readFileSync(p.player, 'utf8'), 'keep')
})
