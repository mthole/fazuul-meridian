import { boundary, lead } from '../public/paths.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { rooms } from '../catalog.js'
import {
  applyDistrict,
  block,
  cardinal,
  side,
  constrain,
  dist,
  worldPoint,
  flight,
} from '../public/layout.js'

function crew() {
  let time = 100
  const db = new DatabaseSync(':memory:')
  const g = new Game(db, () => time)
  const pilot = () => {
    const last = {}
    const p = g.join((m) => {
      if (m.t === 'district') {
        last.area = applyDistrict(last.area, m)
        assert.deepEqual(
          last.area.map((r) => r.id),
          m.area,
        )
      }
      last[m.t] = m
    })
    const move = (x, z, angle = p.d.angle) => {
      time += 90
      g.receive(p, { t: 'move', token: p.token, x, z, angle })
      g.tick()
    }
    return { p, d: p.d, last, move }
  }
  return {
    g,
    pilot,
    db,
    tick: (ms) => {
      time += ms
      g.tick()
    },
  }
}
test('the custodian crosses every street in a full patrol without jumping', () => {
  const { g, pilot, db, tick } = crew()
  pilot()
  const route = new Set()
  for (let n = 0; n < 54; n++) {
    const old = rooms[g.world.gwirg.at],
      path = g.description(old.id).patrol
    const leave = worldPoint(old, flight(path, 5000))
    assert.ok(Object.values(old.roads).some((r) => Math.abs(dist(old.center, leave) - r.length / 2) < 0.001))
    tick(5000)
    const next = rooms[g.world.gwirg.at],
      incoming = g.description(next.id).patrol
    const arrive = worldPoint(next, flight(incoming, 0))
    assert.ok(dist(leave, arrive) < 0.001)
    route.add(old.id)
  }
  assert.ok(route.size >= 15)
  db.close()
})
test('streets align to both neighboring origins and cross every seam without a jump', () => {
  const { g, pilot, db } = crew(),
    { p, d, last, move } = pilot()
  g.world.wall = true
  let count = 0
  for (const r of rooms) {
    for (const [dir, road] of Object.entries(r.roads)) {
      const c = cardinal[dir],
        dest = rooms[road.id]
      assert.ok(road.length >= block)
      if (!road.curve) {
        assert.equal(dest.roads[c.back].length, road.length)
        assert.equal(dest.roads[c.back].width, road.width)
      }
      g.enter(p, r.id)
      const point = side(dir, boundary(road) - 0.19)
      Object.assign(d, point)
      const before = worldPoint(r, d)
      move(point.x + c.x * 0.4, point.z + c.z * 0.4, 0.654)
      assert.equal(d.room, dest.id, r.id + ' heading ' + dir)
      assert.equal(last.position.via, dir)
      assert.equal(d.angle, 0.654)
      assert.ok(Math.abs(dist(before, worldPoint(dest, d)) - 0.4) < 0.003, r.id + ' ' + dir)
      if (!road.curve) assert.ok(last.area.some((u) => u.id === r.id))
      count++
    }
  }
  assert.equal(count, 1269)
  db.close()
})
test('walls, oblique collisions and closed doors stop walkers on either side', () => {
  const { g, pilot, db } = crew(),
    { p, d, move } = pilot()
  g.enter(p, 299)
  d.z = 0
  for (let i = 0; i < 42; i++) move(d.x + 0.81, 0)
  assert.equal(d.room, 299)
  assert.ok(d.x < 10)
  assert.ok(!g.surroundings(299).includes(304))
  g.world.wall = true
  for (let i = 0; i < 10; i++) move(d.x + 0.81, 0)
  assert.equal(d.room, 304)
  g.world.wall = false
  for (let i = 0; i < 10; i++) move(d.x - 0.81, 0)
  assert.equal(d.room, 304)
  const q = constrain({ x: 17, z: 4 }, g.layout(289), { x: 16, z: 3.4 })
  assert.ok(q.x <= 9.62)
  const u = constrain({ x: -17, z: 3.55 }, g.layout(289), { x: -16, z: 3.4 })
  assert.equal(u.x, -17)
  assert.equal(u.z, 3.4)
  db.close()
})
test('a second guest sees one walker at the same world position across the boundary', () => {
  const { g, pilot, db } = crew(),
    a = pilot(),
    b = pilot()
  g.enter(b.p, 286)
  g.flush()
  assert.ok(b.last.frame.passers.some((v) => v.id === a.p.id))
  a.d.x = -12.8
  a.d.z = 1.2
  a.move(-12.9, 1.2)
  const before = b.last.frame.passers.find((v) => v.id === a.p.id)
  a.move(-13.21, 1.2)
  const after = b.last.frame.visitors.find((v) => v.id === a.p.id)
  assert.equal(b.last.frame.passers.length, 0)
  assert.ok(Math.abs(dist(before, worldPoint(rooms[286], after)) - 0.31) < 0.0001)
  assert.equal(after.z, 1.2)
  a.d.timers[62] = 11
  a.move(13.1, 1.2)
  assert.equal(a.d.room, 1)
  assert.equal(b.last.frame.passers.length, 0)
  db.close()
})

test('the four-crossing cache streams deltas and forgets a closing passage', () => {
  const { g, pilot, db } = crew()
  const { p, last } = pilot()
  assert.ok(last.area.some((b) => b.id === 289))
  assert.ok(last.area.length > 6)
  const keep = last.area.find((b) => b.id === 286)
  g.touch(291)
  g.flush()
  assert.equal(last.district.blocks.length, 1)
  assert.equal(
    last.area.find((b) => b.id === 286),
    keep,
  )
  g.world.wall = true
  g.enter(p, 299)
  g.flush()
  assert.ok(last.area.some((b) => b.id === 304))
  g.world.wall = false
  g.touch(299)
  g.touch(304)
  g.flush()
  assert.ok(!last.area.some((b) => b.id === 304))
  db.close()
})
