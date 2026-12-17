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
      yaw:S.yaw,pitch:S.pitch,room:S.room?.id,x:S.pos?.x,z:S.pos?.z,forward:look.forward,auto:Boolean(walking),first:S.first
    })`,
    })
  })
  const read = () => page.evaluate(() => window.controls())
  const load = async () => {
    await page.goto(url)
    await page.waitForSelector('#cover', { state: 'hidden' })
    await page.waitForFunction(() => window.controls?.().room === 1)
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
  await page.keyboard.press('e')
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
  assert.deepEqual(errors, [])
  console.log(
    'First/third person look, separate axes, persistence, blur and Escape passed on ' +
      browser.browserType().name(),
  )
} finally {
  await browser?.close()
  server.kill()
}
