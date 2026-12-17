import { solve } from './solve.js'
// An expedition from an untouched island. All players start at station 1,
// with nothing. The test sends only regular commands via the game handler.
// It is a walkthrough with spoilers, not a timing estimate for human players.
import test from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { rooms, objects, shortest, label } from '../catalog.js'

test('three empty packs to a successful departure through the command interface', (t) => {
  let time = 100000,
    turns = 0,
    stores = 0,
    maxHeld = 0,
    supplied = 0
  const db = new DatabaseSync(':memory:')
  const g = new Game(db, () => time)
  function tick(n) {
    time += n
    g.tick()
  }
  function pilot() {
    let log = ''
    const p = g.join((m) => {
      if (m.t === 'line') log = m.text
    })
    const d = p.d
    assert.equal(d.room, 1)
    assert.deepEqual(d.bag, [])
    function send(text) {
      turns++
      g.receive(p, { t: 'cmd', text })
      tick(180)
      maxHeld = Math.max(maxHeld, d.bag.length)
      assert.ok(d.bag.length <= 6)
    }
    function route(to) {
      const steps = shortest(d.room, to, (id) => g.exits(id))
      assert.ok(steps, 'No path from ' + d.room + ' to ' + to)
      for (const s of steps) send(s)
      assert.equal(d.room, to)
    }
    function slot(k) {
      const i = d.bag.indexOf(k)
      assert.notEqual(i, -1, 'Missing ' + label(k) + ' at ' + d.room + ' · ' + log)
      return '#' + (i + 1)
    }
    return {
      d,
      send,
      route,
      slot,
      get log() {
        return log
      },
    }
  }
  const a = pilot(),
    b = pilot(),
    c = pilot()
  const supply = [27, 14, 5, 22, 17]
  const ground = () => g.world.floor[1]
  function collect(k) {
    // Walk to the closest available part. This guide knows where they start.
    const candidates = rooms.filter((r) => r.id < 304 && g.world.floor[r.id].includes(k))
    const best = candidates
      .map((r) => ({ id: r.id, n: shortest(a.d.room, r.id, (i) => g.exits(i))?.length ?? Infinity }))
      .sort((x, y) => x.n - y.n)[0]
    assert.ok(best && Number.isFinite(best.n))
    a.route(best.id)
    a.send('take ' + label(k))
  }
  function grow(k) {
    assert.equal(a.d.room, 1)
    assert.equal(c.d.room, 1)
    const n = ground().length
    assert.ok(n < 6)
    const generator = supply[k]
    while (c.d.timers[generator] > 1) c.send('wave')
    c.send('press ' + c.slot(generator))
    assert.equal(ground()[n], k, c.log)
    a.send('take #' + (n + 1))
    supplied++
  }
  // Each recursive step consumes its two children. Stow the left result on
  // the floor only if carrying it would leave too little room for its sibling.
  function craft(k, raw) {
    const bag = a.d.bag,
      len = bag.length
    if (k < 5) raw(k)
    else {
      const [x, y] = objects[k].components
      craft(x, raw)
      const store = bag.length + objects[y].tier > 6
      const pos = ground().length
      if (store) {
        assert.equal(a.d.room, 1)
        a.send('drop #' + bag.length)
        stores++
        assert.equal(ground()[pos], x)
      }
      craft(y, raw)
      if (store) a.send('take #' + (pos + 1))
      assert.equal(bag.length, len + 2)
      a.send('attach #' + (len + 1) + ' to #' + (len + 2))
    }
    assert.equal(bag.length, len + 1)
    assert.equal(bag[len], k, 'Expected ' + label(k) + ', got ' + a.log)
  }
  function pass(source, dest, k) {
    assert.equal(source.d.room, dest.d.room)
    source.send('give ' + source.slot(k) + ' to ' + dest.d.name)
    assert.equal(dest.d.bag.at(-1), k, source.log)
  }
  for (const k of supply) {
    craft(k, collect)
    a.route(1)
    pass(a, c, k)
  }
  assert.deepEqual(c.d.bag, supply)
  for (const k of [68, 32, 38]) {
    craft(k, grow)
    pass(a, b, k)
  }
  assert.ok(stores > 0)
  craft(19, grow)
  a.route(299)
  a.send('aim sepper at wall')
  assert.equal(g.exits(299).E, 304)
  a.send('drop sepper')
  a.route(1)
  for (const k of [40, 16, 10, 1]) craft(k, grow)
  a.route(293)
  a.send('lift coil')
  tick(20000)
  assert.equal(a.d.room, 340)
  a.route(343)
  for (const k of [1, 10, 16, 40]) a.send('feed ' + a.slot(k))
  a.route(345)
  a.send('press console')
  assert.ok(g.world.coils)
  a.route(340)
  a.send('lift city')
  tick(20000)
  a.route(1)
  for (const k of [29, 6, 4]) craft(k, grow)
  pass(b, a, 38)
  for (const [room, k] of [
    [251, 38],
    [284, 129],
    [137, 130],
  ]) {
    a.route(room)
    a.send('feed ' + a.slot(k))
  }
  assert.ok(a.d.bag.includes(128))
  a.route(290)
  a.send('feed wigglesnort')
  a.send('board')
  a.send('feed snarp')
  a.send('south')
  assert.equal(a.d.room, 330)
  a.route(320)
  a.send('feed gwamp')
  a.route(322)
  for (const n of ['blue', 'green', 'purple', 'red', 'yellow']) a.send('press ' + n)
  a.route(321)
  a.send('press console')
  assert.ok(g.world.lab)
  a.route(330)
  a.send('board')
  a.send('feed frakkle')
  a.send('south')
  a.route(340)
  a.send('lift city')
  tick(20000)
  a.route(1)
  pass(b, a, 68)
  for (const r of rooms.filter((r) => r.stone !== undefined)) {
    b.route(r.id)
    b.send('read monolith')
  }
  for (const id of [104, 109, 113, 116]) {
    b.route(id)
    b.send('hum')
    for (let j = 0; j < 16; j++) tick(900)
  }
  b.route(238)
  b.send('aim zarkon at roots')
  b.send('take oolgorboid')
  b.send('drop zarkon')
  assert.deepEqual(b.d.bag, [117])
  a.route(286)
  for (let j = 0; g.world.gwirg.at !== 286 && j < 32; j++) tick(5000)
  a.send('take gwirg')
  assert.deepEqual(a.d.bag, [116])
  for (const [i, p] of [a, b, c].entries()) {
    p.route(310 + i)
    for (let j = 0; j < 3; j++) p.send('dance')
  }
  assert.ok(g.world.sparks)
  a.route(301)
  b.route(301)
  c.route(302)
  a.send('aim gwirg up')
  b.send('up')
  a.route(318)
  b.route(319)
  c.send('think green')
  c.send('think green')
  a.send('press panel')
  assert.equal(b.d.room, 352, a.log)
  b.send(solve(b.d.notes.map((n) => n.text)))
  assert.equal(b.d.wins, 1)
  assert.equal(b.d.room, 1)
  assert.equal(maxHeld, 6)
  assert.ok(g.world.floor.every((row) => row.length <= 6))
  t.diagnostic(
    turns +
      ' commands · ' +
      supplied +
      ' parts generated · ' +
      stores +
      ' intermediate drops · ' +
      new Set([...a.d.seen, ...b.d.seen, ...c.d.seen]).size +
      ' rooms visited',
  )
  db.close()
})
