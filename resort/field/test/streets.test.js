import { crossingFrame } from '../public/crossing.js'
import { boundary, lead } from '../public/paths.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { rooms, physicalJungle } from '../catalog.js'
import {
  applyDistrict,
  block,
  cardinal,
  side,
  constrain,
  curvePosition,
  freeStep,
  trailTurn,
  crossing,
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
  assert.equal(count, physicalJungle ? 965 : 1269)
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

// These cases exercise the optional folded map and its two crossing views.
if (!physicalJungle) {
  test('forest bends have smooth tangents and follow the same ground from both ends', () => {
    let tested = 0
    for (const r of rooms)
      for (const [d, road] of Object.entries(r.roads)) {
        if (!road.curve) continue
        tested++
        const other = rooms[road.id],
          back = cardinal[d].back,
          reverse = other.roads[back]
        const shared = reverse?.id === r.id && other.id !== r.id
        const tag = r.id + ' ' + d
        if (shared) assert(Math.abs(reverse.length - road.length) < 0.001, tag)
        let turn = 0
        for (let t = 0; t < road.length; t += 0.2) {
          const p = worldPoint(r, side(d, t))
          const delta = (p.turn ?? 0) - turn
          assert(Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) < 0.05, tag)
          turn = p.turn ?? 0
          if (shared) assert(dist(p, worldPoint(other, side(back, road.length - t))) < 0.001, tag)
        }
      }
    assert.equal(tested, 327)
  })

  test('resuming on a retired ramp cannot cross a shortened trail by standing still', () => {
    const { g, pilot, db } = crew()
    const { p, d } = pilot()
    g.enter(p, 141)
    const road = rooms[141].roads.E
    d.x = road.length + 10
    d.z = 0.7
    g.leave(p)
    const next = g.join(() => {}, p.key)
    assert.equal(next.d.room, 141)
    assert.equal(next.d.z, 0.7)
    assert.equal(crossing(next.d, rooms[141].roads), undefined)
    assert(Math.abs(next.d.x - boundary(road)) < 0.2)
    g.receive(next, { t: 'move', token: next.token, x: next.d.x, z: 0.7, angle: 0 })
    assert.equal(next.d.room, 141)
    g.receive(next, { t: 'move', token: next.token, x: next.d.x + 0.5, z: 0.7, angle: 0 })
    assert.equal(next.d.room, 147)
    db.close()
  })

  test('manual steering projects a straight stride onto every forest bend', () => {
    let bends = 0
    for (const room of rooms)
      for (const [d, road] of Object.entries(room.roads)) {
        if (!road.curve) continue
        bends++
        const c = cardinal[d],
          tag = room.id + d
        for (let t = lead - 0.1; t < boundary(road); t += 1.8) {
          for (const lateral of [-0.86, 0, 0.86]) {
            const p = { x: c.x * t - c.z * lateral, z: c.z * t + c.x * lateral }
            const w = worldPoint(room, p)
            const angle = trailTurn(room, p)
            for (const steer of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5, 0.32]) {
              const input = c.angle + steer,
                step = 0.39
              const next = freeStep(room, p, Math.sin(input) * step, -Math.cos(input) * step)
              const end = worldPoint(room, next)
              const error = (end.x - w.x) * Math.cos(input + angle) + (end.z - w.z) * Math.sin(input + angle)
              assert(Math.abs(error) < 0.013, tag + ' automatic turn ' + error)
              assert(dist(next, p) <= step + 0.0001 && dist(end, w) > 0.27, tag + ' speed')
              assert(dist(constrain({ ...next }, room, p), next) < 0.0001, tag + ' server correction')
            }
          }
        }
      }
    assert.equal(bends, 327)
  })

  test('derelict south and west paths stop at the verge until the pilot turns', () => {
    const r = rooms[262]
    for (const d of ['S', 'W']) {
      const c = cardinal[d]
      let p = side(d, 0)
      for (const step of [0.11, 0.47, 0.93]) {
        for (let i = 0; i < 125; i++) {
          const angle = c.angle - trailTurn(r, p)
          p = freeStep(r, p, Math.sin(angle) * step, -Math.cos(angle) * step)
          const w = worldPoint(r, p)
          assert(Math.abs((w.x - r.center.x) * c.z - (w.z - r.center.z) * c.x) < 0.03, 'lateral drift')
        }
        const at = worldPoint(r, p)
        assert(at.along > 11 && at.along < 12)
        assert(dist(at, worldPoint(r, freeStep(r, p, -c.x * 0.33, -c.z * 0.33))) > 0.28)
      }
    }
  })

  test('straight crossings keep both mouths, offsets and other pilots on the original route', () => {
    let count = 0,
      returns = 0,
      paired = 0
    for (const r of rooms)
      for (const [d, road] of Object.entries(r.roads)) {
        if (!road.curve) continue
        count++
        const dest = rooms[road.id],
          c = cardinal[d],
          length = road.length,
          end = boundary(road)
        if (dest === r) returns++
        const other = dest !== r && dest.roads[c.back]?.id === r.id
        if (other) paired++
        const label = r.id + d
        const position = (t, right) => ({ x: c.x * t - c.z * right, z: c.z * t + c.x * right })
        // One continuous forward input from the clearing to server handoff.
        let p = position(lead, 0.66)
        for (let t = lead + 0.37; t <= end + 0.37; t += 0.37) {
          const prev = p
          p = constrain({ x: prev.x + c.x * 0.37, z: prev.z + c.z * 0.37 }, r, prev)
          assert(dist(p, position(t, 0.66)) < 0.0001, label)
          const path = curvePosition(r, p)
          const f = crossingFrame(r, path, dest)
          assert.equal(f.pilot.turn, 0, label)
          const step = f.local(f.pilot.x, f.pilot.z)
          assert(Math.abs(step.along - t) < 0.0001 && Math.abs(step.right - 0.66) < 0.0001, label)
          assert(dist(f.at(f.pilot.x, f.pilot.z), worldPoint(r, p)) < 0.0001, label)
          if (f.weight < 1) {
            // The world origin can shift only between the two banks of mist.
            const aligned =
              t < length / 2
                ? { x: r.center.x + p.x, z: r.center.z + p.z }
                : { x: dest.center.x + p.x - c.x * length, z: dest.center.z + p.z - c.z * length }
            assert(dist(f.pilot, aligned) < 0.0001, label)
          }
          if (t >= end) {
            assert.equal(f.weight, 0, label)
            assert(dist(f.pilot, worldPoint(dest, position(t - length, 0.66))) < 0.0001, label)
            break
          }
          const across = f.flat(t, -0.58)
          assert(dist(f.project(worldPoint(r, position(t, -0.58))), across) < 0.0001, label)
          if (other) {
            const opposing = worldPoint(dest, position(t - length, -0.58))
            assert(dist(f.project(opposing), across) < 0.001, label)
          }
          if (t > lead + 13 && t < end - 13) {
            assert(f.project({ ...r.center, room: r.id }).hidden, label)
            assert(f.project({ ...dest.center, room: dest.id }).hidden, label)
          }
        }
      }
    assert.deepEqual({ count, returns, paired }, { count: 327, returns: 72, paired: 110 })
  })
}
