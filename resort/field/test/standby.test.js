import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { concourse } from '../standby.js'

function board(game, key) {
  const mail = []
  const p = game.join((m) => mail.push(structuredClone(m)), key)
  const view = () => mail.findLast((m) => m.t === 'ticket')
  const cmd = (text) => game.receive(p, { t: 'cmd', text, token: p.token })
  const change = (op) => game.receive(p, { t: 'ticket', op, token: p.token })
  const arrive = (id) => {
    game.enter(p, id)
    game.pack(p)
    game.flush()
  }
  function follow() {
    const via = []
    while (view().dir) {
      const { room, dir } = view()
      const next = game.layout(room).roads[dir]?.id
      assert(concourse(next), room + ' ' + dir + ' must be a public street')
      assert.equal(view().k, undefined)
      assert.equal(view().pair, undefined)
      assert(!via.includes(room), 'no loops')
      via.push(room)
      cmd(dir)
      assert.equal(p.d.room, next)
      assert.equal(view().room, next)
    }
    return via
  }
  return { p, mail, view, cmd, change, arrive, follow }
}

test('a pass guides a real combination, then a private clue, map and chorus', () => {
  const db = new DatabaseSync(':memory:')
  const g = new Game(db)
  const { p, view, change, cmd, follow } = board(g)
  assert.deepEqual(view(), { t: 'ticket', room: 1, goal: 'gate', mode: 'parts', dir: 'W', stamps: [] })
  assert.deepEqual(follow(), [1, 286, 291])
  assert.equal(view().k, 0)
  cmd('take 1')
  assert.equal(view().goal, 'button')
  assert.equal(view().dir, 'S')
  cmd('press 1')
  assert.equal(view().goal, 'match')
  assert.deepEqual(follow(), [290, 289])
  assert.equal(view().k, 3)
  cmd('take 1')
  assert.equal(view().goal, 'fit')
  assert.deepEqual(p.d.learned, [])
  cmd('combine #1 #2')
  assert.deepEqual(p.d.learned, [11])
  assert.deepEqual(p.d.bag, [11])
  assert.equal(view().goal, 'think')
  const witness = board(g)
  witness.change('hide')
  witness.arrive(285)
  witness.mail.length = 0
  cmd('think #1')
  assert.equal(view().goal, 'file')
  assert.deepEqual(view().stamps, ['tower'])
  assert.equal(p.d.notes[0].title, 'rhubarb')
  assert(!JSON.stringify(witness.mail).includes(p.d.notes[0].text))
  assert(!witness.mail.some((m) => m.t === 'ticket'))
  change('chart')
  follow()
  assert.equal(p.d.room, 294)
  cmd('read map')
  assert.deepEqual(view().stamps, ['tower', 'chart'])
  change('voices')
  follow()
  assert.equal(p.d.room, 303)
  cmd('listen')
  assert.deepEqual(view().stamps, ['tower', 'chart', 'voices'])
  change('hide')
  g.leave(p)
  const resumed = board(new Game(db), p.key)
  assert.equal(resumed.view().mode, null)
  assert.equal(resumed.mail.findLast((m) => m.t === 'pack').notes[0].vision, 'tower')
  assert.deepEqual(resumed.view().stamps, view().stamps)
  assert.deepEqual(
    resumed.p.d.notes.map((n) => n.title),
    ['rhubarb', 'City survey', 'Hall of Voices'],
  )
  resumed.change('parts')
  resumed.follow()
  assert.equal(resumed.view().k, 1, 'the second lead should find a different device')
  db.close()
})

test('city floors change under two pilots and a missing pair has another solution', () => {
  const g = new Game(new DatabaseSync(':memory:'))
  const a = board(g),
    b = board(g)
  a.follow()
  b.arrive(290)
  b.cmd('take 1')
  assert.equal(a.view().goal, 'seek')
  assert.equal(a.view().dir, 'N')
  b.arrive(300)
  b.cmd('take 1')
  assert.deepEqual(b.p.d.bag, [0, 0])
  a.follow()
  assert.equal(a.view().k, 1)
  a.cmd('take 1')
  a.follow()
  assert.equal(a.view().k, 4)
  a.cmd('take 1')
  assert.equal(a.view().goal, 'fit')
  a.cmd('combine 1 2')
  assert.deepEqual(a.p.d.bag, [8])
  a.cmd('think 1')
  assert.deepEqual(a.view().stamps, ['coils'])
  a.change('parts')
  a.cmd('think 1')
  assert.deepEqual(a.view().stamps, ['coils'])
})

test('the pass follows the actual floor and leaves full hands and the wilderness alone', () => {
  const g = new Game(new DatabaseSync(':memory:'))
  const { p, view, change, arrive, follow, cmd, mail } = board(g)
  p.d.bag = [2, 2, 2, 2, 2, 2]
  arrive(290)
  assert.equal(view().goal, 'full')
  cmd('drop 1')
  assert.equal(view().goal, 'take')
  cmd('take 1')
  assert.equal(view().goal, 'button')
  arrive(289)
  assert.equal(view().goal, 'full')
  assert.deepEqual(p.d.bag, [2, 2, 2, 2, 2, 0])
  arrive(2)
  assert.deepEqual(view(), { t: 'ticket', mode: 'parts', stamps: [] })
  mail.length = 0
  arrive(55)
  assert(!mail.some((m) => m.t === 'ticket'))
  change('voices')
  assert.deepEqual(view(), { t: 'ticket', mode: 'voices', stamps: [] })
  arrive(304)
  assert(!view().dir)
  arrive(1)
  p.d.bag = []
  for (const [key] of Object.entries(g.world.floor)) if (concourse(+key)) g.world.floor[key] = []
  const empty = JSON.stringify(g.world.floor)
  change('parts')
  assert.equal(view().goal, 'voices')
  follow()
  assert.equal(p.d.room, 303)
  cmd('listen')
  assert.deepEqual(view().stamps, ['voices'])
  assert.equal(JSON.stringify(g.world.floor), empty)
  change('parts')
  assert.equal(view().goal, 'edge')
  follow()
  assert.equal(view().goal, 'scout')
  for (const [id, out, next, back] of [
    [285, 'S', 0, 'N'],
    [287, 'N', 2, 'S'],
    [288, 'W', 3, 'E'],
  ]) {
    arrive(id)
    assert.equal(view().goal, 'scout')
    assert.equal(view().out, out)
    cmd(out)
    assert.equal(p.d.room, next)
    assert.deepEqual(view(), { t: 'ticket', mode: 'parts', stamps: ['voices'] })
    cmd(back)
    assert.equal(p.d.room, id)
  }
  assert.equal(JSON.stringify(g.world.floor), empty)
  // Back in town, a real haul matters more than another trip outside.
  p.d.bag = [0, 3]
  g.pack(p)
  assert.equal(view().goal, 'fit')
  cmd('combine 1 2')
  assert.equal(view().goal, 'think')
  cmd('think 1')
  assert.deepEqual(view().stamps, ['voices', 'tower'])
})

test('veterans opt in explicitly. Pass choices never spend a turn or mint a stamp', () => {
  const g = new Game(new DatabaseSync(':memory:'))
  const veteran = board(g)
  delete veteran.p.d.ticket
  veteran.p.d.bag = [11]
  veteran.p.d.wins = 3
  g.leave(veteran.p)
  const { p, mail, view, change } = board(g, veteran.p.key)
  assert.equal(view(), undefined)
  const { d } = p
  const before = structuredClone(d)
  for (const op of ['file', 'tower', { mode: 'parts' }, null, 1]) change(op)
  g.receive(p, { t: 'ticket', token: p.token - 1, op: 'parts' })
  assert.equal(view(), undefined)
  change('parts')
  assert.equal(view().goal, 'think')
  assert.deepEqual(view().stamps, [])
  mail.length = 0
  g.pack(p)
  g.touch(290)
  g.flush()
  assert.equal(view(), undefined)
  g.receive(p, { t: 'resync' })
  assert.equal(view().goal, 'think')
  change('hide')
  const { ticket, ...after } = d
  assert.equal(ticket.mode, null)
  assert.deepEqual(after, before)
})
