// Observe the production frame after the world render, never expose test
// hooks to the game or touch a real island.
import assert from 'node:assert/strict'
import { session } from './encounters.js'
import { rooms } from '../catalog.js'
import { lead } from '../public/paths.js'
const probe = `
   window.trail??=[]
   const suit=players.get(id)?.root
   if(suit) window.trail.push({
     id:suit.id,room:roomId,token:state.token,dt,first,yaw,
     feet:suit.position.toArray(),eye:eye.position.toArray(),
     ground:ground(suit.position.x,suit.position.z),
     along:pilotAt.along??null,
     arm:Math.hypot(eye.position.x-pilotAt.x,eye.position.z-pilotAt.z),
     label:document.querySelector('#number').textContent
   })
`
async function observe(p) {
  await p.route('**/view.js', async (route) => {
    const response = await route.fetch(),
      original = await response.text()
    const body = original.replace(/ride\.draw\(t,\s*world\)/, (s) => s + probe)
    assert.notEqual(body, original)
    await route.fulfill({ response, body })
  })
  await p.reload()
  await p.waitForFunction(() => window.trail?.length > 10)
  await p.waitForSelector('#cover', { state: 'hidden' })
}
function check(samples, first) {
  assert(samples.length > 32)
  let stride = 0,
    pull = 0,
    swing = 0,
    maxTurn = 0
  for (const [i, m] of samples.entries()) {
    assert.equal(m.first, first)
    assert.equal(m.id, samples[0].id, 'suit replaced')
    assert.equal(m.label, '—', 'location exposed')
    assert(Math.abs(m.feet[1] - m.ground) < 0.0001, 'feet above forest floor')
    if (!i) continue
    const prev = samples[i - 1]
    const d = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2])
    const step = d(m.feet, prev.feet)
    stride = Math.max(stride, step)
    pull = Math.max(pull, Math.abs(m.arm - prev.arm))
    swing = Math.max(swing, d(m.eye, prev.eye))
    const delta = m.yaw - prev.yaw
    maxTurn = Math.max(maxTurn, Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))))
  }
  console.log(first ? 'Eye level' : 'Chase view', { frames: samples.length, stride, pull, swing, maxTurn })
  assert(stride < 1.3, 'jump between clearings')
  assert(pull < 0.5, 'abrupt camera retraction')
  assert(swing < 2.45, 'camera cut')
  assert(maxTurn < 0.25, 'instant turn')
  assert(samples.some((m) => m.along > lead + 15))
}
await session(
  (game, add) => [add('Hiker', 81, [], 0, 0), add('Rover', 141, [], 0, 0, 1)],
  async ({ open }) => {
    const p = await open(0, 1040, 662)
    await observe(p)
    const token = await p.evaluate(() => window.trail.at(-1).token)
    await p.snap('Understory')
    await p.mouse.move(505, 370)
    await p.mouse.down({ button: 'right' })
    await p.mouse.down({ button: 'left' })
    await p.waitForFunction(() => window.trail.at(-1).along > 10)
    await p.snap('TrailBend')
    await p.waitForFunction(() => window.trail.at(-1).along > 33)
    await p.snap('TrailMid')
    await p.waitForFunction((t) => window.trail.at(-1).token > t, token, { timeout: 28000 })
    await p.mouse.up({ button: 'left' })
    await p.mouse.up({ button: 'right' })
    await p.waitForTimeout(220)
    const frames = await p.evaluate(() => window.trail)
    assert(frames.every((m) => m.room === 81))
    assert.equal(frames.at(-1).token, token + 1)
    check(frames, false)
    assert(rooms[81].roads.N.id === 81)
    await p.snap('Return')
    await p.close()
    const q = await open(1, 390, 844, true)
    await observe(q)
    await q.tap('#view')
    for (const [d, to] of [
      ['E', 147],
      ['W', 141],
    ]) {
      await q.tap('#rose .' + d)
      await q.waitForFunction(() => window.trail.at(-1).along > 8)
      await q.evaluate(() => {
        window.trail = []
      })
      await q.waitForFunction(() => window.trail.at(-1)?.along > 36)
      await q.snap('Grove' + d)
      await q.waitForFunction((to) => window.trail.at(-1)?.room === to, to, { timeout: 36000 })
      await q.locator('#interact', { hasText: 'Stop walking' }).waitFor({ state: 'hidden' })
      check(await q.evaluate(() => window.trail), true)
    }
    console.log('Continuous self-return, both mouse buttons, touch wrap both ways and private names passed.')
  },
)
