import { launchBrowser } from './browser-engine.js'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, PORT: '0', DB: ':memory:' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const browsers = [],
  errors = []
let browser
const shot = async (p, name) => {
  await p.waitForTimeout(450)
  await p.screenshot({ path: join(tmpdir(), 'resort-field' + name + '.jpg'), quality: 92, timeout: 15000 })
}
try {
  const [stdout] = await once(server.stdout, 'data')
  const url = stdout.toString().match(/http:\/\/[^\s]+/)[0]
  browser = await launchBrowser()
  async function guest(mobile = false) {
    const p = await browser.newPage(
      mobile
        ? { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }
        : { viewport: { width: 1366, height: 840 } },
    )
    browsers.push(p)
    await p.addInitScript(() => {
      window.loops = []
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...params) {
        if (this.loop) window.loops.push(this.buffer.duration)
        return start.apply(this, params)
      }
    })
    p.setDefaultTimeout(18000)
    p.on('pageerror', (e) => {
      console.log('Browser error', e.message)
      errors.push(e.message)
    })
    p.on('console', (e) => {
      if (e.type() === 'error') errors.push(e.text().slice(0, 180))
    })
    const state = {}
    p.on('websocket', (ws) =>
      ws.on('framereceived', ({ payload }) => {
        const m = JSON.parse(payload)
        if (m.t === 'hello') state.id = m.id
        if (['position', 'pack', 'frame', 'room', 'line'].includes(m.t)) state[m.t] = m
      }),
    )
    const act = (sel) => (mobile ? p.tap(sel) : p.click(sel))
    const at = async (id) => {
      assert.ok(await waitForState(id), 'Player reached the expected place')
      await p.locator('#title', { hasText: state.room.title }).waitFor()
      assert.equal(await p.textContent('#district'), state.room.region)
    }
    async function waitForState(id) {
      for (let i = 0; i < 360; i++) {
        if (state.room?.id === id) return true
        await p.waitForTimeout(50)
      }
      return false
    }
    const send = async (text) => {
      await p.keyboard.press('Enter')
      await p.fill('#command', text)
      await p.press('#command', 'Enter')
    }
    // Sample the actual location of a moving part, independent of its label.
    // The extra exports exist only on this test page.
    if (mobile)
      await p.route('**/view.js', async (route) => {
        const response = await route.fetch()
        await route.fulfill({ response, body: (await response.text()) + '\nexport { eye, sceneArt }' })
      })
    await p.goto(url)
    await p.waitForSelector('#cover', { state: 'hidden' })
    await p.waitForSelector('#beam')
    assert.equal(await p.evaluate(() => window.loops.length), 0)
    await act('#skipWelcome')
    await p.waitForSelector('#pass')
    return { p, act, send, state, at }
  }
  const a = await guest()
  await a.at(1)
  await shot(a.p, 'Plaza')
  assert.equal(await a.p.getAttribute('#audio', 'aria-pressed'), 'true')
  // Skip was the first gesture and must have unlocked music once.
  await a.p.waitForFunction(() => window.loops.length > 0)
  assert.ok((await a.p.evaluate(() => window.loops[0])) > 30)
  await a.p.keyboard.press('v')
  await a.p.getByText('First person · V to change').waitFor()
  await a.p.keyboard.press('v')
  await a.p.keyboard.down('w')
  try {
    await a.at(286)
  } finally {
    await a.p.keyboard.up('w')
  }
  await a.send('east')
  await a.at(1)
  const b = await guest(true)
  await a.p.getByText('2 online').waitFor()
  await shot(b.p, 'PhoneArrival')
  await b.p.setViewportSize({ width: 320, height: 568 })
  await b.act('#help')
  await b.p.waitForFunction(() => window.loops.length === 1)
  assert.equal(await b.p.inputValue('#track'), 'auto')
  assert.equal(await b.p.locator('#track option').count(), 8)
  await b.p.selectOption('#track', 'understory')
  await b.p.waitForFunction(() => window.loops.length === 2)
  assert(!(await b.p.innerText('#panel')).includes('Sound is off'))
  assert((await b.p.innerText('#panel')).includes('Push the stick'))
  assert(!(await b.p.innerText('#panel')).includes('WASD'))
  await b.act('#close')
  await b.act('#view')
  assert.equal(await b.p.innerText('#notice'), 'First person')
  await b.act('#view')
  await b.act('#audio')
  assert.equal(await b.p.getAttribute('#audio', 'aria-pressed'), 'false')
  await b.act('#help')
  await b.p.getByText(/Sound is off/).waitFor()
  assert.equal(await b.p.inputValue('#track'), 'understory')
  await b.p.selectOption('#track', 'auto')
  await b.act('#close')
  await b.act('#audio')
  assert.equal(await b.p.getAttribute('#audio', 'aria-pressed'), 'true')
  await b.act('#help')
  const levels = {}
  for (const [id, initial, fraction] of [
    ['volume', 0.45, 0.2],
    ['effects', 0.69, 0.87],
  ]) {
    const selector = '#' + id
    assert.equal(Number(await b.p.inputValue(selector)), initial)
    const box = await b.p.locator(selector).boundingBox()
    await b.p.touchscreen.tap(box.x + box.width * fraction, box.y + box.height / 2)
    const value = Number(await b.p.inputValue(selector))
    assert(Math.abs(initial - value) > 0.07)
    assert.equal(await b.p.innerText(selector + ' + span'), Math.round(value * 100) + '%')
    levels[selector] = value
  }
  await b.act('#close')
  await b.p.setViewportSize({ width: 390, height: 844 })
  await b.act('#help')
  for (const [selector, value] of Object.entries(levels))
    assert.equal(Number(await b.p.inputValue(selector)), value)
  await b.act('#close')
  await b.act('#gesture')
  await b.act('[data-arg=wave]')
  await a.p
    .locator('#transcript')
    .getByText(/· wave/)
    .waitFor()
  console.log(
    'Touch mixer, auto-start and mute, gestures and small-screen toolbar passed on ' +
      browser.browserType().name(),
  )
  await b.act('#online')
  await b.p.fill('[name=alias]', 'Kestrel')
  await b.act('form[data-form=profile] button.primary')
  await a.p.locator('#tags').getByText('Kestrel').waitFor({ state: 'attached' })
  await b.send('say Is that your ship?')
  await a.p
    .locator('#transcript,#tags')
    .getByText(/Is that your ship/)
    .waitFor()
  if (browser.browserType().name() === 'webkit') {
    // CDP is specific to Chrome. Exercise the touch compass on WebKit.
    await b.act('#rose .W')
    await b.at(286)
  } else {
    const touch = await b.p.context().newCDPSession(b.p)
    const box = await b.p.locator('#stick').boundingBox()
    const stick = (type, dy = 0) =>
      touch.send('Input.dispatchTouchEvent', {
        type,
        touchPoints:
          type === 'touchEnd'
            ? []
            : [{ x: box.x + box.width * 0.5, y: box.y + box.height * 0.5 + dy, id: 10 }],
      })
    await stick('touchStart')
    await stick('touchMove', -27)
    try {
      await b.at(286)
    } finally {
      await stick('touchEnd')
    }
  }
  await a.act('#interact')
  await a.at(286)
  console.log(
    'Both guests arrived by keyboard and touchscreen. Audio, profile, speech and both camera modes passed.',
  )
  for (const [dir, id] of [
    ['S', 291],
    ['S', 290],
  ]) {
    await Promise.all([a.send(dir), b.act('#rose .' + dir)])
    await a.at(id)
    await b.at(id)
  }
  const loose = b.p.locator('#tags button', { hasText: 'gwingus' }).first()
  await loose.waitFor()
  const part = await b.p.evaluate(async () => {
    const { eye, sceneArt } = await import('/view.js')
    window.panelClicks = 0
    document.querySelector('dialog').addEventListener('click', () => window.panelClicks++, true)
    const { q } = sceneArt.parts.floats.find((o) => o.kind === 'take' && o.k === 0)
    const point = q.getWorldPosition(q.position.clone()).project(eye)
    const x = ((point.x + 1) * innerWidth) / 2,
      y = ((1 - point.y) * innerHeight) / 2
    return { x, y, hit: document.elementFromPoint(x, y)?.id }
  })
  assert.equal(part.hit, 'scene', 'The floating part should be tappable on the canvas')
  await b.p.touchscreen.tap(part.x, part.y)
  await b.p.waitForSelector('#viewer canvas')
  await b.p.locator('#panelTitle', { hasText: 'gwingus' }).waitFor()
  // Opening an object by touch must not activate the new panel or dismiss it.
  await shot(b.p, 'Handheld')
  assert.equal(await b.p.evaluate(() => window.panelClicks), 0)
  await b.p.touchscreen.tap(32, 114)
  await b.p.waitForSelector('dialog', { state: 'hidden' })
  await b.p.locator('#interact', { hasText: 'Stop walking' }).waitFor({ state: 'hidden' })
  await loose.tap()
  await b.p.waitForSelector('#viewer canvas')
  await b.act('[data-op=cmd][data-arg^=take]')
  await b.p.waitForSelector('#pack button.has')
  await a.p.waitForSelector('#tags .site')
  assert.deepEqual(b.state.pack.bag, [0])
  await a.send('take gwingus')
  await a.p
    .locator('#transcript')
    .getByText(/no such loose/)
    .waitFor()
  await b.act('#look')
  await b.act('[data-op=player]')
  await b.act('[data-op=present]')
  await a.p.waitForSelector('#pack .has')
  assert.deepEqual(a.state.pack.bag, [0])
  console.log('One object, one owner. Phone pickup and handoff reached desktop.')
  for (const [d, n, k] of [
    ['s', 289],
    ['w', 285, 'snuge'],
    ['s', 0],
    ['w', 8],
    ['w', 7, 'wigglesnort'],
  ]) {
    await a.send(d)
    await a.at(n)
    if (k) {
      await a.send('take ' + k)
      await a.p.waitForSelector('#pack button[title*="' + k + '"]')
    }
  }
  await shot(a.p, 'Jungle')
  await a.act('#pack button:nth-child(2)')
  await a.act('[data-op=combine]')
  await a.act('[data-op=join][data-arg="2"]')
  await a.p.waitForSelector('#pack button[title*="dampish"]')
  await a.act('#pack button:nth-child(2)')
  await shot(a.p, 'Device')
  await a.act('[data-op=experiment][data-arg=press]')
  await a.p.locator('#tags').getByText('mongoo').waitFor({ state: 'attached' })
  await a.send('take mongoo')
  await a.p.waitForSelector('#pack button[title*="mongoo"]')
  await a.act('#journal')
  await a.p
    .locator('#panel')
    .getByText(/snuge \+ wigglesnort/)
    .waitFor()
  await a.act('#close')
  await a.act('#map')
  await shot(a.p, 'Survey')
  await a.act('#visited [data-arg="1"]')
  assert.equal(await a.p.locator('[data-op=pin],[data-op=walk]').count(), 0)
  await a.p
    .locator('#panel')
    .getByText(/canopy blocks/)
    .waitFor()
  await a.p.reload()
  await a.p.waitForSelector('#cover', { state: 'hidden' })
  await a.at(7)
  assert.deepEqual(a.state.pack.bag, [0, 5, 2])
  assert.deepEqual(a.state.pack.learned, [5])
  console.log(
    'Reached the south wall, crafted a generator, collected its output, checked map and notebook, rejoined with save intact.',
  )
  await b.act('#history')
  await b.p.fill('.log + form input', 'look')
  await b.p.press('.log + form input', 'Enter')
  await b.p
    .locator('#panel h2')
    .getByText(/Hexagonal Slot Corridor/)
    .waitFor()
  await b.act('#close')
  await b.act('#rose .N')
  await b.at(291)
  // Collect the original admission piece from the dusty lift.
  for (const [dir, n] of [
    ['N', 286],
    ['W', 296],
    ['W', 294],
    ['S', 292],
    ['W', 293],
  ]) {
    await b.send(dir)
    await b.at(n)
  }
  await b.send('take mongoo')
  for (const [dir, n] of [
    ['N', 295],
    ['E', 294],
    ['E', 296],
    ['E', 286],
    ['S', 291],
  ]) {
    await b.send(dir)
    await b.at(n)
  }
  await b.act('#look')
  await b.act('[data-op=site]')
  await b.act('[data-arg=word]')
  await b.p.waitForSelector('[data-arg=":guess"]')
  await shot(b.p, 'Word')
  await b.act('#close')
  await b.send('return to port')
  await b.at(1)
  await b.p.waitForTimeout(300)
  await b.p.touchscreen.tap(190, 305)
  await b.at(286)
  assert.deepEqual(errors, [])
  console.log(
    'Touch terminal, word game, direct taps on a floating part and a gateway passed. No browser errors.',
  )
} catch (e) {
  for (const [i, p] of browsers.entries()) await shot(p, 'error' + i).catch(() => {})
  throw e
} finally {
  await browser?.close()
  server.kill()
}
