// Walk actual routes with the shipped client and server on a disposable save.
// The render probe exists only in the test browser.
import assert from 'node:assert/strict'
import { session } from './encounters.js'
import { physicalJungle } from '../catalog.js'

assert(physicalJungle)
const probe = `
  window.steps??=[]
  const suit=players.get(id)?.root
  if(suit)window.steps.push({
    room:roomId,first,yaw,straight:state.straight,physical:state.physicalJungle,
    suit:suit.id,turn:physical.turn??0,fold:!!crossing,
    x:guestAt.x,z:guestAt.z,dx:pos.x,dz:pos.z,arm,
    label:document.querySelector('#district').textContent,
    others:[...players.values()].filter(a=>a.root!==suit && a.root.visible).map(a=>a.p.name)
  })
`
async function observe(p) {
  await p.evaluate(() => (localStorage.meridianJungle = 'straight'))
  await p.route('**/view.js', async (route) => {
    const response = await route.fetch(),
      js = await response.text()
    const body = js.replace(/ride\.draw\(t,\s*world\)/, (line) => line + probe)
    assert.notEqual(body, js)
    await route.fulfill({ response, body })
  })
  await p.reload()
  await p.waitForSelector('#cover', { state: 'hidden' })
  await p.waitForFunction(() => window.steps?.length > 10)
  await p.act('#help')
  assert.equal(await p.locator('#straightCrossing,#manualCrossing').count(), 0)
  await p.act('#close')
  await p.waitForTimeout(250)
}

async function begin(p) {
  await p.evaluate(() => {
    window.steps = [window.steps.at(-1)]
  })
}
const arrive = (p, n) =>
  p.waitForFunction(
    (n) => {
      const s = window.steps.at(-1)
      return s.room === n && Math.hypot(s.dx, s.dz) < 0.85
    },
    n,
    { timeout: 26000 },
  )

async function check(p, route, first = false, straight = false) {
  const samples = await p.evaluate(() => window.steps)
  const start = samples[0]
  const visited = samples.filter((s, i) => !i || s.room !== samples[i - 1].room).map((s) => s.room)
  assert.deepEqual(visited, route)
  assert(samples.length > 12)
  for (const [i, s] of samples.entries()) {
    assert(s.physical && !s.straight && !s.fold)
    assert.equal(s.first, first)
    assert.equal(s.suit, start.suit)
    assert.equal(s.label, 'Uncharted', 'jungle location leaked')
    assert.equal(s.turn, 0)
    if (straight) {
      assert(Math.abs(s.x - start.x) < 0.05, 'sideways movement')
      assert(Math.abs(s.yaw - start.yaw) < 0.001, 'forced turn')
    }
    if (!i) continue
    const prev = samples[i - 1]
    if (s.room !== prev.room)
      assert(Math.hypot(s.x - prev.x, s.z - prev.z) < 2, 'jump at a clearing boundary')
    if (!first) assert(Math.abs(s.arm - prev.arm) < 0.28, 'sudden camera retraction')
  }
  return samples
}

await session(
  (game, add) => {
    const key = add('Fable', 262, [], 0, 0, 1)
    for (const guest of game.people.values()) guest.d.angle = Math.PI
    return [key, add('Amber', 259, [], 2.4, -7, 3), add('Sable', 81, [], 0, 0, 4)]
  },
  async ({ open }) => {
    const observer = await open(1, 820, 620)
    const p = await open(0, 924, 586)
    await observe(p)
    await begin(p)
    await p.keyboard.down('w')
    await arrive(p, 259)
    await p.keyboard.up('w')
    const walk = await check(p, [262, 259], false, true)
    assert(
      walk.some((s) => s.others.includes('Amber')),
      'other guest never visible',
    )
    await observer.close()
    await p.snap('PhysicalForest')
    console.log('Held forward from the derelict, crossed into the forest and met another guest.')
    await begin(p)
    for (const [d, n] of [
      ['E', 269],
      ['N', 260],
      ['W', 262],
      ['W', 271],
      ['N', 275],
      ['E', 276],
      ['S', 262],
    ]) {
      await p.act('#rose .' + d)
      await p.waitForFunction(
        (n) => {
          const s = window.steps.at(-1)
          return s.room === n && Math.hypot(s.dx, s.dz) < 4.2
        },
        n,
        { timeout: 26000 },
      )
      await p.waitForTimeout(180)
    }
    await check(p, [259, 269, 260, 262, 271, 275, 276, 262])
    await p.snap('PhysicalWreck')
    console.log('Completed both physical loops at the wreck without a camera jump or folded transition.')
    await p.close()

    const phone = await open(2, 390, 844, true)
    await observe(phone)
    await phone.tap('#view')
    await phone.waitForFunction(() => window.steps.at(-1).first)
    await begin(phone)
    const b = await phone.locator('#stick').boundingBox()
    const cx = b.x + b.width / 2,
      cy = b.y + b.height / 2
    await phone.mouse.move(cx, cy)
    await phone.mouse.down()
    await phone.mouse.move(cx, cy - 132)
    await arrive(phone, 88)
    await phone.mouse.up()
    await check(phone, [81, 88], true, true)
    await phone.snap('PhysicalHeadland')
    console.log('Touch stick crossed the former self-return in first person, with no heading change.')
  },
)
