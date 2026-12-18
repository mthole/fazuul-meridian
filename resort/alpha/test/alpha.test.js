import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, rmSync } from 'node:fs'
import { once } from 'node:events'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { WebSocket } from 'ws'
import { Accounts, DAY } from '../accounts.js'
import { Island } from '../island.js'
import { startAlpha } from '../service.js'
import { restore } from '../restore.js'
import { verifyBackup } from '../snapshots.js'

function folder(t) {
  const folder = mkdtempSync(join(tmpdir(), 'fazuul-check-'))
  t.after(() => rmSync(folder, { recursive: true, force: true }))
  return folder
}
function pass() {
  return randomBytes(19).toString('hex')
}
test('simultaneous redemptions, duplicates, expiry, password recovery and revocation', async (t) => {
  let now = Date.now()
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const accounts = new Accounts(db, () => now)
  const first = accounts.issue()
  const creds = { password: pass(), code: first.code, handle: 'Skyglow' }
  const uses = await Promise.allSettled(
    ['GuestOne', 'GuestTwo'].map((handle) => accounts.authenticate('join', { ...creds, handle })),
  )
  assert.equal(uses.filter((r) => r.status === 'fulfilled').length, 1)
  const id = uses.find((r) => r.status === 'fulfilled').value
  const { handle } = accounts.account(id)
  const key = accounts.session(id)
  const second = accounts.issue(2, 1)
  await assert.rejects(
    accounts.authenticate('join', { ...creds, handle: handle.toLowerCase(), code: second.code }),
    /taken/,
  )
  assert.equal(accounts.list()[0].usesLeft, 2)
  accounts.revoke(second.id)
  await assert.rejects(accounts.authenticate('join', { ...creds, code: second.code }), /invalid/)
  const third = accounts.issue(3, 1)
  now += 2 * DAY
  await assert.rejects(accounts.authenticate('join', { ...creds, code: third.code }), /invalid/)
  const one = accounts.issue(1, 1, id),
    two = accounts.issue(1, 1, id)
  await assert.rejects(accounts.authenticate('recover', { password: pass(), code: one.code }), /invalid/)
  const password = pass()
  await accounts.authenticate('recover', { password, code: two.code })
  assert(!accounts.resolve(key))
  await assert.rejects(accounts.authenticate('login', { handle, password: creds.password }), /Check/)
  assert.equal(await accounts.authenticate('login', { handle: handle.toLowerCase(), password }), id)
  assert(!JSON.stringify(db.prepare('select * from accounts').all()).includes(password))
  const token = accounts.session(id)
  assert(!JSON.stringify(db.prepare('select * from sessions').all()).includes(token))
  now += 31 * DAY
  assert(!accounts.resolve(token))
})
test('local control, private game and status on separate ports, authenticated WebSockets and cookie sessions', async (t) => {
  const dir = folder(t)
  const service = await startAlpha({ folder: dir, source: new URL('../package.json', import.meta.url) })
  t.after(() => service.close())
  const { play, desk } = service
  const post = (origin, path, body, headers = {}) =>
    fetch(origin + path, {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json', ...headers },
      body: JSON.stringify(body),
    })
  const admin = async (body) => {
    const r = await post(desk, '/control', body)
    assert.equal(r.status, 200)
    return r.json()
  }
  for (const path of [
    '/control',
    '/island.sqlite',
    '/desk.js',
    '/desk.css',
    '/items.json',
    '/main.js',
    '/server.js',
    '/api/session',
    '/field/',
    '/source-material/',
  ])
    assert.equal((await fetch(play + path)).status, 404, path)
  assert.equal((await fetch(play + '/play', { redirect: 'manual' })).status, 303)
  assert.equal((await post(play, '/control', { action: 'invite' })).status, 404)
  assert.equal((await post(desk, '/control', { action: 'invite' }, { origin: play })).status, 403)
  assert.equal((await fetch(desk + '/control', { headers: { 'cf-ray': 'boundary' } })).status, 403)
  assert.equal((await post(play, '/api/join', {}, { origin: desk })).status, 403)
  assert.equal((await post(play, '/api/join', { handle: 'A'.repeat(5000) })).status, 413)
  assert.equal((await fetch(play + '/gate.mp4', { headers: { range: 'bytes=0-1' } })).status, 206)
  assert.equal((await fetch(play + '/source.tar.gz')).status, 200)
  const { code } = await admin({ action: 'invite' })
  const credential = { code, password: pass(), handle: 'Wader' }
  const joined = await post(play, '/api/join', credential)
  assert.equal(joined.status, 200)
  const set = joined.headers.get('set-cookie')
  assert(set.includes('HttpOnly') && set.includes('SameSite=Lax'))
  assert(!(await joined.text()).includes(credential.password))
  const cookie = set.split(';')[0]
  assert.equal((await post(play, '/api/join', credential)).status, 403)
  assert.equal((await fetch(play + '/play', { headers: { cookie } })).status, 200)
  const address = play.replace('http:', 'ws:')
  for (const headers of [{ origin: play }, { origin: desk, cookie }]) {
    const ws = new WebSocket(address, { headers })
    ws.on('error', () => {})
    const [err] = await new Promise((r) =>
      ws.on('unexpected-response', (_, res) => {
        r([res.statusCode])
        res.resume()
      }),
    )
    assert.equal(err, headers.cookie ? 403 : 401)
  }
  const enter = async () => {
    const ws = new WebSocket(address, { origin: play, headers: { cookie } })
    const history = []
    ws.on('message', (m) => history.push(JSON.parse(m)))
    await once(ws, 'open')
    ws.send(JSON.stringify({ t: 'join', key: pass() }))
    await once(ws, 'message')
    assert.equal(history[0].t, 'hello')
    assert(!Object.hasOwn(history[0], 'key'))
    return { ws, history }
  }
  const first = await enter()
  const one = await (await fetch(desk + '/control')).json()
  assert.equal(one.users[0].handle, 'Wader')
  assert.equal(one.users[0].alias, 'Wader')
  const id = one.users[0].id
  // A signed page travels only to the room and the private operator.
  const waitFor = async (match) => {
    const signal = AbortSignal.timeout(4000)
    while (!first.history.some(match)) await once(first.ws, 'message', { signal })
    return first.history.findLast(match)
  }
  const pos = await waitFor((m) => m.t === 'position')
  const ticket = await waitFor((m) => m.t === 'ticket')
  assert.equal(ticket.goal, 'gate')
  assert.equal(ticket.dir, 'W')
  first.ws.send(JSON.stringify({ t: 'ticket', op: 'hide', token: pos.token }))
  await waitFor((m) => m.t === 'ticket' && m.mode === null)
  first.ws.send(
    JSON.stringify({
      t: 'book',
      op: 'sign',
      room: 1,
      token: pos.token,
      text: 'Wind over the arch',
      previous: '',
    }),
  )
  await waitFor((m) => m.t === 'signed')
  const record = (await (await fetch(desk + '/control')).json()).posts[0]
  assert.equal(record.name, 'Wader')
  assert.equal(record.text, 'Wind over the arch')
  assert.deepEqual(Object.keys(record).sort(), ['id', 'name', 'room', 'text', 'when'])
  assert.equal(
    (await post(play, '/control', { action: 'erase-post', id: record.id }, { cookie })).status,
    404,
  )
  assert(!JSON.stringify(await (await fetch(play + '/api/status')).json()).includes(record.text))
  assert.equal(
    (await post(desk, '/control', { action: 'erase-post', id: record.id }, { origin: play })).status,
    403,
  )
  await admin({ action: 'erase-post', id: record.id })
  assert.deepEqual((await (await fetch(desk + '/control')).json()).posts, [])
  assert.equal((await post(desk, '/control', { action: 'erase-post', id: record.id })).status, 404)
  const retire = once(first.ws, 'close')
  const second = await enter()
  assert.equal((await retire)[0], 4001)
  assert.equal(second.history[0].fresh, false)
  assert.equal((await (await fetch(play + '/api/status')).json()).online, 1)
  const paused = once(second.ws, 'close')
  await admin({ action: 'pause' })
  assert.equal((await paused)[0], 4004)
  assert.equal((await fetch(play + '/play', { headers: { cookie }, redirect: 'manual' })).status, 303)
  await admin({ action: 'resume' })
  const third = await enter()
  const closed = once(third.ws, 'close')
  await admin({ action: 'suspend', id })
  assert.equal((await closed)[0], 4006)
  assert.equal((await post(play, '/api/login', credential)).status, 403)
  await admin({ action: 'reinstate', id })
  const login = await post(play, '/api/login', credential)
  assert.equal(login.status, 200)
  const next = login.headers.get('set-cookie').split(';')[0]
  await post(play, '/api/logout', {}, { cookie: next })
  assert.equal((await fetch(play + '/play', { headers: { cookie: next }, redirect: 'manual' })).status, 303)
})
test('manual, daily, reset and restart snapshots preserve the expected accounts and world', async (t) => {
  const dir = folder(t)
  let island = new Island(dir)
  t.after(() => island.shutdown())
  const code = island.accounts.issue().code
  const id = await island.accounts.authenticate('join', { handle: 'Swimmer', password: pass(), code })
  const guest = island.game.join(() => true)
  guest.d.bag = [0, 1]
  island.game.enter(guest, 285)
  island.game.leave(guest)
  island.db.prepare('UPDATE accounts SET pilot=? WHERE id=?').run(guest.key, id)
  island.maintenance()
  island.maintenance()
  assert.equal(island.report().saves.length, 1)
  const name = island.control('backup', {}).name
  verifyBackup(join(dir, 'backups', name))
  island.shutdown()
  island = new Island(dir)
  assert.equal(island.accounts.account(id).guest, guest.key)
  assert.deepEqual(island.game.load(guest.key).bag, [0, 1])
  assert.throws(() => island.control('reset', { confirm: '' }), /RESET ISLAND/)
  assert.equal(island.game.load(guest.key).room, 285)
  const before = island.control('reset', { confirm: 'RESET ISLAND' })
  assert(!island.game.load(guest.key))
  assert.equal(island.accounts.account(id).handle, 'Swimmer')
  assert.equal(island.accounts.account(id).guest, null)
  const saved = new DatabaseSync(join(dir, 'backups', before.name), { readOnly: true })
  assert.equal(JSON.parse(saved.prepare('SELECT value FROM field WHERE id=?').get(guest.key).value).room, 285)
  saved.close()
  for (let i = 1; i <= 16; i++) island.snapshots.write(island.db, 'daily', new Date(Date.now() + i * DAY))
  assert.equal(island.report().saves.filter((s) => s.name.startsWith('daily-')).length, 14)
  assert.equal(island.report().saves.length, 16)
  assert.throws(() => restore(dir, before.name), /lock/)
  assert.throws(() => restore(dir, '../island.sqlite'), /filename/)
  island.shutdown()
  restore(dir, before.name)
  island = new Island(dir)
  assert.equal(island.game.load(guest.key).room, 285)
  assert.equal(island.accounts.list().length, 0)
  assert.equal(island.db.prepare('SELECT COUNT(*) n FROM sessions').get().n, 0)
  assert.equal(island.report().saves.filter((f) => f.name.startsWith('restore-')).length, 1)
})
