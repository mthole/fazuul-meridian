import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import {
  floors,
  floorName,
  cycle,
  opened,
  closing,
  transit,
  landing,
  inside,
  local,
  point,
  stop,
  rail,
} from '../public/lift.js'
import { constrain } from '../public/layout.js'

function lab(t) {
  let now = 100000
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  const game = new Game(db, () => now)
  function guest(id, key) {
    const log = []
    const p = game.join((m) => log.push(structuredClone(m)), key)
    if (!key) game.enter(p, id)
    game.flush()
    return Object.assign(p, {
      log,
      event: (type) => log.findLast((m) => m.t === type),
      cmd: (text) => game.receive(p, { t: 'cmd', text }),
      walk: (x, z) => game.receive(p, { t: 'move', token: p.token, angle: 0, ...point(p.d.room, x, z) }),
      location: () => local(p.d.room, p.d),
    })
  }
  return {
    game,
    guest,
    tick(ms) {
      now += ms
      game.tick()
    },
  }
}
for (const start of floors)
  for (const end of floors)
    if (start !== end) {
      test(
        'Physical car from ' + start + ' to ' + end + ' calls, opens, locks, arrives and releases the crew',
        (t) => {
          const { game: g, tick, guest } = lab(t)
          const a = guest(start),
            b = guest(start),
            witness = guest(start),
            waiting = guest(end)
          const cab = () => a.event('room').device.cab
          const oldToken = a.token
          a.cmd('lift ' + floorName[end])
          assert.equal(cab().phase, 'calling')
          assert.equal(a.event('pack').riding, false)
          assert.equal(a.event('pack').guide, 'board')
          assert.equal(cab().count, 0)
          assert.equal(waiting.event('room').device.cab.at, start)
          assert.ok(!JSON.stringify(waiting.event('room')).includes(a.key))
          b.cmd('lift join')
          tick(3000)
          assert.ok(a.location().z > stop)
          assert.equal(cab().count, 0)
          tick(opened - 3000 - 200)
          assert.equal(cab().phase, 'opening')
          tick(400)
          assert.equal(cab().phase, 'boarding')
          assert.equal(a.event('pack').riding, false)
          tick(920)
          for (const p of [a, b]) {
            assert.equal(p.event('pack').riding, true)
            assert.equal(p.event('pack').guide, undefined)
            assert(inside(start, p.d))
          }
          assert(Math.abs(a.location().x - b.location().x) > 1.2)
          assert.equal(cab().count, 2)
          g.receive(a, { t: 'cmd', text: 'lift leave', token: oldToken })
          assert(a.event('pack').riding)
          witness.cmd('lift go')
          assert.equal(cab().seconds, Math.ceil((cycle - opened - 1120) / 1000))
          tick(cycle - opened - 1120 - closing + 10)
          assert.equal(cab().phase, 'closing')
          b.cmd('lift leave')
          witness.cmd('lift join')
          assert.equal(cab().count, 2)
          tick(closing)
          for (const p of [a, b]) {
            assert.equal(p.d.room, end)
            assert(inside(end, p.d))
            assert.equal(p.event('pack').riding, false)
            const depart = p.log.filter((m) => m.what === 'depart' && m.trip === 'lift' && m.destination)
            assert.equal(depart.length, 1)
            assert.equal(depart[0].up, end < start)
            assert.equal(depart[0].crew.length, 1)
          }
          assert.equal(witness.d.room, start)
          assert.equal(waiting.d.room, end)
          assert.equal(waiting.event('room').device.cab.phase, 'moving')
          tick(transit + 150)
          assert.equal(cab().phase, 'landed')
          tick(landing - transit)
          assert.equal(cab(), undefined)
          for (const p of [a, b]) {
            assert(p.location().z > stop)
            assert.equal(p.event('pack').guide, undefined)
          }
        },
      )
    }
test('Walking through the opening boards, backing out and changing rooms both release a seat', (t) => {
  const { game, guest, tick } = lab(t)
  const a = guest(293),
    b = guest(293)
  a.cmd('lift coil')
  tick(2500)
  a.cmd('lift cancel')
  assert.equal(a.d.liftWalk, undefined)
  a.walk(-0.68, 1.2)
  assert.ok(a.location().z >= stop - 0.001)
  assert(!a.event('pack').riding)
  tick(opened - 2500 + 100)
  a.walk(-0.68, 0.75)
  assert.equal(a.event('pack').riding, true)
  tick(260)
  a.walk(-0.68, 2.45)
  assert.equal(a.event('pack').riding, false)
  b.cmd('lift join')
  tick(4000)
  assert.equal(b.event('pack').riding, true)
  b.cmd('east')
  assert.equal(game.world.lift.riders.length, 0)
  tick(14000)
  assert.equal(a.d.room, 293)
  assert.notEqual(b.d.room, 340)
})
test('No entry through glass sides or the back of the cab', () => {
  for (const id of floors) {
    for (const phase of ['calling', 'opening', 'boarding', 'closing', 'moving', 'landed']) {
      const room = { id, site: true, device: { cab: { at: id, to: 1, phase } } }
      for (const [x, z] of [
        [-rail - 0.2, 0],
        [rail + 0.2, 0],
        [0, -2.4],
      ]) {
        const next = constrain(point(id, 0, 0), room, point(id, x, z))
        assert(!inside(id, next))
      }
      const next = constrain(point(id, 0, 0.63), room, point(id, 0, 2.61))
      assert.equal(inside(id, next), phase === 'boarding')
    }
  }
})
test('Early departure waits for approaching guests and gives a final chance to step off', (t) => {
  const { guest, game, tick } = lab(t)
  const a = guest(335),
    b = guest(335)
  a.cmd('lift city')
  tick(5500)
  b.cmd('lift join')
  const end = game.world.lift.end
  a.cmd('lift go')
  assert.equal(game.world.lift.end, end)
  tick(2800)
  a.cmd('lift go')
  assert.ok(game.world.lift.end < end)
  assert.equal(a.event('room').device.cab.next, 3)
  tick(2500)
  b.cmd('lift leave')
  tick(1750)
  assert.equal(a.d.room, 293)
  assert.equal(b.d.room, 335)
  assert.ok(b.location().z >= stop)
})
test('A returning guest keeps the same walk and seat. Resync does not replay the trip.', (t) => {
  const { guest, game, tick } = lab(t)
  const a = guest(340)
  a.cmd('lift lower')
  tick(1300)
  game.leave(a)
  const b = guest(340, a.key)
  assert.equal(b.event('pack').guide, 'board')
  tick(4500)
  assert.equal(b.event('pack').riding, true)
  game.leave(b)
  const c = guest(340, b.key)
  assert.equal(c.event('pack').riding, true)
  c.cmd('lift go')
  tick(4500)
  const turns = c.d.visits
  const first = c.token
  const positions = () => c.log.filter((m) => m.t === 'position').length
  const before = positions()
  for (let i = 0; i < 6; i++) game.receive(c, { t: 'resync' })
  assert.equal(c.token, first)
  assert.equal(positions(), before + 1)
  assert.equal(c.event('position').room, 335)
  assert.equal(c.event('room').id, 335)
  assert.equal(c.event('frame').room, 335)
  assert.equal(c.d.visits, turns)
  assert.equal(c.log.filter((m) => m.trip === 'lift' && m.what === 'depart').length, 1)
})
