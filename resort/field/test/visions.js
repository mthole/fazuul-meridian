// Run the first discoveries with real inputs and a second witness. Only
// the witness has a late-game part to exercise the longest clue preview.
import { launchBrowser } from './browser-engine.js'
import { DatabaseSync } from 'node:sqlite'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { Game } from '../engine.js'
import { rooms, scenes } from '../catalog.js'

const file = join(mkdtempSync(join(tmpdir(), 'meridian-test-')), 'visions.sqlite')
const db = new DatabaseSync(file)
const island = new Game(db)
const witness = island.join(() => {})
island.enter(witness, 285)
Object.assign(witness.d, { x: -3, z: 3.2, bag: [64], name: 'Scout' })
island.save()
db.close()
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: file, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const [out] = await once(server.stdout, 'data')
  const url = out.toString().match(/http:\/\/[^\s]*/)[0]
  browser = await launchBrowser()
  const problems = []
  async function guest(key) {
    const p = await browser.newPage({ isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } })
    p.setDefaultTimeout(13000)
    if (key) await p.addInitScript((k) => (sessionStorage.meridian = k), key)
    p.on('pageerror', (e) => problems.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') problems.push(m.text().slice(0, 160))
    })
    p.events = []
    p.on('websocket', (ws) =>
      ws.on('framereceived', ({ payload }) => {
        const m = JSON.parse(payload)
        if (m.t === 'fx' || m.t === 'line') p.events.push(m)
      }),
    )
    await p.goto(url)
    await p.waitForSelector('#cover', { state: 'hidden' })
    await p.tap('#help')
    await p.tap('#close')
    await p.waitForSelector('#audio.on')
    return p
  }
  const player = await guest()
  assert(await player.locator('#pack').isHidden())
  async function walk(dir, id) {
    await player.tap('#rose .' + dir)
    await player.locator('#title', { hasText: rooms[id].title }).waitFor()
    await player.locator('#interact', { hasText: 'Stop walking' }).waitFor({ state: 'hidden' })
  }
  async function take(name) {
    await player.tap('#look')
    await player.locator('[data-op=floor]', { hasText: name }).first().tap()
    await player.locator('[data-op=cmd]', { hasText: 'Take ' + name }).tap()
    await player.waitForSelector('#pack [title*="' + name + '"]')
  }
  async function vision(owner, other, kind, key) {
    await owner.tap('#pack button:first-child')
    await owner.tap('[data-arg=think]')
    await owner.waitForSelector('body.vision', { state: 'attached' })
    await owner.waitForTimeout(1770)
    assert.equal(await other.locator('body.vision').count(), 0)
    assert.equal(owner.events.filter((e) => e.what === 'think').at(-1).vision, kind)
    const visible = other.events.filter((e) => e.what === 'think').at(-1)
    assert(visible && !('vision' in visible))
    assert(!other.events.some((e) => e.text === scenes[key]))
    const file = join(tmpdir(), 'resort-fieldVis-' + browser.browserType().name() + '-' + kind + '.jpg')
    await owner.screenshot({ path: file, quality: 92 })
    const clue = owner.locator('#thoughtText')
    await clue.waitFor()
    assert.equal(await clue.textContent(), scenes[key])
    return clue
  }
  await walk('W', 286)
  await walk('S', 291)
  await walk('S', 290)
  await take('gwingus')
  await player.tap('#pack button:first-child')
  await player.tap('[data-arg=press]')
  await player
    .locator('#transcript')
    .getByText(/wobbles/)
    .waitFor()
  await walk('S', 289)
  await walk('W', 285)
  await take('snuge')
  await player.tap('#pack button:first-child')
  await player.tap('[data-op=combine]')
  await player.tap('[data-op=join][data-arg="1"]')
  await player.waitForSelector('#pack [title*="rhubarb"]')
  assert.deepEqual(
    player.events.filter((e) => ['press', 'combine', 'take'].includes(e.what)).map((e) => e.what),
    ['take', 'press', 'take', 'combine'],
  )
  const other = await guest(witness.key)
  const tower = await vision(player, other, 'tower', 1303)
  assert(await tower.evaluate((e) => e.clientHeight >= e.scrollHeight - 1))
  // Beyond both the old pose and transcript timeouts, the exact passage stays.
  await player.waitForTimeout(11200)
  assert(await tower.isVisible())
  assert(await player.locator('body.vision').count())
  assert.equal(await tower.textContent(), scenes[1303])
  await player.tap('#thoughtDone')
  await player.waitForSelector('body.vision', { state: 'detached' })
  assert(!(await player.locator('#transcript').getByText(scenes[1303]).count()))
  await player.tap('#journal')
  assert((await player.innerText('#notes')).includes(scenes[1303]))
  await player.tap('#close')
  console.log('Walk, button, assembly, tower vision, readout and notebook passed')
  const desert = await vision(other, player, 'statues', 1317)
  await other.setViewportSize({ width: 320, height: 568 })
  const top = await desert.evaluate((e) => {
    e.scrollTop = 75
    return e.scrollTop
  })
  assert(top > 0)
  await player.tap('#talk')
  await player.fill('#command', 'Can you see the tower?')
  await player.tap('#send')
  await other.waitForTimeout(650)
  assert(other.events.some((e) => e.text === 'Can you see the tower?'))
  assert.equal(await desert.evaluate((e) => e.scrollTop), top)
  assert.equal(await desert.textContent(), scenes[1317])
  await other.keyboard.press('Escape')
  await other.waitForSelector('body.vision', { state: 'detached' })
  await other.tap('#history')
  assert((await other.innerText('.log')).includes(scenes[1317]))
  assert((await other.innerText('.log')).includes('Can you see the tower?'))
  assert.deepEqual(problems, [])
  console.log(
    'Long clue, reading position during chat and private delivery passed on ' + browser.browserType().name(),
  )
} finally {
  await browser?.close()
  server.kill()
}
