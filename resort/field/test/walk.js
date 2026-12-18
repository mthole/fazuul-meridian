// Record the actual post-render positions in two isolated browser contexts.
// Instrument only the test response, keeping the live page free of debug state.
import { chromium } from 'playwright'
import { rooms } from '../catalog.js'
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
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const setup = async (touch) => {
    const p = await browser.newPage(
      touch
        ? { hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }
        : { viewport: { width: 1180, height: 760 } },
    )
    p.setDefaultTimeout(18000)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 170))
    })
    await p.route('**/view.js', async (route) => {
      const response = await route.fetch()
      const source = await response.text()
      const body = source.replace(
        /ride\.draw\(t,\s*world\)/,
        `
   ride.draw(t,world)
   window.walkFrames??=[]
   const one=players.get(id)
   if(one)window.walkFrames.push({
    room:roomId, time:t,
    guest:one.root.position.toArray(),eye:eye.position.toArray(),
    yaw, first, instance:sceneArt.root.id,
    neighbors:[...blocks.values()].filter(v=>v.root.visible).map(v=>[v.room.id,v.root.id]),
    guests:[...players.values()].filter(v=>v!==one).map(v=>[v.root.id,...v.root.position.toArray()])
   })
   if(window.walkFrames.length>1800)window.walkFrames.shift()
   `,
      )
      assert.notEqual(body, source)
      await route.fulfill({ response, body })
    })
    await p.goto(url)
    await p.waitForSelector('#beam')
    await p.keyboard.press('Escape')
    await p.waitForSelector('#online.connected')
    await p.waitForFunction(() => window.walkFrames?.length > 12)
    return p
  }
  const a = await setup(false),
    b = await setup(true)
  const send = async (p, t) => {
    await p.keyboard.press('Enter')
    await p.fill('#command', t)
    await p.press('#command', 'Enter')
  }
  const at = (p, id) => p.locator('#title', { hasText: rooms[id].title }).waitFor()
  const photo = async (p, tag) =>
    p.screenshot({ path: join(tmpdir(), 'resort-field' + tag + '.jpg'), quality: 91 })
  await send(b, 'w')
  await at(b, 286)
  await send(b, 'w')
  await at(b, 296)
  await send(b, 'e')
  await at(b, 286)
  await a.waitForFunction(
    () =>
      window.walkFrames.at(-1).neighbors.some((v) => v[0] === 286) &&
      window.walkFrames.at(-1).guests.length === 1,
  )
  await a.keyboard.down('Shift')
  await a.keyboard.down('w')
  await a.waitForFunction(() => window.walkFrames.at(-1).guest[0] < 21)
  await photo(b, 'Waiting')
  await at(a, 286)
  await photo(a, 'Arrival')
  await at(a, 296)
  await a.keyboard.up('w')
  await a.keyboard.up('Shift')
  await a.waitForTimeout(430)
  const sample = async (p) => p.evaluate(() => window.walkFrames)
  const run = await sample(a)
  const joins = run.map((s, i) => (!i || run[i - 1].room === s.room ? null : i)).filter(Boolean)
  assert.equal(joins.length, 2)
  for (const i of joins) {
    const here = run[i],
      prev = run[i - 1]
    assert.equal(here.yaw, prev.yaw)
    assert.equal(here.first, false)
    assert.ok(
      prev.neighbors.some(([id, key]) => id === here.room && key === here.instance),
      'next block remained resident',
    )
    const gap = prev.guest[0] - here.guest[0]
    const eyeGap = prev.eye[0] - here.eye[0]
    assert.ok(gap >= 0 && gap < 1.3, 'no step skipped at a boundary')
    assert.ok(Math.abs(eyeGap - gap) < 0.02, 'camera retains distance')
    assert.ok(Math.abs(prev.eye[1] - here.eye[1]) < 0.02, 'camera retains height')
    console.log(prev.room, 'to', here.room, '· stride', gap.toFixed(3), '· camera', eyeGap.toFixed(3))
  }
  const watched = (await sample(b)).filter((v) => v.room === 286 && v.guests.length === 1)
  const back = watched.findLast((v) => v.guests[0][1] < -13)
  assert.ok(back)
  const walk = watched.filter((v) => v.guests[0][0] === back.guests[0][0])
  assert.ok(
    walk.some((v) => v.guests[0][1] > 16),
    'one model remains visible across both boundaries',
  )
  for (const [i, v] of walk.entries())
    if (i) assert.ok(Math.abs(walk[i - 1].guests[0][1] - v.guests[0][1]) < 3.3)
  console.log('A second player tracked the same suit across three blocks.')
  await b.tap('#view')
  await b.tap('#rose .S')
  await at(b, 291)
  await b.locator('#interact', { hasText: 'Stop walking' }).waitFor({ state: 'hidden' })
  assert.equal((await sample(b)).at(-1).first, true)
  await b.tap('#rose .S')
  await at(b, 290)
  await b.tap('#rose .S')
  await at(b, 289)
  await b.tap('#rose .W')
  await b.waitForFunction(() => window.walkFrames.at(-1).guest[0] < -16)
  await b.tap('#interact')
  await b.waitForTimeout(300)
  const parked = (await sample(b)).at(-1)
  assert.equal(parked.room, 289)
  await photo(b, 'LongWalk')
  await b.reload()
  await b.waitForFunction(() => window.walkFrames?.length > 10)
  const resumed = (await sample(b)).at(-1)
  assert.equal(resumed.room, parked.room)
  assert.ok(Math.abs(parked.guest[0] - resumed.guest[0]) < 0.55)
  await b.tap('#rose .W')
  await at(b, 285)
  await b.locator('#interact', { hasText: 'Stop walking' }).waitFor({ state: 'hidden' })
  await b.tap('#streetmap')
  await b.tap('[data-op=chart]')
  assert.ok(await b.locator('#streetmap').isHidden())
  await b.tap('[data-op=chart]')
  await b.tap('[data-op=scale]')
  await photo(b, 'SurveyWalk')
  await b.tap('#visited [data-arg="286"]')
  await b.tap('[data-op=walk]')
  for (const n of [289, 290, 291, 286]) await at(b, n)
  await b.locator('#interact', { hasText: 'Stop walking' }).waitFor({ state: 'hidden' })
  await b.locator('#notice', { hasText: /Arrived/ }).waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'Touch walk, first person, mid-street stop, reload, long crossing and automatic atlas walk passed.',
  )
} finally {
  await browser?.close()
  server.kill()
}
