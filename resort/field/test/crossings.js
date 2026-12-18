// Exercise the real controls against a disposable multiplayer save.
// All render probes are installed in the test browser only.
import assert from 'node:assert/strict'
import { session } from './encounters.js'
import { rooms } from '../catalog.js'

const probe = `
  window.steps??=[]
  const suit=players.get(id)?.root
  if(suit)window.steps.push({
    room:roomId,token:state.token,first,yaw,straight:state.straight,
    suit:suit.id,manual:physical.turn??0,at:twist?.t??0,weight:crossing?.weight??0,
    x:pos.x,z:pos.z,side:twist?.side??0,arm,
    floor:Math.abs(suit.position.y-localGround(suit.position.x,suit.position.z)),
    label:document.querySelector('#district').textContent,
    others:[...players.values()].filter(a=>a.root!==suit && a.root.visible).map(a=>({
      name:a.p.name,visible:!a.el?.hidden,range:suit.position.distanceTo(a.root.position),
      ahead:crossing?.local(a.root.position.x,a.root.position.z).along-crossing?.t
    }))
  })
`

async function observe(p) {
  await p.route('**/view.js', async (route) => {
    const response = await route.fetch(),
      js = await response.text()
    const body = js.replace(/ride\.draw\(t,\s*world\)/, (line) => line + probe)
    assert.notEqual(body, js)
    await route.fulfill({ response, body })
  })
  await resume(p)
}
async function resume(p) {
  await p.reload()
  await p.waitForSelector('#cover', { state: 'hidden' })
  await p.waitForFunction(() => window.steps?.length > 10)
}
async function choose(p, mode) {
  await p.act('#help')
  const selector = '#' + mode + 'Crossing'
  if (p.viewportSize().width === 320) {
    const visible = await p.locator(selector).evaluate((el) => {
      const b = el.getBoundingClientRect()
      return document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2) === el
    })
    assert(visible, 'crossing choice out of reach')
  }
  await p.act(selector)
  await p.waitForFunction((m) => window.steps.at(-1).straight === (m === 'straight'), mode)
  assert.equal(await p.evaluate(() => localStorage.meridianJungle), mode)
  await p.act('#close')
}
const latest = (p) => p.evaluate(() => window.steps.at(-1))
const begin = (p) =>
  p.evaluate(() => {
    window.steps = [window.steps.at(-1)]
    return window.steps[0].token
  })
const arrival = (p, token) =>
  p.waitForFunction((t) => window.steps.at(-1).token !== t, token, { timeout: 32000 })
async function check(p, room, first) {
  const samples = await p.evaluate(() => window.steps)
  const trail = samples.filter((s) => s.at)
  assert(trail.length > 24 && trail.some((s) => s.weight === 1))
  assert(trail.some((s) => s.weight > 0 && s.weight < 1))
  assert(
    trail.some((s) => Math.abs(s.manual) > 1.5),
    'never reached a bend',
  )
  assert.equal(samples.at(-1).room, room)
  const start = samples[0]
  for (const s of samples) {
    assert(s.straight && s.first === first)
    assert.equal(s.suit, start.suit)
    assert.equal(s.label, 'Uncharted', 'maze location leaked')
    assert(s.floor < 0.0001)
    assert(Math.abs(s.yaw - start.yaw) < 0.0001, 'forced camera rotation')
    if (s.at) assert(Math.abs(s.side) < 0.7, 'drift across trail')
  }
  console.log(first ? 'Touch self-return' : 'Derelict crossing', trail.length, 'frames, heading held')
}

await session(
  (game, add) => {
    const a = add('Hiker', 262, [], 0, 0)
    // Start facing the south trail of the derelict.
    for (const p of game.people.values()) p.d.angle = Math.PI
    return [
      a,
      add('Scout', 81, [], 0, 0),
      add('Indigo', 141, [], 54, 0.38, 1),
      add('Amber', 147, [], -62, -0.48, 2),
    ]
  },
  async ({ open }) => {
    const p = await open(0, 1040, 662)
    await observe(p)
    assert.equal((await latest(p)).straight, false)
    await choose(p, 'straight')
    assert(Math.cos((await latest(p)).yaw) < -0.99)
    await resume(p)
    assert((await latest(p)).straight, 'choice lost after reload')
    const initial = await begin(p)
    await p.keyboard.down('w')
    await p.waitForFunction(() => window.steps.at(-1).at > 9)
    await p.keyboard.up('w')
    const paused = await latest(p)
    await p.waitForTimeout(350)
    assert.equal((await latest(p)).at, paused.at, 'crossing continued on its own')
    await p.keyboard.down('s')
    await p.waitForFunction(() => !window.steps.at(-1).at)
    await p.keyboard.up('s')
    assert.equal((await latest(p)).token, initial, 'backing out changed rooms')
    const token = await begin(p)
    await p.mouse.move(480, 350)
    await p.mouse.down({ button: 'right' })
    await p.mouse.down({ button: 'left' })
    await p.waitForFunction(() => window.steps.at(-1).at > 21)
    await p.snap('StraightDerelict')
    await arrival(p, token)
    await p.mouse.up({ button: 'left' })
    await p.mouse.up({ button: 'right' })
    await check(p, 260, false)
    await p.close()

    const phone = await open(1, 320, 568, true)
    await observe(phone)
    await choose(phone, 'straight')
    await phone.setViewportSize({ width: 390, height: 844 })
    await phone.tap('#view')
    await phone.waitForFunction(() => window.steps.at(-1).first)
    const loop = await begin(phone)
    const b = await phone.locator('#stick').boundingBox()
    const cx = b.x + b.width / 2,
      cy = b.y + b.height / 2
    await phone.mouse.move(cx, cy)
    await phone.mouse.down()
    await phone.mouse.move(cx, cy - 132)
    await phone.waitForFunction(() => window.steps.at(-1).at > 24)
    await phone.snap('MistFirstPerson')
    await arrival(phone, loop)
    await phone.mouse.up()
    await check(phone, 81, true)
    await phone.close()

    const a = await open(2, 1030, 638),
      bystander = await open(3, 920, 586)
    await observe(a)
    await observe(bystander)
    const before = await latest(a)
    await choose(a, 'straight')
    await a.waitForFunction(() => window.steps.at(-1).others[0]?.range < 7)
    const mixed = await latest(a)
    assert.equal(mixed.at, before.at)
    assert.equal(mixed.token, before.token)
    assert.equal((await latest(bystander)).straight, false)
    assert.deepEqual(
      mixed.others.map((o) => o.name),
      ['Amber'],
    )
    assert.deepEqual(
      (await latest(bystander)).others.map((o) => o.name),
      ['Indigo'],
    )
    const gap = rooms[141].roads.E.length - 54 - 62
    assert(Math.abs(mixed.others[0].ahead - gap) < 0.08)
    await choose(a, 'manual')
    assert.equal((await latest(a)).at, before.at, 'switch moved the walker')
    await choose(a, 'straight')
    await resume(a)
    assert(Math.abs((await latest(a)).at - before.at) < 0.01, 'resume moved the walker')
    await choose(bystander, 'straight')
    await bystander.waitForFunction(() => Math.abs(window.steps.at(-1).others[0]?.ahead - 6.15) < 0.1)
    await a.keyboard.down('d')
    await a.waitForFunction(() => window.steps.at(-1).at > 62)
    await a.keyboard.up('d')
    await bystander.waitForFunction(() => window.steps.at(-1).others[0]?.ahead < -1)
    assert.equal((await latest(a)).others.length, 1)
    console.log('Stopping, backing out, switching, resuming and passing between views passed.')
  },
)
