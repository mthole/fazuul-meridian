import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { rooms, scenes, accounts } from '../catalog.js'
import { stationFor, obstructions, solidSite } from '../public/fixtures.js'
import { rest, constrain, dist } from '../public/layout.js'
function fixture(t) {
  let ms = 20000
  const db = new DatabaseSync(':memory:'),
    g = new Game(db, () => ms)
  t.after(() => db.close())
  const guest = (room, bag = []) => {
    const inbox = []
    const u = g.join((m) => inbox.push(structuredClone(m)))
    u.d.bag = bag
    const act = (text) => g.receive(u, { t: 'cmd', text })
    const move = (n) => {
      g.enter(u, n)
      g.flush()
    }
    move(room)
    return Object.assign(u, { inbox, act, move, latest: (type) => inbox.findLast((m) => m.t === type) })
  }
  return {
    g,
    guest,
    tick: (n) => {
      ms += n
      g.tick()
    },
  }
}
test('every location has field copy, accessible fixtures and six distinct resting places', (t) => {
  const { g } = fixture(t)
  for (const r of rooms) {
    const v = g.description(r.id)
    assert.ok(v.text && !/bug number|%[sdl]/i.test(v.text), r.id)
    if (r.site) {
      const spot = stationFor(r)
      assert.ok(Number.isFinite(spot.yaw) && spot.top > spot.base, r.id)
    }
    const seen = []
    for (let i = 0; i < 6; i++) {
      const pt = rest(r, i)
      assert.ok(
        seen.every((a) => dist(pt, a) > 1.18),
        'two parts touch in ' + r.id,
      )
      if (solidSite(r))
        assert.ok(dist(pt, stationFor(r)) > stationFor(r).r + 0.46, 'part inside exhibit ' + r.id)
      assert.ok(
        !obstructions(r)?.some(
          (o) => Math.abs(pt.x - o.x) < o.w / 2 + 0.41 && Math.abs(pt.z - o.z) < o.d / 2 + 0.41,
        ),
        'part inside furniture ' + r.id,
      )
      seen.push(pt)
    }
    for (const road of Object.keys(r.roads)) {
      for (const step of [0, 2, 4, 6, 8, 9]) {
        const pt = {
          x: road === 'E' ? step : road === 'W' ? -step : 0,
          z: road === 'S' ? step : road === 'N' ? -step : 0,
        }
        assert.ok(dist(constrain({ ...pt }, r), pt) < 0.001, 'blocked center in ' + r.id + ' ' + road)
      }
    }
  }
})
test('spark occupancy changes everywhere as dancers join and depart, power stays latched', (t) => {
  const { g, guest } = fixture(t)
  const a = guest(310),
    b = guest(311)
  assert.deepEqual(a.latest('room').device.occupied, [true, true, false])
  const c = guest(312)
  for (const u of [a, b, c]) {
    assert.deepEqual(u.latest('room').device.occupied, [true, true, true])
    for (let j = 0; j < 3; j++) u.act('dance')
  }
  assert.equal(g.world.sparks, true)
  g.leave(c)
  g.flush()
  assert.deepEqual(a.latest('room').device.occupied, [true, true, false])
  assert.deepEqual(a.latest('room').device.lights, [true, true, true])
  assert.equal(g.description(318).device.lights[1], true)
})
test('only the film actually playing reaches spectators, and the hall stays lit through the final frame', (t) => {
  const { g, guest, tick } = fixture(t)
  const a = guest(333, [18]),
    b = guest(332),
    outside = guest(330)
  a.act('feed #1')
  tick(3800)
  for (let j = 835; j <= 838; j++) {
    assert.equal(b.latest('room').device.screening.text, scenes[j])
    assert.ok(b.d.notes.some((n) => n.text === scenes[j]))
    assert.ok(!a.d.notes.length && !outside.d.notes.length)
    assert.ok(!JSON.stringify(outside.inbox).includes(scenes[j].slice(0, 37)))
    tick(20000)
  }
  assert.equal(g.world.show, null)
  assert.equal(b.latest('room').device.screening, undefined)
})
test('scenery, platform and wall glyph clues come from the original, no premature answers', (t) => {
  const { g, guest } = fixture(t)
  const a = guest(285)
  a.act('look desk')
  assert.equal(a.latest('line').text, accounts[69])
  a.move(7)
  a.act('read wall')
  assert.equal(a.d.notes.at(-1).text, accounts[120])
  a.move(77)
  a.act('stand')
  assert.equal(a.d.notes.at(-1).text, scenes[465])
  a.move(202)
  a.act('read hull')
  assert.equal(a.d.notes.at(-1).text, accounts[136])
  a.move(193)
  a.act('touch orb')
  assert.equal(a.d.notes.at(-1).text, scenes[1350])
  assert.ok(!/oolgorboid/i.test(JSON.stringify(g.description(238))))
  assert.deepEqual(g.description(323).device.globes, [])
  assert.equal(g.description(318).text, scenes[768])
  g.world.sparks = true
  assert.equal(g.description(318).text, scenes[770])
  g.world.globes = 2
  assert.deepEqual(g.description(323).device.globes, ['blue', 'green'])
})
test('the wandering cabin exits opposite the actual docking wall', (t) => {
  const { g } = fixture(t)
  for (const [at, d, opp] of [
    [290, 'W', 'E'],
    [330, 'E', 'W'],
    [346, 'N', 'S'],
  ]) {
    g.world.ship = at
    assert.equal(g.exits(at)[d], 351)
    assert.deepEqual(g.exits(351), { [opp]: at })
  }
})

test('the switch is discoverable in darkness, and toggles the whole hall for both players', (t) => {
  const { guest } = fixture(t)
  const a = guest(336),
    b = guest(336)
  for (const u of [a, b]) {
    const r = u.latest('room')
    assert.equal(r.device.stage, 0)
    assert.ok(r.device.actions.some(([, v]) => v === 'press switch'))
    assert.ok(!r.observations.some((x) => x.text === accounts[83]))
  }
  const dark = a.latest('room').text
  a.act('press switch')
  for (const u of [a, b]) {
    const r = u.latest('room')
    assert.equal(r.text, scenes[435])
    assert.ok(r.device.actions.some(([, v]) => v === 'chute'))
    assert.ok(r.observations.some((x) => x.text === accounts[83]))
  }
  b.act('press switch')
  assert.equal(a.latest('room').text, dark)
})
test('the ten voices can be heard without early repeats, and a private vision respects concealment', (t) => {
  const { guest } = fixture(t)
  const a = guest(303, [58]),
    b = guest(24)
  for (let j = 0; j < 10; j++) a.act('listen')
  assert.deepEqual(
    new Set(a.d.notes.map((n) => n.text)),
    new Set(Array.from({ length: 10 }, (_, i) => scenes[890 + i])),
  )
  a.act('think #1')
  assert.equal(a.latest('line').text, scenes[1314])
  a.act('think #1 at ' + b.d.name)
  const vision = a.latest('line').text
  assert.ok(vision.includes(b.latest('room').text))
  assert.ok(!vision.includes(accounts[121]))
  assert.ok(!b.inbox.some((n) => n.text === vision))
  b.d.timers[62] = 3
  a.act('think #1 at ' + b.d.name)
  assert.equal(a.latest('line').kind, 'error')
})
test('the local design reference covers every room and route without shipping the review in the game', async () => {
  const { reviewRooms } = await import('./atlas.js')
  const records = reviewRooms()
  assert.equal(records.length, 353)
  for (const r of records) {
    assert.ok(r.description?.length && r.note?.length && r.title?.length, 'review at ' + r.id)
    assert.deepEqual(r.exits, rooms[r.id].exits)
    assert.equal(r.streets.length, Object.keys(rooms[r.id].roads).length)
    assert.ok(!r.note.includes('undefined'))
  }
})
