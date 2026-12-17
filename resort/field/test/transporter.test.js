import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { cardinal, constrain } from '../public/layout.js'

const ports = [
  [290, 'W', 9],
  [330, 'E', 29],
  [346, 'N', 6],
]
function island(t) {
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const game = new Game(db, () => 10000)
  function passenger(room) {
    const events = []
    const p = game.join((m) => events.push(structuredClone(m)))
    game.enter(p, room)
    game.flush()
    events.length = 0
    p.events = events
    p.do = (text) => game.receive(p, { t: 'cmd', text, token: p.token })
    return p
  }
  return { game, passenger }
}
function atDoor(game, p, d) {
  const { x, z, angle } = cardinal[d]
  const point = (depth, lateral) => ({ x: x * depth - z * lateral, z: z * depth + x * lateral })
  function move(forward, side) {
    const delta = point(forward, side)
    const next = constrain({ x: p.d.x + delta.x, z: p.d.z + delta.z }, game.description(p.d.room), p.d)
    p.energy = 2
    game.move(p, { t: 'move', token: p.token, ...next, angle })
  }
  return { move, point }
}

for (const [dock, d] of ports) {
  test('Walk into dock ' + dock + ' from the edge of the door in either direction', (t) => {
    const { game, passenger } = island(t)
    game.world.ship = dock
    const p = passenger(dock)
    for (const [room, dir, target] of [
      [dock, d, 351],
      [351, cardinal[d].back, dock],
    ]) {
      for (const sign of [-1, 1]) {
        if (p.d.room !== room) game.enter(p, room)
        const { move, point } = atDoor(game, p, dir)
        // A player pressed to the wall can only strafe. Their forward
        // coordinate stays constant as they slide through the glowing oval.
        Object.assign(p.d, point(9.62, 2.12 * sign))
        p.events.length = 0
        move(0, 0)
        assert.equal(p.d.room, room)
        for (let i = 0; i < 14 && p.d.room === room; i++) move(0, -0.19 * sign)
        assert.equal(p.d.room, target, room + ' ' + dir + ' from side ' + sign)
        assert.equal(p.events.filter((m) => m.what === 'depart').length, 1)
      }
    }
  })
  test('A call to dock ' + dock + ' leaves stationary guests where they stand', (t) => {
    const { game, passenger } = island(t)
    game.world.ship = dock === 346 ? 330 : 346
    const p = passenger(dock),
      caller = passenger(dock)
    const { move, point } = atDoor(game, p, d)
    Object.assign(p.d, point(7.85, 0))
    for (let i = 0; i < 12; i++) move(0.22, 0)
    assert.equal(p.d.room, dock)
    caller.d.bag = [4]
    caller.do('put wigglesnort in slot')
    assert.equal(game.world.ship, dock)
    assert.equal(caller.d.bag.length, 0)
    move(0, 0)
    assert.equal(p.d.room, dock)
    for (let i = 0; i < 5 && p.d.room === dock; i++) move(0.21, 0)
    assert.equal(p.d.room, 351, 'a fresh step after the door opens should board')
  })
}
test('Commands queued for the old dock cannot disembark at the new one', (t) => {
  const { game, passenger } = island(t)
  const inside = passenger(351),
    outside = passenger(290)
  const token = inside.token
  outside.d.bag = [4]
  outside.do('feed #1')
  assert.equal(game.world.ship, 290)
  game.receive(inside, { t: 'cmd', text: 'S', token })
  assert.equal(inside.d.room, 351)
  inside.do('disembark')
  assert.equal(inside.d.room, 290)
})
test('Rejected and same-stop objects stay in hand, all three destinations change the exit, and step out works', (t) => {
  const { game, passenger } = island(t)
  const p = passenger(346)
  p.do('board')
  assert.equal(p.d.room, 351)
  p.d.bag = [4, 6, 9, 29]
  p.do('insert wigglesnort')
  p.do('insert frakkle')
  assert.deepEqual(p.d.bag, [4, 6, 9, 29])
  assert(!p.events.some((m) => m.t === 'voyage'))
  for (const [id, dir, k] of ports) {
    p.do('feed #' + (p.d.bag.indexOf(k) + 1))
    assert.equal(game.world.ship, id)
    assert.equal(p.d.room, 351)
    assert.deepEqual(game.exits(351), { [cardinal[dir].back]: id })
    assert(!p.d.bag.includes(k))
    p.do('step out')
    assert.equal(p.d.room, id)
    p.do('board')
    assert.equal(p.d.room, 351)
  }
  assert.deepEqual(p.d.bag, [4])
  assert.equal(p.events.filter((m) => m.t === 'voyage').length, 3)
})
