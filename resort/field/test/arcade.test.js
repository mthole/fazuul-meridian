import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { courtSequence } from '../sites.js'
import { spots, wins, traps, score, syllables } from '../public/arcade.js'
import { walkingRoute } from '../public/routes.js'
import { rooms } from '../catalog.js'

test('walk planning uses real street distances and skips the transporter and sealed walls', () => {
  const seen = rooms.map((r) => ({ ...r, exits: { ...r.exits } }))
  const start = rooms[0]
  const known = seen.filter((n) => [7, 8, 0, 285, 289, 290, 291, 286, 1].includes(n.id))
  const result = walkingRoute(known, start, 1)
  assert.deepEqual(result.dirs, ['N', 'E', 'N', 'N', 'N', 'E'])
  assert.equal(walkingRoute(known, rooms[7], 1), null)
  assert.equal(walkingRoute(known, rooms[1], 7), null)
  assert.equal(result.distance, 182)
  assert.equal(walkingRoute(seen, rooms[1], 330), null)
  assert.equal(walkingRoute(seen, rooms[346], 351), null)
  assert.equal(walkingRoute(seen, { ...rooms[299], roads: { N: rooms[299].roads.N } }, 304), null)
  assert.deepEqual(walkingRoute(seen, rooms[299], 304).dirs, ['E'])
})
test('42-hop court schedule, move history, opportunities and traps', () => {
  assert.equal(spots.length, 7)
  assert.equal(wins.length, 16)
  assert.equal(score([6, 0, 1]), 'win')
  assert.equal(score([1, 0, 6]), 'win')
  assert.notEqual(score([2, 3, 4]), 'win')
  assert.equal(traps.length, 8)
  for (const n of wins) {
    assert.equal(score(n), 'win')
    assert.ok(!traps.some((pair) => pair.join() === n.slice(-2).join()))
  }
  for (const n of traps) assert.equal(score(n), 'trap')
  for (let j = 0; j < 50; j++) {
    const run = courtSequence()
    assert.equal(run.length, 42)
    for (let i = 0; i < 42; i++) {
      assert.ok(!run.slice(Math.max(i - 2, 0), i).includes(run[i]))
      if (i % 14 === 13) assert.equal(score(run.slice(0, i + 1)), 'win')
    }
  }
})
test('two visitors see the same games, with one prize on a correct action', () => {
  const db = new DatabaseSync(':memory:')
  let time = 100000
  const g = new Game(db, () => time)
  let board
  const a = g.join(() => {}),
    b = g.join((m) => {
      if (m.t === 'room') board = structuredClone(m.device)
    })
  const say = (p, text) => g.receive(p, { t: 'cmd', text })
  for (const p of [a, b]) g.enter(p, 291)
  say(a, 'word')
  assert.equal(g.world.games.word, undefined)
  a.d.bag = [2]
  say(a, 'drop mongoo in hole')
  assert.deepEqual(a.d.bag, [])
  const word = g.world.games.word.answer
  assert.ok(word.length >= 4 && word.length <= 10)
  for (let i = 0; i < word.length; i += 2) assert.ok(syllables.includes(word.slice(i, i + 2)))
  say(b, 'yell ' + word.substring(0, 2))
  assert.ok(board.detail.startsWith(word[0] + ' ' + word[1]))
  say(a, 'yell ' + word)
  assert.deepEqual(a.d.bag, [59])
  for (const p of [a, b]) g.enter(p, 298)
  say(b, 'ball')
  assert.equal(g.world.games.ball, undefined)
  b.d.bag = [0]
  say(b, 'feed #1')
  assert.equal(board.court.count, 1)
  for (let i = 1; i < 14; i++) {
    time += 7000
    g.tick()
  }
  assert.equal(board.court.count, 14)
  assert.equal(score(board.court.history), 'win')
  say(b, 'slap foon-ball')
  say(a, 'slap foon-ball')
  assert.deepEqual(b.d.bag, [55])
  assert.deepEqual(a.d.bag, [59])
  a.d.bag.push(0)
  say(a, 'ball')
  g.world.games.ball.history = [...traps[0]]
  say(b, 'slap')
  assert.ok(!g.world.games.ball)
  b.d.bag.push(0)
  say(b, 'ball')
  for (let i = 0; i < 42; i++) {
    time += 7000
    g.tick()
  }
  assert.ok(!g.world.games.ball)
  db.close()
})
