import { solve } from './solve.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import {
  physicalJungle,
  initialFloor,
  objects,
  items,
  rooms,
  pair,
  combinations,
  shortest,
} from '../catalog.js'
import { readFileSync } from 'node:fs'
import { cardinal } from '../public/layout.js'
function island() {
  let clock = 12000
  const db = new DatabaseSync(':memory:'),
    game = new Game(db, () => clock)
  function visitor(key) {
    const events = [],
      p = game.join((m) => events.push(structuredClone(m)), key)
    return Object.assign(p, {
      events,
      event: (t) => events.findLast((e) => e.t === t),
      say: (text) => game.receive(p, { t: 'cmd', text }),
      at: (n) => {
        game.enter(p, n)
        game.flush()
      },
    })
  }
  return {
    db,
    game,
    visitor,
    tick: (ms) => {
      clock += ms
      game.tick()
    },
  }
}
test('supplied table counts, route consistency and the one-way wall seam', () => {
  assert.equal(rooms.length, 353)
  assert.equal(rooms.filter((r) => r.mapped).length, 353)
  const baseline = JSON.parse(readFileSync(new URL('../../../data/majorbbs.json', import.meta.url), 'utf8'))
  assert.equal(rooms.flatMap((r) => Object.keys(r.exits)).length, physicalJungle ? 970 : 1274)
  assert.equal(rooms.slice(12, 285).flatMap((r) => Object.keys(r.exits)).length, physicalJungle ? 773 : 1077)
  assert.equal(
    rooms.slice(0, 285).flatMap((r) => Object.values(r.exits).filter((n) => n === r.id)).length,
    physicalJungle ? 0 : 72,
  )
  assert.equal(initialFloor().flat().length, 173)
  assert.equal(objects.length, 154)
  assert.equal(combinations.size, 60)
  for (const r of rooms) {
    if (r.id < 304) assert.ok(shortest(1, r.id))
    if (r.id < 285) assert.ok(shortest(r.id, 1))
    if (!physicalJungle || r.id === 1 || r.id >= 285)
      for (const d of Object.keys(cardinal))
        assert.equal(r.exits[d] ?? null, baseline.rooms[r.id].exits[d], r.id + ' ' + d)
    assert.equal(r.message, baseline.rooms[r.id].message)
    assert.deepEqual(
      r.props,
      baseline.rooms[r.id].objects.filter((k) => k >= 69 && k !== 116 && k !== 117),
    )
  }
})
test('all sixty assemblies and splits in either order, including gaps and repeated names', () => {
  const { visitor } = island(),
    p = visitor()
  for (const [pair, k] of combinations) {
    const [a, b] = objects[k].components
    assert.equal(objects[a].tier, objects[b].tier)
    assert.equal(objects[a].tier + 1, objects[k].tier)
    for (const bag of [
      [a, b],
      [b, a],
    ]) {
      p.d.bag = bag
      p.say('attach #1 to #2')
      assert.deepEqual(p.d.bag, [k])
      p.say('split #1')
      assert.deepEqual(p.d.bag, [a, b])
    }
  }
  assert.equal(p.d.learned.length, 60)
  assert.equal(items[32].name, items[38].name)
})
test('real walk from a blank pack, floor contention, shared generation, handoff, reconnect', () => {
  const { game, visitor } = island(),
    a = visitor(),
    b = visitor()
  for (const p of [a, b])
    for (const s of [
      'west',
      's',
      'south',
      'get gwingus',
      's',
      'w',
      'get snuge',
      's',
      'w',
      'w',
      'take wigglesnort',
    ])
      p.say(s)
  assert.equal(a.d.room, 7)
  assert.deepEqual(a.d.bag, [0, 3, 4])
  assert.deepEqual(b.d.bag, [])
  a.say('attach the snuge to the wigglesnort')
  a.say('press button on dampish')
  b.say('get mongoo')
  a.say('get mongoo')
  assert.deepEqual(b.d.bag, [2])
  assert.deepEqual(a.d.bag, [0, 5])
  b.say('give mongoo to ' + a.d.name)
  game.leave(a)
  const back = visitor(a.key)
  assert.equal(back.d.room, 7)
  assert.deepEqual(back.d.bag, [0, 5, 2])
  assert.deepEqual(back.d.learned, [5])
})
test('six slots per person and per floor, inventory snapshots protect stale taps', () => {
  const { visitor, game } = island(),
    p = visitor()
  p.d.bag = [0, 1, 2, 3, 4, 5]
  p.say('split #6')
  assert.equal(p.d.bag.length, 6)
  p.say('drop all')
  assert.equal(game.world.floor[1].length, 6)
  p.d.bag = [14]
  p.say('push #1')
  p.say('drop #1')
  assert.deepEqual(p.d.bag, [14])
  game.receive(p, { t: 'cmd', text: 'take #1', floor: [0] })
  assert.deepEqual(p.d.bag, [14])
  p.say('take #1')
  assert.deepEqual(p.d.bag, [14, 0])
  game.receive(p, { t: 'cmd', text: 'drop #1', bag: [0] })
  assert.deepEqual(p.d.bag, [14, 0])
})
test('near, distant, private and invisible visitors', () => {
  const { visitor, game, tick } = island(),
    a = visitor(),
    b = visitor(),
    c = visitor()
  b.say('west')
  c.at(291)
  a.say('say hello')
  assert.equal(b.event('line').kind, 'distant')
  assert.notEqual(c.event('line').text, 'hello')
  tick(420)
  a.say('yell hello')
  assert.equal(c.event('line').text, 'hello')
  c.at(1)
  tick(420)
  a.say('whisper secret to ' + c.d.name)
  assert.equal(c.event('line').text, 'secret')
  assert.notEqual(b.event('line').text, 'secret')
  a.d.bag = [62]
  a.say('press #1')
  assert.equal(c.event('frame').visitors.length, 1)
  c.d.bag = [42]
  tick(2000)
  assert.equal(c.event('frame').visitors.length, 2)
  a.say('press #1')
  assert.ok(!a.d.timers[62])
})
test('a trip through the ozone wall, transporter, machine slots and shared lift', () => {
  const { game, visitor, tick } = island(),
    p = visitor(),
    u = visitor()
  p.at(299)
  p.d.bag = [19, 20, 4, 29, 6, 2]
  p.say('e')
  assert.equal(p.d.room, 299)
  p.say('aim sepper at wall')
  p.say('e')
  assert.equal(p.d.room, 304)
  p.say('west')
  p.say('aim palt at wall')
  assert.equal(game.exits(299).E, undefined)
  p.at(290)
  p.say('put wigglesnort in slot')
  p.say('board')
  p.say('feed snarp')
  p.say('s')
  assert.equal(p.d.room, 330)
  p.say('west')
  p.say('north')
  p.say('feed mongoo')
  assert.ok(p.d.bag.includes(18))
  p.at(330)
  p.say('board')
  p.say('feed frakkle')
  p.say('south')
  assert.equal(p.d.room, 346)
  p.at(293)
  u.at(293)
  p.say('lift lower')
  u.say('lift join')
  tick(20000)
  assert.equal(p.d.room, 335)
  assert.equal(u.d.room, 335)
})
test('three visitors coordinate systems and transfer, wrong address allows recovery', () => {
  const { visitor, game, tick } = island(),
    a = visitor(),
    b = visitor(),
    c = visitor()
  const send = (p, ...cmds) => cmds.forEach((x) => p.say(x)),
    w = game.world
  a.at(301)
  a.say('up')
  assert.equal(a.d.room, 301)
  a.at(286)
  a.d.bag = [68]
  a.say('get gwirg')
  assert.deepEqual(a.d.bag, [116])
  a.at(301)
  a.say('aim gwirg up')
  assert.equal(a.d.room, 316)
  b.at(301)
  b.say('up')
  assert.equal(b.d.room, 316)
  a.at(251)
  a.d.bag = [38]
  a.say('feed #1')
  a.at(284)
  a.say('feed #1')
  a.at(137)
  a.say('feed #1')
  assert.deepEqual(a.d.bag, [128])
  a.at(320)
  send(a, 'feed gwamp', 'south', 'east', 'press red')
  assert.equal(w.globes, 0)
  send(a, ...['blue', 'green', 'purple', 'red', 'yellow'].map((k) => 'press ' + k), 'north', 'press console')
  assert.ok(w.lab)
  b.at(343)
  b.d.bag = [1, 10, 16, 40]
  send(b, 'feed #1', 'feed #1', 'feed #1', 'feed #1', 'north', 'west', 'press console')
  assert.ok(w.coils)
  ;[a, b, c].forEach((p, i) => {
    p.at(310 + i)
    send(p, 'dance', 'dance', 'dance')
  })
  assert.equal(w.sparks, true)
  a.at(318)
  b.at(238)
  b.d.bag = [32]
  send(b, 'aim zarkon at roots', 'get oolgorboid', 'drop #1')
  assert.deepEqual(b.d.bag, [117])
  b.at(319)
  c.at(302)
  send(c, 'think green', 'think green')
  tick(10001)
  a.say('press panel')
  assert.equal(b.d.room, 319)
  c.say('think green')
  a.say('press panel')
  assert.equal(b.d.room, 352)
  assert.equal(JSON.stringify(b.event('room')).includes(w.address.join(' ')), false)
  b.say('0 0 0')
  assert.equal(b.d.room, 352)
  b.say(w.address.join(' '))
  assert.equal(b.d.room, 1)
  assert.equal(b.d.wins, 1)
  assert.equal(game.load(b.key).wins, 1)
  assert.equal(w.freed, false)
})
test('word game prizes, ring inscriptions, clue and wall-box session state', () => {
  const { game, visitor, tick } = island(),
    a = visitor()
  a.at(291)
  a.d.bag = [2]
  a.say('word')
  a.say('yell ' + game.world.games.word.answer)
  assert.deepEqual(a.d.bag, [59])
  a.say('crack flungoon')
  assert.ok([2, 5, 12].includes(a.d.crackers))
  for (const r of rooms.filter((r) => r.stone !== undefined).sort((x, y) => x.stone - y.stone)) {
    a.at(r.id)
    a.say('read monolith')
  }
  for (const id of [104, 109, 113, 116]) {
    a.at(id)
    a.say('hum')
    for (let j = 0; j < 16; j++) tick(900)
  }
  assert.equal(solve(a.d.notes.map((n) => n.text)), game.world.address.join(' '))
  a.at(193)
  a.say('touch orb')
  a.at(349)
  a.say('open box')
  assert.deepEqual(a.d.bag, [61])
  a.say('teleport 318')
  assert.equal(a.d.room, 349)
  a.say('teleport 7')
  assert.equal(a.d.room, 7)
})
test('the passenger can call back, compare readings and return safely without a win', () => {
  const { game, visitor } = island(),
    a = visitor(),
    b = visitor()
  a.at(318)
  b.at(352)
  b.d.bag = [117]
  game.world.freed = true
  b.say('say Are you still there?')
  assert.equal(a.event('line').text, 'Are you still there?')
  a.say('speak Loud and clear.')
  assert.equal(b.event('line').text, 'Loud and clear.')
  b.say('drop all')
  assert.deepEqual(b.d.bag, [117])
  assert.equal(game.world.floor[352].length, 0)
  b.say('return to port')
  assert.equal(b.d.room, 1)
  assert.deepEqual(b.d.bag, [117])
  assert.equal(b.d.wins, 0)
  // Also recover older saves in which a traveler could drop their only part.
  b.at(352)
  game.world.floor[352].push(b.d.bag.pop())
  b.say('return to port')
  assert.deepEqual(game.load(b.key).bag, [117])
  assert.equal(game.world.floor[352].length, 0)
  assert.equal(game.world.winners.length, 0)
  assert.ok(game.world.freed)
})
test('terminal spellings in the supplied field notes work for parts, buildings and the carrier', () => {
  const { game, visitor } = island(),
    p = visitor()
  p.at(285)
  p.say('grasp the snuge')
  p.at(7)
  p.say('snatch the wigglesnort')
  p.say('stick the snuge onto the wigglesnort')
  assert.deepEqual(p.d.bag, [5])
  p.say('flip the button on the dampish')
  assert.ok(game.world.floor[7].includes(2))
  p.say('pull the dampish apart')
  assert.deepEqual([...p.d.bag].sort(), [3, 4])
  p.at(290)
  p.say('put wigglesnort into the slot')
  assert.equal(game.world.ship, 290)
  p.at(286)
  p.d.bag = [68]
  p.say('catch gwirg')
  assert.deepEqual(p.d.bag, [116])
  p.at(301)
  p.say('direct the gwirg up')
  assert.equal(p.d.room, 316)
  p.at(318)
  p.say('push the button on the panel')
  assert.match(p.event('line').text, /four channels/)
})
test('Inscribed verse and digits stay in the notebook even after a long expedition', () => {
  const { game, visitor } = island(),
    p = visitor()
  for (const r of rooms.filter((r) => r.stone !== undefined)) {
    p.at(r.id)
    p.say('read monolith')
  }
  for (let i = 0; i < 200; i++) game.note(p, 'Notes from a long walk', String(i))
  assert.equal(p.d.notes.length, 120)
  assert.equal(p.d.notes.filter((n) => n.title.startsWith('Marker ')).length, 9)
})
test('motion token and speed limits prevent crossing rooms from outdated frames', () => {
  const { game, visitor } = island(),
    p = visitor(),
    old = p.token
  p.say('west')
  const start = p.d.x
  game.receive(p, { t: 'move', token: old, x: 0, z: 0, angle: 0 })
  game.receive(p, { t: 'move', token: p.token, x: 8, z: 8, angle: 0 })
  assert.equal(p.d.x, start)
  game.receive(p, { t: 'move', token: p.token, x: NaN, z: 0, angle: 0 })
  assert.equal(p.d.x, start)
})
test('a reconnect can supersede its stale socket, but an independent tab creates another guest', () => {
  const { game, visitor } = island()
  const a = visitor(),
    b = visitor()
  a.say('w')
  b.say('w')
  assert.ok(Math.hypot(a.d.x - b.d.x, a.d.z - b.d.z) > 1)
  a.d.bag = [2]
  let retired = false
  a.retire = () => (retired = true)
  const wrong = game.join(() => {}, b.key, a.id)
  assert.notEqual(wrong.key, a.key)
  assert.notEqual(wrong.key, b.key)
  assert.ok(!retired)
  const fresh = game.join(() => {}, a.key, a.id)
  assert.ok(retired)
  assert.equal(fresh.key, a.key)
  assert.deepEqual(fresh.d.bag, [2])
  assert.equal(fresh.d.room, 286)
  game.leave(a)
  assert.ok(game.people.has(fresh.id))
})

test('a sustained note stops on departure and reaches only people at the statue', () => {
  const { visitor, tick } = island(),
    p = visitor(),
    q = visitor(),
    s = visitor()
  p.at(104)
  p.say('hum')
  p.at(1)
  tick(900)
  assert.equal(p.song, undefined)
  q.at(104)
  p.at(104)
  p.say('hum')
  for (let i = 0; i < 16; i++) tick(900)
  assert.equal(p.event('pack').humming, false)
  assert.equal(p.d.notes.length, 1)
  assert.deepEqual(p.d.notes, q.d.notes)
  assert.equal(q.event('pack').notes.length, 1)
  assert.deepEqual(s.d.notes, [])
})
test('prototype saves upgrade only previously found markers without resetting a pack', () => {
  const { game, db, visitor } = island(),
    p = visitor()
  p.d.notes = [
    { room: 214, title: 'Marker 1 / 9', text: 'Axis I · cut 1 · 3' },
    { room: 2, title: 'Notes', text: 'Personal' },
  ]
  p.d.bag = [24, 33]
  game.world.address = ['old']
  game.save()
  const newer = new Game(db),
    q = newer.join(() => {}, p.key)
  assert.equal(q.d.notes.length, 2)
  assert.match(q.d.notes[0].text, /COORDINATE/)
  assert.equal(q.d.notes[1].text, 'Personal')
  assert.deepEqual(q.d.bag, [24, 33])
  assert.deepEqual(
    newer.world.address.map((n) => n.length),
    [4, 3, 4],
  )
})
