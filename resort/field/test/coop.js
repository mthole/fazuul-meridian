import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync } from 'node:fs'
import { Game } from '../engine.js'

const file = join(mkdtempSync(join(tmpdir(), 'fa-scene-')), 'world.sqlite')
const db = new DatabaseSync(file),
  g = new Game(db)
const parts = []
function pilot(room, bag = [], more = {}) {
  const p = g.join(() => {})
  g.enter(p, room)
  Object.assign(p.d, { bag, ...more })
  parts.push(p)
  return p
}
pilot(290, [0, 2, 5, 58, 61], { name: 'Juniper' })
pilot(290, [12], { name: 'The Red Queen' })
pilot(290, [42], { name: 'Sol' })
g.world.floor[290] = [3, 1]
g.save()
db.close()
const proc = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: file, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const [out] = await once(proc.stdout, 'data')
const url = out.toString().match(/http:\/\/[^\s]*/)[0]
const browser = await chromium.launch({
  channel: 'chrome',
  headless: true,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  async function launch(mobile = false, i = 0, start) {
    const p = await browser.newPage(
      mobile
        ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }
        : { viewport: { width: 1366, height: 840 } },
    )
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => console.log('error', e.message, e.stack?.slice(0, 412)))
    p.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') console.log(m.type(), m.text().slice(0, 1000))
    })
    p.on('response', (r) => {
      if (!r.ok()) console.log('connection problem', r.url())
    })
    await p.addInitScript((key) => (sessionStorage.meridian = key), parts[i].key)
    if (start) await start(p)
    await p.goto(url)
    await p.waitForSelector('#cover', { state: 'hidden' })
    return p
  }
  const enter = async (p, text) => {
    await p.keyboard.press('Enter')
    await p.fill('#command', text)
    await p.press('#command', 'Enter')
    await p.waitForTimeout(180)
  }
  const { default: assert } = await import('node:assert/strict')
  const errors = []
  const record = (p) => {
    p.on('pageerror', (e) => errors.push(e.message))
    const msgs = []
    p.on('websocket', (ws) =>
      ws.on('framereceived', (e) => {
        const m = JSON.parse(e.payload)
        if (m.t !== 'district') msgs.push(m)
      }),
    )
    p.events = msgs
  }
  const [a, b, c] = await Promise.all([
    launch(true, 0, record),
    launch(false, 1, record),
    launch(true, 2, record),
  ])
  const waitText = async (p, sel, content) =>
    p.locator(sel).getByText(content, { exact: false }).first().waitFor()
  const op = (p, key, arg) => p.click('[data-op="' + key + '"]' + (arg ? '[data-arg="' + arg + '"]' : ''))
  const modal = async (p, key) => p.waitForSelector('dialog[open][data-page=' + key + ']')
  const last = (p, t) => p.events.findLast((m) => m.t === t)
  // Each socket has its own delivery schedule. A DOM change in the first
  // browser does not imply that the other clients have processed a frame.
  const received = (what, ...guests) =>
    Promise.all(
      guests.map(async (p) => {
        const until = Date.now() + 5000
        while (!p.events.some((m) => m.t === 'fx' && m.what === what)) {
          if (Date.now() >= until) assert.fail('Missing ' + what + ' on a connected client')
          await new Promise((resolve) => setTimeout(resolve, 16))
        }
      }),
    )
  await a.tap('#look')
  await op(a, 'floor')
  await modal(a, 'floor')
  await enter(b, 'take #1')
  await a.waitForSelector('dialog', { state: 'hidden' })
  assert(!last(a, 'pack').bag.includes(3))
  assert(last(b, 'pack').bag.includes(3))
  console.log('No stale pickup after a different guest takes the item')
  await a.tap('#pack button:nth-child(4)')
  await op(a, 'experiment', 'think')
  await modal(a, 'focus')
  await a.click('[data-op=focus]:has-text("The Red Queen")')
  await waitText(a, '#thoughtCard', /hexagonal slot/i)
  await received('think', a, b, c)
  const view = last(a, 'line')
  assert.match(view.text, /The Red Queen/)
  for (const p of [b, c]) {
    assert(!p.events.some((n) => n.text === view.text))
    const thought = p.events.find((n) => n.t === 'fx' && n.what === 'think')
    assert.equal(thought?.k, 58)
    assert(!('target' in thought))
    assert(!('text' in thought))
  }
  await a.tap('#thoughtDone')
  console.log('Private vision from an object with a target name')
  await a.tap('#look')
  await a.click('[data-op=player]:has-text("The Red Queen")')
  await op(a, 'whisper')
  await a.fill('[data-form=whisper] input', 'Come to the door to meet me')
  await a.press('[data-form=whisper] input', 'Enter')
  await waitText(b, '#transcript', /Come to the door/)
  await received('whisper', a, b)
  assert(!c.events.some((n) => n.text?.includes('Come to the door')))
  for (const p of [a, b]) assert.equal(last(p, 'fx').what, 'whisper')
  assert(!c.events.some((n) => n.what === 'whisper'))
  await a.tap('#pack button:first-child')
  await op(a, 'combine')
  await a.tap('#back')
  await modal(a, 'item')
  await a.tap('#close')
  await a.tap('#talk')
  await a.fill('#command', 'The light is moving.')
  await a.selectOption('#channel', 'cmd')
  assert.equal(await a.inputValue('#command'), '')
  await a.selectOption('#channel', 'say')
  assert.equal(await a.inputValue('#command'), 'The light is moving.')
  await a.tap('#send')
  await waitText(c, '#transcript,#tags', 'The light is moving.')
  await received('say', a, b, c)
  assert(!c.events.some((n) => n.what === 'whisper' || n.text?.includes('Come to the door')))
  console.log('Private recipient, draft separation, public chat and back button passed')
  const touch = await a.context().newCDPSession(a)
  const coords = async (i) => a.locator('#pack button:nth-child(' + i + ')').boundingBox()
  const left = await coords(1),
    right = await coords(2)
  const dispatch = (type, box) =>
    touch.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: box ? [{ x: box.x + box.width / 2, y: box.y + box.height / 2, id: 3 }] : [],
    })
  // A cancelled drag must not eat the next tap, and the release of a
  // successful one must not count as a click on its preview.
  await dispatch('touchStart', left)
  await dispatch('touchMove', right)
  await dispatch('touchMove', left)
  await dispatch('touchEnd')
  assert.equal(await a.locator('dialog[open]').count(), 0)
  await a.tap('#pack button:first-child')
  await modal(a, 'item')
  await a.tap('#close')
  await a.evaluate(() => {
    window.panelClicks = 0
    document.querySelector('dialog').addEventListener('click', () => window.panelClicks++, true)
  })
  await dispatch('touchStart', left)
  await dispatch('touchMove', right)
  await dispatch('touchEnd')
  await modal(a, 'useHere')
  assert.equal(await a.evaluate(() => window.panelClicks), 0)
  assert.deepEqual(last(a, 'pack').bag, [0, 2, 5, 58, 61])
  await op(a, 'join')
  await a.waitForSelector('#pack button:nth-child(1)[data-tier="2"]')
  assert.equal(last(a, 'pack').bag.length, 4)
  await received('combine', a, b, c)
  for (const p of [a, b, c]) {
    const combine = p.events.filter((e) => e.t === 'fx' && e.what === 'combine')
    assert.equal(combine.length, 1)
    assert.deepEqual(combine[0].pair, [0, 2])
    assert.equal(combine[0].out, 13)
  }
  console.log('Drag and assemble by touch passed, observed once by each guest')
  await a.tap('#look')
  await a.click('[data-op=player]:has-text("The Red Queen")')
  await a.click('[data-arg^="wave at"]')
  await waitText(b, '#transcript', /Juniper · wave/)
  await received('wave', a, b, c)
  assert.equal(last(c, 'fx').target, last(b, 'hello').id)
  await enter(a, 'throw #1 to ' + last(b, 'hello').id)
  await waitText(b, '#transcript', /tossed you moolkoo/)
  await received('throw', a, b, c)
  for (const p of [a, b, c]) {
    const flight = last(p, 'fx')
    assert.equal(flight.what, 'throw')
    assert.equal(flight.target, last(b, 'hello').id)
    assert.equal(flight.k, 13)
  }
  assert.deepEqual(errors, [])
  console.log('Aimed wave and object flight reached the designated guest')
} finally {
  await browser.close()
  proc.kill()
}
