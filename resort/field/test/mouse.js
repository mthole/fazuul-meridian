// Read the camera and the predicted position only in this test browser.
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
const errors = []
let browser
try {
  const [out] = await once(server.stdout, 'data')
  const url = out.toString().match(/http:\/\/[^\s]+/)[0]
  browser = await launchBrowser()
  const page = await browser.newPage({ viewport: { width: 1180, height: 760 } })
  page.setDefaultTimeout(11000)
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 120))
  })
  await page.route('**/main.js', async (route) => {
    const response = await route.fetch()
    await route.fulfill({
      response,
      body:
        (await response.text()) +
        `
    window.gateHit = () => pick(591,328,S.room,true)?.kind
    window.controls = () => ({
      id:S.id,angle:S.pos?.angle,yaw:S.yaw,orbit:S.orbit,looking:look.looking,
      pitch:S.pitch,room:S.room?.id,x:S.pos?.x,z:S.pos?.z,forward:look.forward,auto:Boolean(walking),first:S.first
    })`,
    })
  })
  const read = () => page.evaluate(() => window.controls())
  const load = async () => {
    await page.goto(url)
    await page.waitForSelector('#cover', { state: 'hidden' })
    await page.waitForFunction(() => window.controls?.().room === 1)
    await page.waitForSelector('#beam:visible, #pass:visible')
    if (await page.isVisible('#beam')) await page.click('#skipWelcome')
    await page.waitForSelector('#online.connected')
  }
  const { mouse } = page
  const down = (button) => mouse.down({ button }),
    up = (button) => mouse.up({ button })
  const stop = async () => {
    await page.waitForTimeout(125)
    const a = await read()
    await page.waitForTimeout(280)
    const b = await read()
    assert(!b.auto && !b.forward, 'An unwanted walk started on release')
    assert(Math.hypot(b.x - a.x, b.z - a.z) < 0.025, 'Movement stuck after release')
    assert(!(await page.locator('dialog').isVisible()))
  }
  const moving = async () => {
    const a = await read()
    assert(a.forward, 'Both buttons should walk immediately, even before moving the mouse')
    await page.waitForFunction(
      (a) => Math.hypot(window.controls().x - a.x, window.controls().z - a.z) > 0.22,
      a,
    )
  }
  const turn = async (button, xsign, ysign) => {
    await mouse.move(560, 306)
    const before = await read()
    await down(button)
    await mouse.move(634, 352, { steps: 5 })
    await up(button)
    const after = await read()
    assert((after.yaw - before.yaw) * xsign > 0.23, 'Unexpected horizontal direction')
    assert((after.pitch - before.pitch) * ysign > 0.1, 'Unexpected vertical direction')
    if (button === 'left') assert.equal(after.angle, before.angle, 'left drag turned a stationary guest')
    else assert(Math.cos(after.yaw - after.angle) > 0.9999, 'right drag did not face the view')
    await stop()
  }
  await load()
  await mouse.move(591, 328)
  await page.waitForFunction(() => window.gateHit() === 'gate')
  assert.equal(await page.evaluate(() => document.querySelector('#scene').style.cursor), 'grab')
  await mouse.click(591, 328)
  await stop()
  await mouse.click(591, 328, { button: 'right' })
  await stop()
  await page.keyboard.press('f')
  await page.waitForFunction(() => window.controls().auto)
  await page.click('#interact')
  await stop()
  await mouse.move(591, 328)
  for (const [a, b] of [
    ['left', 'right'],
    ['right', 'left'],
  ]) {
    await down(a)
    assert(!(await read()).forward)
    await down(b)
    await moving()
    await up(a)
    await stop()
    await down(a)
    await moving()
    await mouse.move(637, 349, { steps: 5 })
    assert((await read()).forward)
    await mouse.move(591, 328, { steps: 3 })
    await up(b)
    await stop()
    await up(a)
    await stop()
  }
  console.log('Left/right and right/left start immediately. Releasing either stops without a click.')
  await down('right')
  await down('left')
  await moving()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await up('left')
  await up('right')
  await stop()
  await down('left')
  await down('right')
  await moving()
  await page.keyboard.press('Escape')
  await up('right')
  await up('left')
  await stop()
  await turn('right', 1, 1)
  await page.keyboard.press('h')
  assert(!(await page.isChecked('#clickWalk')))
  await page.check('#clickWalk')
  await page.check('#invertX')
  assert(!(await page.isChecked('#invertY')))
  await page.screenshot({ path: join(tmpdir(), 'resort-fieldInvert.jpg'), quality: 93 })
  await page.click('#close')
  await turn('left', -1, 1)
  await page.click('#help')
  await page.check('#invertY')
  await page.click('#close')
  await load()
  await page.keyboard.press('v')
  assert((await read()).first)
  await turn('right', -1, -1)
  await page.click('#help')
  assert(await page.isChecked('#invertX'))
  assert(await page.isChecked('#invertY'))
  assert(await page.isChecked('#clickWalk'))
  await page.uncheck('#invertX')
  await page.click('#close')
  await turn('right', 1, -1)
  await page.evaluate(() => {
    window.localStorage.removeItem('meridian')
    window.sessionStorage.removeItem('meridian')
  })
  await load()
  await page.waitForFunction(() => window.gateHit() === 'gate')
  await mouse.move(591, 328)
  await mouse.click(591, 328)
  await page.waitForFunction(() => window.controls().auto)
  await page.keyboard.press('Escape')
  await stop()
  await page.click('#help')
  await page.uncheck('#clickWalk')
  await page.click('#close')
  await mouse.click(591, 328)
  await stop()
  console.log('Click-to-walk off by default, opt-in remembered, Escape and live toggle passed.')

  // Watch the authoritative guest from an independent browser, including
  // the point where it leaves our room and becomes a visible passer-by.
  const observer = await browser.newPage({ viewport: { width: 820, height: 600 } })
  const start = await read(),
    seen = []
  observer.on('websocket', (ws) =>
    ws.on('framereceived', ({ payload }) => {
      const m = JSON.parse(payload)
      if (m.t !== 'frame') return
      const guest = [...m.visitors, ...m.passers].find((p) => p.id === start.id)
      if (guest) seen.push(guest)
    }),
  )
  await observer.goto(url)
  await observer.waitForSelector('#cover', { state: 'hidden' })
  assert(seen.length)
  await page.screenshot({ path: join(tmpdir(), 'resort-fieldMouseStart.jpg'), quality: 90 })
  await mouse.move(445, 335)
  await page.keyboard.down('w')
  await page.waitForFunction((x) => window.controls().x < x - 0.5, start.x)
  await down('left')
  await mouse.move(845, 335, { steps: 8 })
  await page.waitForFunction(() => window.controls().room === 286)
  const side = await read()
  assert(
    Math.abs(side.yaw - start.yaw - 1.6) < 0.03 && side.looking,
    'left drag did not look across the trail',
  )
  assert(
    Math.abs(side.angle - start.angle) < 0.001 && Math.abs(side.z - start.z) < 0.02,
    'walking line changed',
  )
  await page.screenshot({ path: join(tmpdir(), 'resort-fieldMouseSide.jpg'), quality: 90 })
  await up('left')
  await page.waitForFunction(() => window.controls().orbit === 0)
  await page.keyboard.up('w')
  await stop()
  const straight = await read()
  assert(straight.x < side.x - 1 && Math.abs(straight.z - start.z) < 0.02)
  assert(Math.abs(straight.yaw - start.yaw) < 0.001)
  assert(
    seen.some((p) => p.room === 286),
    'observer missed the crossing',
  )
  assert(
    seen.every((p) => Math.abs(p.angle - start.angle) < 0.001),
    'a private camera turn was broadcast',
  )
  console.log('Walked west across a room boundary looking sideways. Both guests saw the same straight line.')

  await page.keyboard.press('v')
  await mouse.move(415, 334)
  await down('left')
  await mouse.move(695, 334, { steps: 5 })
  await up('left')
  await stop()
  const parked = await read()
  assert(parked.first && Math.abs(parked.orbit - 1.12) < 0.03)
  assert(Math.abs(parked.angle - start.angle) < 0.001)
  assert(
    seen.every((p) => Math.abs(p.angle - start.angle) < 0.001),
    'first-person glance was broadcast',
  )
  await down('right')
  await mouse.move(768, 334)
  await up('right')
  await stop()
  const faced = await read()
  assert(Math.abs(faced.yaw - parked.yaw - 0.292) < 0.03, 'lost the parked view')
  assert(Math.abs(faced.angle - faced.yaw) < 0.001 && faced.orbit === 0)
  assert(Math.abs(seen.at(-1).angle - faced.angle) < 0.001, 'observer missed stationary right drag')
  await page.keyboard.down('a')
  await page.waitForFunction((a) => {
    const b = window.controls()
    return Math.hypot(b.x - a.x, b.z - a.z) > 0.6
  }, faced)
  await page.keyboard.up('a')
  await stop()
  const remote = seen.at(-1)
  assert(Math.cos(remote.angle - faced.angle) > 0.9999, 'the other player saw a turn during a strafe')
  assert(Math.hypot(remote.x - faced.x, remote.z - faced.z) > 0.25, 'the other player missed the step')
  await observer.close()
  console.log(
    'A first-person glance stayed private. A stationary right drag turned the guest for both players.',
  )

  await mouse.move(500, 340)
  await down('left')
  await mouse.move(663, 340, { steps: 4 })
  const glance = await read()
  await down('right')
  const linked = await read()
  assert(linked.forward && Math.abs(linked.angle - glance.yaw) < 0.001 && linked.orbit === 0)
  await moving()
  await up('right')
  await mouse.move(581, 340, { steps: 3 })
  await up('left')
  await stop()
  const parkedAgain = await read()
  assert(!parkedAgain.forward && Math.abs(parkedAgain.angle - linked.angle) < 0.001)
  assert(Math.abs(parkedAgain.orbit + 0.328) < 0.03)
  await page.click('#rose .E')
  await page.waitForFunction(() => window.controls().auto)
  await mouse.move(400, 312)
  await down('left')
  await mouse.move(530, 312, { steps: 3 })
  const auto = await read()
  await page.waitForTimeout(220)
  assert(auto.auto && (await read()).auto, 'left drag cancelled a compass walk')
  await up('left')
  await down('right')
  await mouse.move(600, 312, { steps: 3 })
  await up('right')
  await stop()
  assert(Math.cos((await read()).angle - (await read()).yaw) > 0.9999)
  console.log('Look, walk with both, look again, keep a compass walk and deliberately take over passed.')

  // Start a clean run on the open tarmac. Holding W should adopt the
  // new bearing immediately, and keep it when the right button comes up.
  await page.evaluate(() => {
    localStorage.removeItem('meridian')
    sessionStorage.removeItem('meridian')
  })
  await load()
  await mouse.move(445, 335)
  const before = await read()
  await page.keyboard.down('w')
  await page.waitForFunction((x) => window.controls().x < x - 0.3, before.x)
  await down('right')
  await mouse.move(565, 335, { steps: 4 })
  const drive = await read()
  assert(Math.abs(drive.yaw - before.yaw - 0.48) < 0.03)
  assert(Math.cos(drive.angle - drive.yaw) > 0.9999)
  await up('right')
  await page.waitForFunction((a) => {
    const b = window.controls()
    return Math.hypot(b.x - a.x, b.z - a.z) > 1.25
  }, drive)
  await page.keyboard.up('w')
  await stop()
  const end = await read()
  const course = Math.atan2(end.x - drive.x, drive.z - end.z)
  assert(
    Math.cos(course - drive.yaw) > 0.9999 && Math.cos(end.angle - drive.yaw) > 0.9999,
    'right drag did not steer W',
  )
  console.log('Right-drag changed the walking line and kept it after release.')
  await page.evaluate(() => {
    localStorage.removeItem('meridian')
    sessionStorage.removeItem('meridian')
  })
  await load()
  await page.keyboard.press('Space')
  await page.waitForFunction(() => window.controls().auto)
  await page.click('#interact')
  await stop()
  await page.waitForFunction(() => window.gateHit() === 'gate')
  const ar = await page.locator('#interact').getAttribute('aria-keyshortcuts')
  assert.equal(ar, 'F Space')
  for (const [key, sign] of [
    ['q', -1],
    ['e', 1],
    ['r', 1],
    ['q', -1],
    ['E', 1],
  ]) {
    const a = await read()
    await page.keyboard.down(key)
    await page.waitForFunction(
      ([a, sign]) => Math.sin(window.controls().angle - a) * sign > 0.135,
      [a.angle, sign],
    )
    await page.keyboard.up(key)
    await page.waitForTimeout(120)
    const b = await read()
    assert(Math.hypot(b.x - a.x, b.z - a.z) < 0.01 && !b.auto && !b.forward, 'turned into a walk')
    assert(Math.cos(b.yaw - b.angle) > 0.999, 'stationary turn desynced')
    assert(!(await page.locator('dialog').isVisible()))
  }
  await page.keyboard.press('Enter')
  await page.locator('#command').waitFor({ state: 'visible' })
  const beforeText = await read()
  await page.keyboard.type('qefr ')
  assert.equal(await page.inputValue('#command'), 'qefr ')
  assert.equal((await read()).angle, beforeText.angle)
  await page.keyboard.press('Escape')
  await stop()
  console.log(
    'Q, E, R, uppercase E turn direction, stationary facing, F and Space prompt, no action during typing passed.',
  )
  // Start with a fresh camera, then cross the seam between an idle
  // glance, a new walk, a strafe and a mouse takeover of a held turn.
  await page.evaluate(() => {
    localStorage.removeItem('meridian')
    sessionStorage.removeItem('meridian')
  })
  await load()
  const walkFrom = async (a) => {
    await page.waitForFunction((a) => {
      const b = window.controls()
      return Math.hypot(b.x - a.x, b.z - a.z) > 0.65
    }, a)
    const b = await read()
    return Math.atan2(b.x - a.x, a.z - b.z)
  }
  await mouse.move(430, 336)
  await down('left')
  await mouse.move(946, 336, { steps: 5 })
  await up('left')
  const view = await read()
  assert(view.orbit > Math.PI / 2)
  await page.keyboard.down('w')
  assert(Math.cos((await walkFrom(view)) - view.yaw) > 0.999, 'walk ignored the parked camera')
  await page.keyboard.up('w')
  await stop()
  const front = await read()
  await page.keyboard.down('d')
  assert(Math.sin((await walkFrom(front)) - front.yaw) > 0.999, 'D did not sidestep')
  assert(Math.cos((await read()).angle - front.yaw) > 0.999, 'D turned the suit')
  await down('right')
  await mouse.move(968, 351)
  const held = await read()
  await up('right')
  assert(Math.sin((await walkFrom(held)) - held.yaw) > 0.999, 'strafe changed direction on release')
  await page.keyboard.up('d')
  await stop()
  const back = await read()
  assert(Math.cos(back.angle - held.yaw) > 0.999, 'release turned the suit')
  await page.keyboard.down('s')
  assert(Math.cos((await walkFrom(back)) - back.yaw) < -0.999, 'S did not step back')
  await page.keyboard.up('s')
  await stop()
  assert(Math.cos((await read()).angle - back.yaw) > 0.999, 'S turned the suit')
  await page.keyboard.down('q')
  await page.waitForFunction((a) => Math.sin(window.controls().angle - a) < -0.1, back.angle)
  await down('right')
  await mouse.move(1016, 351)
  const taken = await read()
  await up('right')
  await page.keyboard.down('q') // OS repeat, no intervening keyup
  await page.waitForTimeout(220)
  await page.keyboard.up('q')
  assert(Math.cos((await read()).yaw - taken.yaw) > 0.99999, 'old turn resumed after right drag')
  await page.click('#rose .W')
  await page.waitForFunction(() => window.controls().auto)
  await page.keyboard.down('e')
  await page.waitForFunction(() => !window.controls().auto)
  await page.keyboard.up('e')
  await stop()
  console.log('Parked view, strafe, backstep, held turn takeover and compass cancellation passed.')
  assert.deepEqual(errors, [])
  console.log(
    'First/third person look, separate axes, persistence, blur and Escape passed on ' +
      browser.browserType().name(),
  )
} finally {
  await browser?.close()
  server.kill()
}
