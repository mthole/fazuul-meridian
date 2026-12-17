import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { advanceHeld } from '../devices.js'
import { items, scenes, statues } from '../catalog.js'

function scene(id = 1) {
  const db = new DatabaseSync(':memory:')
  const game = new Game(db, () => 12000)
  const add = (room = id) => {
    const inbox = []
    const p = game.join((m) => inbox.push(structuredClone(m)))
    game.enter(p, room)
    game.flush()
    return Object.assign(p, {
      say: (text) => game.receive(p, { t: 'cmd', text }),
      events: () => inbox.filter((m) => m.t === 'fx'),
      checkpoint: () => {
        inbox.length = 0
      },
      pack: () => inbox.findLast((m) => m.t === 'pack'),
      lines: () => inbox.filter((m) => m.t === 'line'),
      one: (what) => {
        const hits = inbox.filter((m) => m.t === 'fx')
        assert.equal(hits.length, 1, JSON.stringify(hits))
        assert.equal(hits[0].what, what)
        return hits[0]
      },
    })
  }
  const a = add(),
    b = add(),
    c = add(),
    away = add(id === 1 ? 2 : 1)
  const clear = () => {
    for (const p of [a, b, c, away]) p.checkpoint()
  }
  clear()
  return { a, b, c, away, game, clear }
}
test('One cue per action, correct pair order, facing and receiving guest', () => {
  const { a, b, c, away, clear } = scene()
  a.d.bag = [0, 1]
  a.say('combine #2 #1')
  const make = { t: 'fx', room: 1, id: a.id, what: 'combine', pair: [1, 0], out: 14 }
  for (const p of [a, b, c]) assert.deepEqual(p.one('combine'), make)
  clear()
  a.say('split #1')
  for (const p of [a, b, c]) {
    const m = p.one('split')
    assert.equal(m.k, 14)
    assert.deepEqual(m.pair, a.d.bag)
  }
  clear()
  a.say('throw #1 to ' + b.id)
  for (const p of [a, b, c]) {
    const m = p.one('throw')
    assert.equal(m.k, b.d.bag.at(-1))
    assert.equal(m.target, b.id)
  }
  clear()
  a.say('wave at ' + b.id)
  assert.equal(c.one('wave').target, b.id)
  assert.deepEqual(away.events(), [])
})
test('Failed assembly, selections, dial input and private communications stay private', () => {
  const { a, b, c, away, clear } = scene()
  a.d.bag = [1, 1, 58, 35]
  a.say('combine #1 #2')
  const failure = a.one('combine')
  assert.equal(failure.bad, true)
  assert.deepEqual(failure.pair, [1, 1])
  a.say('inspect #1')
  a.say('shuffle #1 #2')
  assert.deepEqual(b.events(), [])
  clear()
  a.say('think #3 at ' + away.id)
  assert.deepEqual(c.one('think'), { t: 'fx', room: 1, id: a.id, what: 'think', k: 58 })
  assert(!c.lines().some((m) => m.text.includes(away.d.name)))
  assert.deepEqual(away.events(), [])
  clear()
  a.say('whisper secret syllable to ' + b.id)
  assert.equal(b.one('whisper').target, b.id)
  assert.deepEqual(a.events(), b.events())
  assert(!JSON.stringify(b.events()).includes('secret'))
  assert.deepEqual(c.events(), [])
  clear()
  a.say('whisper distant signal to ' + away.id)
  assert.deepEqual(away.one('listen'), { t: 'fx', room: 2, id: away.id, what: 'listen' })
  assert.deepEqual(b.events(), [])
  assert.deepEqual(c.events(), [])
})
test('Pack veils protect components, while a recipient sees the part that changed hands', () => {
  const { a, b, c, clear } = scene()
  a.d.bag = [54, 0, 1]
  a.say('combine #2 #3')
  assert.deepEqual(b.one('combine'), { t: 'fx', room: 1, id: a.id, what: 'combine', veiled: true })
  assert.equal(a.one('combine').out, 14)
  clear()
  a.say('give #2 to ' + b.id)
  assert.equal(b.one('give').k, 14)
  assert.equal(a.one('give').k, 14)
  assert.equal(c.one('give').veiled, true)
  assert.equal(c.events()[0].k, undefined)
  clear()
  a.d.bag = [62, 0]
  c.d.bag = [42]
  a.say('press #1')
  assert.equal(a.one('press').k, 62)
  assert.equal(c.one('press').k, 62)
  assert.deepEqual(b.events(), [])
  clear()
  a.say('wave')
  assert.equal(c.one('wave').id, a.id)
  assert.deepEqual(b.events(), [])
})
test('A machine plays its selected control and only advertises an actual result', () => {
  const { a, b, game, clear } = scene(322)
  a.say('press blue')
  assert.equal(b.one('switch').bad, true)
  game.world.ring = 128
  clear()
  a.say('press blue')
  assert.deepEqual(b.one('switch'), {
    t: 'fx',
    room: 322,
    id: a.id,
    what: 'switch',
    site: true,
    tone: 'blue',
  })
  game.enter(a, 302)
  game.enter(b, 302)
  clear()
  a.say('think purple')
  assert.equal(a.one('think').tone, 'purple')
  assert.deepEqual(b.one('think'), { t: 'fx', room: 302, id: a.id, what: 'think', site: true })
  game.enter(a, 352)
  game.enter(b, 352)
  clear()
  a.say('submit 0000 111 1111')
  assert.equal(a.one('switch').bad, true)
  assert.deepEqual(b.events(), [])
  assert(!JSON.stringify(a.events()).includes('1111'))
})
test('A newly made part, scattered pack and returned tools have authoritative destinations', () => {
  const { a, b, game, clear } = scene()
  a.d.bag = [5, 4, 14]
  game.world.floor[1] = [0]
  a.say('press #1')
  assert.deepEqual(b.one('press'), { t: 'fx', room: 1, id: a.id, what: 'press', k: 5, i: 1, out: 2 })
  clear()
  a.say('drop all')
  const spill = b.one('drop')
  assert.deepEqual(spill.scatter, [5, 4, 14])
  assert.deepEqual(game.world.floor[1].slice(spill.i), spill.scatter)
  game.enter(a, 349)
  game.enter(b, 349)
  game.world.floor[349] = []
  a.d.bag = [25, 0, 1, 2, 3, 4]
  clear()
  a.say('feed #1')
  assert.equal(b.one('feed').out, 24)
  clear()
  a.say('open box')
  const event = b.one('touch')
  assert.equal(event.i, 0)
  assert.equal(event.out, game.world.floor[349][0])
  clear()
  a.say('open box')
  assert.equal(b.one('touch').bad, true)
})
test('Item-specific verbs all yield one visual or a travel transition', () => {
  const { a, game, clear } = scene()
  let tried = 0
  for (const [id, item] of Object.entries(items)) {
    if (!item?.verbs) continue
    const k = Number(id)
    if (k > 68) continue
    for (const verb of item.verbs) {
      a.d.bag = [k, 1]
      a.d.timers = {}
      game.world.floor[1] = []
      clear()
      a.say(verb + ' #1')
      assert(a.events().length === 1 || a.events().some((m) => m.what === 'arrive'), k + ' ' + verb)
      tried++
    }
  }
  assert(tried > 28)
})

test('Only the thinker gets the matching image, including all four narret dreams', () => {
  const { a, b, c, away, clear } = scene()
  for (const [k, vision] of [
    [8, 'coils'],
    [11, 'tower'],
    [49, 'probe'],
    [56, 'hunter'],
    [58, 'haze'],
    [64, 'statues'],
  ]) {
    clear()
    a.d.bag = [k]
    a.say('think #1')
    assert.equal(a.one('think').vision, vision)
    for (const observer of [b, c]) assert(!('vision' in observer.one('think')))
    assert(!b.lines().length && !c.lines().length)
  }
  clear()
  a.d.bag = [58]
  a.say('think #1 at ' + away.id)
  assert.equal(a.one('think').vision, 'contact')
  assert(!('vision' in c.one('think')))
  assert.deepEqual(away.events(), [])
  const expected = ['particles', 'galaxies', 'dancers', 'stars'],
    seen = new Set()
  a.d.bag = [50]
  for (let i = 0; i < 4; i++) {
    clear()
    a.say('think #1')
    const { vision } = a.one('think')
    const index = expected.indexOf(vision)
    assert(index >= 0)
    assert.equal(a.d.notes.at(-1).text, scenes[1351 + index])
    seen.add(vision)
    assert(!('vision' in b.one('think')))
    assert.equal(b.lines().length, 0)
  }
  assert.equal(seen.size, 4)
  clear()
  a.d.bag = [11]
  a.d.timers[11] = 2
  a.say('think #1')
  const blocked = a.one('think')
  assert.equal(blocked.bad, true)
  assert(!('vision' in blocked))
})

test('Recordings, projections and the original lines respect the same audience', () => {
  const { a, b, c, away, clear } = scene(285)
  for (const k of [0, 3, 7, 13, 24, 25, 26, 33, 39, 41, 45, 53, 66]) {
    clear()
    a.d.bag = [k]
    const verb = items[k].verbs[0]
    a.say(verb + ' #1')
    const event = a.one(verb)
    assert.equal(event.outcome.name, items[k].name)
    if (event.outcome.clip) assert.equal(event.outcome.clip, items[k].name)
    assert(!away.events().length)
    assert(!away.lines().some(({ staged }) => staged))
    if (k === 25) {
      assert.equal(event.outcome.lines.map((l) => l[1]).join(' '), scenes[1307].split('"')[1])
      assert(a.lines().some((m) => m.staged && m.text === scenes[1307]))
      assert(a.d.notes.some((n) => n.text === scenes[1307]))
    }
    for (const u of [b, c]) {
      const other = u.one(verb)
      if ([7, 13, 25, 33, 45].includes(k)) assert.deepEqual(other.outcome, event.outcome)
      else {
        if ([0, 24, 39, 41].includes(k)) assert.deepEqual(other.outcome, { end: event.outcome.end })
        else assert(!other.outcome)
        assert.equal(u.lines().length, 0)
      }
    }
  }
  clear()
  a.d.bag = [25, 54]
  a.say('kick #1')
  assert(!b.one('kick').outcome)
  assert.equal(a.one('kick').outcome.clip, 'ruckus')
  clear()
  a.say('press #1')
  assert(!a.one('press').outcome)
})
test('Only a deliberate step into the docked egg crosses each of its three thresholds', () => {
  const { a, game } = scene()
  function move(room, ship, dx, dz, across = 0) {
    game.world.ship = ship
    game.enter(a, room)
    a.energy = 2
    Object.assign(a.d, { x: 8 * dx + across * dz, z: 8 * dz - across * dx })
    game.move(a, { x: a.d.x + dx * 0.51, z: a.d.z + dz * 0.51, angle: Math.atan2(dx, -dz), token: a.token })
    return a.d.room
  }
  for (const [id, dx, dz] of [
    [290, -1, 0],
    [330, 1, 0],
    [346, 0, -1],
  ]) {
    assert.equal(move(id, id === 346 ? 290 : 346, dx, dz), id)
    assert.equal(move(id, id, dx, dz, 2.46), id)
    assert.equal(move(id, id, dx, dz), 351)
    assert.equal(move(351, id, -dx, -dz), id)
  }
})

test('A sip performs the selected echo once, privately, with no borrowed item or dry repeat', () => {
  const { a, b, c, away, game, clear } = scene(108)
  const dreams = ['particles', 'galaxies', 'dancers', 'stars']
  const seen = new Set()
  for (let i = 0; i < 5; i++) {
    clear()
    game.world.springAt = 0
    a.say('drink')
    const own = a.one('drink')
    assert.equal(own.k, undefined)
    const at = dreams.indexOf(own.vision)
    assert(at >= 0)
    seen.add(at)
    const [taste, story] = a.lines()
    assert.equal(taste.text, scenes[460])
    assert(taste.staged)
    assert.deepEqual(story.thought, { source: 'freenish', intro: scenes[460] })
    assert.equal(story.text, scenes[1351 + at])
    assert.equal(a.pack().notes.find((n) => n.text === story.text).vision, own.vision)
    assert.equal(a.d.notes.length, Math.min(4, i + 1))
    assert.deepEqual(a.d.bag, [])
    for (const observer of [b, c]) {
      assert.deepEqual(observer.one('drink'), { t: 'fx', what: 'drink', room: 108, id: a.id, site: true })
      assert.deepEqual(observer.lines(), [])
    }
    assert.deepEqual(away.events(), [])
    clear()
    a.say('drink')
    assert(a.one('drink').bad)
    assert.equal(a.one('drink').vision, undefined)
    assert.equal(a.lines().length, 1)
    assert.match(a.lines()[0].text, /last bubbles/)
    assert(!a.lines()[0].thought)
  }
  assert.equal(seen.size, 4)
})
test('The platform and oracle are private. The red fire is still a shared machine state', () => {
  const { game, a, b, clear } = scene(77)
  a.say('stand')
  assert.equal(a.one('stand').vision, 'port')
  assert.equal(a.lines()[0].text, scenes[465])
  assert.equal(a.lines()[0].thought.source, 'platform')
  assert.equal(a.pack().notes.at(-1).vision, 'port')
  assert.equal(b.one('stand').vision, undefined)
  assert.deepEqual(b.lines(), [])
  for (const p of [a, b]) game.enter(p, 193)
  clear()
  a.say('touch')
  assert(game.world.orb)
  assert.equal(a.one('touch').voice, 'oracle')
  assert.equal(a.pack().notes.at(-1).voice, 'oracle')
  assert.equal(a.lines()[0].text, scenes[1350])
  assert(!('voice' in b.one('touch')))
  assert.deepEqual(b.lines(), [])
  assert.deepEqual(b.d.notes, [])
})
test('Hall whispers follow all ten drawn lines, stay with the listener and can replay from older saves', () => {
  const { a, b, away, clear, game } = scene(303)
  const heard = new Set()
  for (let i = 0; i < 10; i++) {
    clear()
    a.say(i % 2 ? 'listen' : 'hear')
    const { voice } = a.one('listen')
    assert.match(voice, /^echo[0-9]$/)
    heard.add(voice)
    assert.equal(a.lines()[0].text, scenes[890 + Number(voice.slice(4))])
    assert.equal(a.pack().notes.at(-1).voice, voice)
    assert.equal(a.d.notes.at(-1).voice, undefined)
    assert(!('voice' in b.one('listen')))
    assert.deepEqual(b.lines(), [])
    assert.deepEqual(away.events(), [])
  }
  assert.equal(heard.size, 10)
  clear()
  game.receive(a, { t: 'resync' })
  assert.deepEqual(new Set(a.pack().notes.map((n) => n.voice)), heard)
  assert.deepEqual(a.events(), [])
})
test('Each stone performs the matching verse once for every listener here, including witnesses', () => {
  for (const [i, id] of [104, 109, 113, 116].entries()) {
    const { game, a, b, c, away, clear } = scene(id)
    a.say('hum')
    a.song.beat = 15
    a.song.next = 0
    clear()
    game.tick()
    for (const p of [a, b, c]) {
      const fx = p.one('answer')
      assert.equal(fx.voice, 'stone' + (i + 1))
      assert.equal(p.d.notes.at(-1).text, statues[id])
      assert.equal(p.pack().notes.at(-1).voice, fx.voice)
      assert.equal(p.lines().filter((m) => m.text === statues[id]).length, 1)
      assert(!p.song)
    }
    assert.deepEqual(away.events(), [])
    assert.deepEqual(away.d.notes, [])
  }
})
test('Entry losses name the exact old slot once, witnesses get only the visible cause', () => {
  for (const [id, bag, loss] of [
    [337, [0, 2, 2], { cause: 'steam', k: 2, slot: 1 }],
    [337, [0, 1]],
    [338, [3, 3, 3, 3], { cause: 'beam', k: 3, slot: 2 }],
    [338, [0, 1, 117]],
    [338, [5, 3, 116]],
    [338, [0, 1]],
    [338, [5, 2, 4]],
  ]) {
    const { game, a, b, away, clear } = scene(id)
    game.enter(a, 1)
    a.d.bag = bag.slice()
    clear()
    game.enter(a, id)
    game.pack(a)
    assert.deepEqual(a.pack().losses, loss ? [loss] : undefined)
    const visible = b.events().filter((m) => m.what === 'loss')
    assert.deepEqual(visible, loss ? [{ t: 'fx', room: id, id: a.id, what: 'loss', cause: loss.cause }] : [])
    assert.equal(away.events().filter((m) => m.what === 'loss').length, 0)
    assert.equal(a.events().filter((m) => m.what === 'loss').length, 0)
    if (loss) bag.splice(loss.slot, 1)
    assert.deepEqual(a.pack().bag, bag)
    game.receive(a, { t: 'resync' })
    assert.equal(a.pack().losses, undefined)
  }
})
test('Expiring devices survive a simultaneous command, respect invisibility and skip exempt bags', () => {
  const { a, b, c, clear } = scene()
  a.d.bag = [49, 116, 117, 3, 62]
  a.d.timers = { 49: 1, 62: 2 }
  c.d.bag = [42]
  a.say('wave')
  assert.deepEqual(a.pack().losses, [{ cause: 'wongum', k: 3, slot: 3 }])
  assert.equal(a.one('wave').what, 'wave')
  assert.deepEqual(b.events(), [])
  assert.deepEqual(
    c.events().find((m) => m.what === 'loss'),
    { t: 'fx', room: 1, id: a.id, what: 'loss', cause: 'wongum' },
  )
  clear()
  a.say('wave')
  assert.deepEqual(a.pack().losses, [{ cause: 'cloak', k: 62, slot: 3 }])
  assert.equal(a.pack().invisible, false)
  assert.match(a.lines()[0].text, /crack/)
  assert.deepEqual(
    b.events().map((m) => m.what),
    ['loss', 'wave'],
  )
  a.d.timers = { 49: 1 }
  clear()
  a.say('wave')
  assert.equal(a.pack().losses, undefined)
  assert.deepEqual(a.d.bag, [49, 116, 117])
  assert.equal(b.one('wave').what, 'wave')
})
test('Overlapping expiry and entry resolve against the same six original slots', () => {
  const { a, game } = scene()
  a.d.bag = [3, 49, 62, 4, 5, 0]
  a.d.timers = { 49: 1, 62: 1 }
  advanceHeld(game, a)
  game.enter(a, 338)
  game.pack(a)
  assert.deepEqual(a.pack().losses, [
    { cause: 'wongum', slot: 0, k: 3 },
    { cause: 'cloak', slot: 2, k: 62 },
    { cause: 'beam', slot: 4, k: 5 },
  ])
  assert.deepEqual(a.d.bag, [49, 4, 0])
  assert(!('losses' in a.d))
})
