import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { posts, removePost } from '../commons.js'
import { canSign, waystones, cooling } from '../public/waybook.js'

function scene(t) {
  let now = 120000
  const db = new DatabaseSync(':memory:')
  t.after(() => db.close())
  let game = new Game(db, () => now)
  function join(name, key, previous) {
    const messages = []
    const p = game.join((m) => messages.push(structuredClone(m)), key, previous, name)
    const submit = (t, m) => game.receive(p, { t, room: p.d.room, token: p.token, ...m })
    return Object.assign(p, {
      messages,
      submit,
      room: () => messages.findLast((m) => m.t === 'room'),
      calls: () => messages.findLast((m) => m.t === 'online').calls || [],
      sign: (text, previous = '') => submit('book', { op: 'sign', text, previous }),
      sendCrew: (op, m) => submit('crew', { op, ...m }),
      play: (text) => submit('cmd', { text }),
      at(id) {
        game.enter(p, id)
        game.flush()
      },
    })
  }
  return {
    game,
    db,
    join,
    later(ms) {
      now += ms
      game.tick()
    },
    reboot() {
      game.save()
      game = new Game(db, () => now)
      return game
    },
  }
}

test('an older island displays its real departures and keeps the same pack, clues and address', (t) => {
  const { game, join, reboot } = scene(t)
  const first = join('Cass')
  game.world.winners = [{ name: 'Nova', when: 909, other: 'omitted' }]
  first.d.bag.push(0, 2)
  first.d.notes.push({ title: 'Cloud', room: 1, text: 'A pale trail.' })
  const before = game.world.address.slice()
  const next = reboot()
  const p = join('', first.key)
  assert.deepEqual(p.room().book, { entries: [], muted: 0, departures: [{ name: 'Nova', when: 909 }] })
  assert.deepEqual(p.d.bag, [0, 2])
  assert.deepEqual(p.d.notes, first.d.notes)
  assert.deepEqual(next.world.address, before)
  p.at(286)
  assert.equal(p.room().book, undefined)
  assert(!JSON.stringify(p.messages.filter((m) => m.t === 'district')).includes('Nova'))
})

test('the book is signed server-side, local, bounded, editable and independent of possessions or timed effects', (t) => {
  const { game, join, later, reboot } = scene(t)
  const a = join('Cass'),
    b = join('Io 7')
  a.d.bag.push(3)
  a.d.timers[3] = 8
  a.submit('book', {
    op: 'sign',
    text: '\nThe\u202eroof   is  warm. \u0000',
    name: 'Impostor',
    color: 9,
    previous: '',
  })
  const mine = a.room().book.entries[0]
  assert.equal(mine.text, 'The roof is warm.')
  assert.equal(mine.name, 'Cass')
  assert.equal(mine.color, a.d.color)
  assert.equal(mine.mine, true)
  assert.equal(b.room().book.entries[0].mine, false)
  assert(!JSON.stringify(b.messages).includes(a.key))
  assert(!JSON.stringify(b.messages).includes(a.d.signature))
  assert(!JSON.stringify(posts(game)).includes(a.d.signature))
  assert.equal(a.d.timers[3], 8)
  assert.deepEqual(a.d.bag, [3])
  a.sign('instant replacement', mine.id)
  b.submit('book', { op: 'erase', id: mine.id })
  assert.equal(posts(game)[0].text, mine.text)
  later(5200)
  a.sign('stale')
  a.sign('x'.repeat(121), mine.id)
  a.sign('  ', mine.id)
  a.submit('book', { op: 'sign', room: 7, previous: '', text: 'remote' })
  a.submit('book', { op: 'sign', token: 0, previous: mine.id, text: 'stale' })
  assert.equal(posts(game)[0].text, mine.text)
  a.sign('Look up at dusk.', mine.id)
  assert.equal(posts(game).length, 1)
  assert(!removePost(game, mine.id))
  const next = reboot()
  const back = join('', a.key)
  const updated = back.room().book.entries[0]
  assert.equal(updated.text, 'Look up at dusk.')
  assert.equal(updated.mine, true)
  back.submit('book', { op: 'erase', id: updated.id })
  assert.equal(posts(next).length, 0)
})

test('etchings on a separate plate survive a visit, never enter a notebook or a district, and can be hidden', (t) => {
  const { game, join, later, reboot } = scene(t)
  const a = join('Cass'),
    b = join('Poppy')
  assert.equal(waystones.length, 15)
  assert.equal(new Set(waystones).size, 15)
  for (const id of waystones) {
    assert(canSign(id))
    a.at(id)
    const notes = structuredClone(a.d.notes)
    a.sign('Anonymous? No. Signed by Cass.')
    assert.equal(a.room().book.entries.length, 1)
    assert.deepEqual(a.d.notes, notes)
    later(6000)
  }
  assert(!JSON.stringify(b.messages).includes('Signed by Cass'))
  b.at(214)
  const first = b.room().book.entries[0]
  b.submit('book', { op: 'hide', id: first.id })
  assert.equal(b.room().book.entries.length, 0)
  assert.equal(b.room().book.muted, 1)
  b.at(286)
  b.sign('No plate')
  assert(!posts(game).some((m) => m.room === 286))
  b.at(262)
  assert.equal(b.room().book.entries.length, 0)
  const next = reboot()
  const reader = join('', b.key)
  assert.equal(reader.room().book.muted, 1)
  reader.submit('book', { op: 'show' })
  assert.equal(reader.room().book.entries.length, 1)
  assert(removePost(next, reader.room().book.entries[0].id))
  assert.deepEqual(reader.room().book.entries, [])
  assert.equal(posts(next).length, 14)
})
test('old entries roll off, no extra room or map data travels outside the site', (t) => {
  const { join, game } = scene(t)
  for (let i = 0; i < 25; i++) {
    const p = join('Echo' + i)
    p.sign('Guest ' + i)
    p.at(7)
    p.d.lastSigned = 0
    p.sign('X'.repeat(65))
    assert(!p.room().book.entries.some((n) => n.mine))
    p.sign('Marks ' + i)
    game.leave(p)
  }
  assert.equal(posts(game).length, 29)
  assert.equal(join('Lee').room().book.entries.at(-1).text, 'Guest 1')
  assert(!posts(game).some((e) => e.text === 'Marks 19'))
})
test('a real use leaves a fading, anonymous trace, an inspection or a rejected part leaves none', (t) => {
  const { game, join, later, reboot } = scene(t)
  const a = join('Cass'),
    b = join('Vega')
  a.at(137)
  a.d.bag.push(0, 130)
  a.play('look')
  a.play('feed 1')
  assert(!a.room().trace)
  a.play('feed 2')
  assert.deepEqual(a.d.bag, [0, 128])
  assert.deepEqual(game.world.traces, { 137: 120000 })
  b.at(137)
  assert.deepEqual(b.room().trace, { when: 120000, age: 0 })
  later(6000)
  const ng = reboot()
  const returning = join('', b.key)
  assert.equal(returning.room().trace.age, 6000)
  assert(!returning.messages.some((m) => m.t === 'moment' && m.cue === 'converter'))
  later(cooling)
  assert.equal(returning.room().trace, undefined)
  assert.deepEqual(ng.world.traces, {})
  returning.d.timers[62] = 15
  returning.d.bag.push(130)
  returning.play('feed 1')
  assert.deepEqual(returning.d.bag, [128])
  assert(!returning.room().trace)
})
test('crew radio is opt in, expires and contains no pilot location or save key', (t) => {
  const { game, join, later } = scene(t)
  const host = join('Cass'),
    b = join('Alva'),
    c = join('Nova')
  host.at(137)
  host.sendCrew('start', { plan: 'constructor' })
  assert.deepEqual(b.calls(), [])
  host.sendCrew('start', { plan: 'fly', name: 'Fake' })
  assert.deepEqual(b.calls(), [
    { id: host.id, name: 'Cass', color: host.d.color, plan: 'fly', until: game.now() + 600000, crew: [] },
  ])
  b.sendCrew('join', { id: host.id })
  c.sendCrew('join', { id: host.id })
  assert.deepEqual(
    host.calls()[0].crew.map((m) => m.name),
    ['Alva', 'Nova'],
  )
  b.sendCrew('leave')
  assert.deepEqual(
    host.calls()[0].crew.map((m) => m.name),
    ['Nova'],
  )
  b.sendCrew('join', { id: host.id })
  assert.equal(b.calls()[0].crew.length, 1)
  assert.equal(host.d.room, 137)
  assert.equal(c.d.room, 1)
  assert(!JSON.stringify(game.world).includes(host.id))
  later(600001)
  assert.deepEqual(b.calls(), [])
  assert(!c.answer)
  b.sendCrew('join', { id: host.id })
  assert(!b.answer)
})
test('crew calls and signatures respect the cloak and a superseded session', (t) => {
  const { game, join, later } = scene(t)
  const a = join('Cass'),
    b = join('Izzy')
  a.d.timers[62] = 15
  a.sign('hidden')
  a.sendCrew('start', { plan: 'explore' })
  assert.equal(posts(game).length, 0)
  assert.deepEqual(b.calls(), [])
  delete a.d.timers[62]
  a.sendCrew('start', { plan: 'solve' })
  b.sendCrew('join', { id: a.id })
  b.d.timers[62] = 15
  game.flush()
  assert.deepEqual(a.calls()[0].crew, [])
  a.d.timers[62] = 15
  game.flush()
  assert.deepEqual(b.calls(), [])
  delete a.d.timers[62]
  delete b.d.timers[62]
  later(10000)
  a.sendCrew('start', { plan: 'fly' })
  b.sendCrew('join', { id: a.id })
  const resume = join('', a.key, a.id)
  assert.deepEqual(b.calls(), [])
  assert(!b.answer)
  a.sign('stale')
  assert.equal(posts(game).length, 0)
  resume.sendCrew('start', { plan: 'explore' })
  assert.equal(b.calls().length, 1)
  game.leave(resume)
  assert.deepEqual(b.calls(), [])
})
