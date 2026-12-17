import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { physicalJungle, rooms, initialFloor } from '../catalog.js'
import { outerSurvey } from '../geography.js'
import { block, cardinal, crossing, freeStep, side, worldPoint } from '../public/layout.js'
import { boundary, lead } from '../public/paths.js'

const sites = outerSurvey()
const wild = rooms.filter((r) => sites[r.id])

test('the outdoor map is connected and has genuine, reversible circuits', () => {
  assert(physicalJungle)
  assert.equal(wild.length, 284)
  let edges = 0
  for (const r of wild) {
    const destinations = Object.values(r.exits)
    assert.equal(new Set(destinations).size, destinations.length, r.id + ' duplicate trail')
    for (const [d, id] of Object.entries(r.exits)) {
      if (!sites[id]) continue
      const c = cardinal[d],
        road = r.roads[d],
        dest = rooms[id]
      const tag = r.id + ' ' + d
      assert.notEqual(id, r.id, tag)
      assert.equal(dest.exits[c.back], r.id, tag)
      assert.equal(road.id, id, tag)
      assert(!road.curve, tag)
      assert.equal(dest.center.x, r.center.x + c.x * road.length, tag)
      assert.equal(dest.center.z, r.center.z + c.z * road.length, tag)
      edges++
    }
  }
  const seen = new Set([262])
  for (const id of seen) for (const n of Object.values(rooms[id].exits)) if (sites[n]) seen.add(n)
  assert.equal(seen.size, wild.length)
  assert.equal(edges / 2, 403)
  assert.equal(edges / 2 - seen.size + 1, 120)
})

test('walking along a compass bearing holds a straight line in both directions', () => {
  for (const r of wild)
    for (const [d, road] of Object.entries(r.roads)) {
      if (!sites[road.id]) continue
      const c = cardinal[d]
      for (const h of [-1.1, 0, 1.1]) {
        let p = { x: -h * c.z, z: h * c.x }
        for (let t = 0.25; t < boundary(road) + 0.25; t += 0.25) {
          p = freeStep(r, p, c.x * 0.25, c.z * 0.25)
          const along = p.x * c.x + p.z * c.z,
            lateral = p.z * c.x - p.x * c.z
          assert(Math.abs(lateral - h) < 0.001 && Math.abs(along - t) < 0.001, r.id + d + ' steering at ' + t)
        }
      }
    }
})

test('only unoccupied clearings move, with weather clues and the force field intact', () => {
  const moved = wild.filter((r) => {
    const [x, z] = sites[r.id]
    return r.center.x !== block * x || r.center.z !== block * z
  })
  assert.equal(moved.length, 9)
  const floor = initialFloor()
  for (const r of moved) {
    assert.equal(r.message, 'FAZ120')
    assert.equal(r.site, null)
    assert.deepEqual(r.props, [])
    assert.deepEqual(floor[r.id], [])
  }
  for (const [id, d, next] of [
    [128, 'W', 129],
    [246, 'N', 206],
    [247, 'S', 253],
    [265, 'W', 264],
  ])
    assert.equal(rooms[id].exits[d], next)
  assert.deepEqual([rooms[13].exits.N, rooms[14].exits.S, rooms[45].exits.W], [199, 199, 199])
  assert.equal(rooms[199].exits.W, 1)
  assert.equal(rooms[1].exits.E, undefined)
  const entry = rooms[199],
    road = entry.roads.W
  for (let t = 0; t <= road.length; t++) {
    const p = worldPoint(entry, side('W', t))
    assert(Math.abs(p.z) < 0.001 && Math.abs(p.x - (entry.center.x - t)) < 0.001)
  }
})

test('the two choices beside the wreck and the old headland self-return form separate loops', () => {
  function walk(start, dirs) {
    const result = [start]
    for (const dir of dirs) result.push(rooms[result.at(-1)].exits[dir])
    return result
  }
  assert.deepEqual(walk(262, 'SENW'), [262, 259, 269, 260, 262])
  assert.deepEqual(walk(262, 'WNES'), [262, 271, 275, 276, 262])
  assert.deepEqual(walk(81, 'NWSE'), [81, 88, 91, 82, 81])
})

test('legacy saves on replaced or missing paths keep the pilot, puzzle progress and loose parts', () => {
  const db = new DatabaseSync(':memory:')
  const g = new Game(db, () => 10000)
  g.world.wall = true
  g.world.floor[259].push(44)
  const previous = []
  for (const [room, x, z] of [
    [262, 0.7, 55],
    [141, 50, 0.7],
    [81, 0.5, -15],
    [262, 0.3, -11],
  ]) {
    const p = g.join(() => {})
    g.enter(p, room)
    Object.assign(p.d, {
      x,
      z,
      angle: 1.3,
      bag: [2, 11, 39],
      learned: [4, 9],
      wins: 1,
      notes: [{ room: 262, title: 'Log', text: 'Remember this hull' }],
    })
    delete p.d.physicalJungle
    previous.push([p.key, structuredClone(p.d)])
    g.leave(p)
  }
  const game = new Game(db, () => 10100)
  assert.equal(game.world.wall, true)
  assert(game.world.floor[259].includes(44))
  for (const [key, d] of previous) {
    const p = game.join(() => {}, key)
    const { x, z } = p.d
    assert.equal(p.key, key)
    assert.deepEqual(p.d, { ...d, x, z, physicalJungle: true })
    if (d.z === -11) assert(Math.hypot(x - d.x, z - d.z) < 1e-6, 'unchanged trail')
    else assert(Math.abs(Math.max(Math.abs(x), Math.abs(z)) - (lead - 0.5)) < 1e-6)
    assert.equal(crossing(p.d, rooms[d.room].roads), undefined)
    game.receive(p, { t: 'move', token: p.token, x, z, angle: d.angle })
    assert.equal(p.d.room, d.room)
    game.leave(p)
  }
  // A later disconnect on the new path should resume at the actual stride.
  const [key] = previous[0]
  const pilot = game.join(() => {}, key)
  pilot.d.z = 19
  game.leave(pilot)
  assert.equal(game.join(() => {}, key).d.z, 19)
  db.close()
})
