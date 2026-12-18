import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { Game } from '../engine.js'
import { rooms, scenes } from '../catalog.js'
import { traps, wins } from '../public/arcade.js'
import { lineFor } from '../public/orchestra.js'
import { roomTakes } from '../public/speech.js'
function scene(t) {
  let time = 12000
  const db = new DatabaseSync(':memory:'),
    g = new Game(db, () => time),
    w = g.world
  t.after(() => db.close())
  const add = (room, bag = [], name) => {
    const log = []
    const a = g.join((m) => log.push(structuredClone(m)))
    function go(id) {
      g.enter(a, id)
      g.flush()
    }
    go(room)
    a.d.bag = bag
    if (name) a.d.name = name
    return Object.assign(a, {
      log,
      go,
      say(text) {
        g.receive(a, { t: 'cmd', text })
      },
      effects: (cue) => log.filter((e) => e.t === 'moment' && (!cue || e.cue === cue)),
      cue: (cue) => log.findLast((e) => e.t === 'moment' && e.cue === cue),
      fx: (what) => log.findLast((e) => e.t === 'fx' && e.what === what),
      clear() {
        log.length = 0
      },
    })
  }
  const reset = () => {
    for (const a of g.people.values()) a.clear()
  }
  const advance = (ms) => {
    time += ms
    g.tick()
  }
  return { g, w, add, reset, advance }
}

test('Static plays once on a new landing, never on resync or reconnect', (t) => {
  const { g, add } = scene(t)
  const other = add(1),
    fresh = add(1)
  assert.deepEqual(fresh.effects(), [{ t: 'moment', room: 1, cue: 'arrivalStatic', local: true }])
  assert.equal(other.effects().length, 1)
  g.receive(fresh, { t: 'resync' })
  assert.equal(fresh.effects().length, 1)
  other.clear()
  const log = []
  const back = g.join((m) => log.push(m), fresh.key, fresh.id)
  g.leave(fresh)
  assert(!other.cue('disconnect'))
  assert(!log.some((e) => e.cue === 'arrivalStatic'))
  assert(!log.find((e) => e.t === 'hello').fresh)
  g.leave(back)
  assert.deepEqual(other.effects(), [{ t: 'moment', room: 1, cue: 'disconnect', local: true, who: back.id }])
  assert(
    other.log.findIndex((e) => e.cue === 'disconnect') <
      other.log.findIndex((e) => e.t === 'frame' && !e.visitors.some((u) => u.id === back.id)),
  )
})
test('Only locally visible pilots dissolve on disconnect', (t) => {
  const { g, add, reset } = scene(t)
  const near = add(12),
    detector = add(12, [42]),
    away = add(13, [42]),
    ghost = add(12, [62])
  ghost.d.timers[62] = 90000
  reset()
  g.leave(ghost)
  g.leave(ghost)
  assert.deepEqual(detector.effects(), [
    { t: 'moment', cue: 'disconnect', local: true, room: 12, who: ghost.id },
  ])
  for (const p of [near, away, ghost]) assert.deepEqual(p.effects(), [])
  assert(!near.log.some((e) => e.text?.includes('fades from view')))
})

test('A drink opens one shared valve. Repeats and resync do not replay the flow or the private vision', (t) => {
  const { g, w, add, reset, advance } = scene(t)
  const a = add(108),
    b = add(108),
    next = add(109)
  reset()
  a.say('drink')
  b.say('drink')
  assert(b.fx('drink').bad)
  g.receive(a, { t: 'resync' })
  for (const guest of [a, b])
    assert.deepEqual(guest.effects(), [{ t: 'moment', room: 108, cue: 'flow', on: true }])
  assert.equal(b.fx('drink').vision, undefined)
  assert.equal(g.description(108).device.flowing, 60000)
  advance(60001)
  assert.equal(b.cue('flow').on, false)
  assert.equal(w.springAt, 0)
  assert.equal(next.effects().length, 0)
  assert.equal(rooms.filter((r) => g.description(r.id).device.wind).length, 32)
})

test('All films use shared phase. Quotes and timed vocals stay inside the auditorium', (t) => {
  const { g, w, add, reset, advance } = scene(t)
  const hall = add(332),
    booth = add(333, [18, 31, 52]),
    next = add(331)
  for (const base of [835, 840, 845]) {
    reset()
    booth.say('feed #1')
    booth.say('feed #1')
    for (const p of [hall, booth]) assert.equal(p.effects('projector').length, 1)
    assert.equal(next.effects().length, 0)
    assert.equal(g.description(332).device.projection.elapsed, 0)
    advance(3801)
    for (let n = base; n < base + 4; n++) {
      const a = g.description(332).device,
        b = g.description(333).device
      assert.equal(a.screening.text, scenes[n])
      assert.equal(a.frame, n)
      assert.equal(b.screening, undefined)
      assert.equal(a.projection.until, b.projection.until)
      const sound = lineFor({ cue: 'movie', frame: n, elapsed: 6.75 })
      assert.equal(sound.seek, 6.75)
      assert(roomTakes[sound.clip] < 20)
      advance(6750)
      assert.equal(g.description(332).device.projection.elapsed, 6750)
      g.receive(booth, { t: 'resync' })
      assert(!JSON.stringify([booth.log, next.log]).includes(scenes[n].substring(70, 124)))
      assert(hall.log.find((m) => m.text === scenes[n] && m.staged))
      advance(13250)
    }
    assert.equal(w.show, null)
    assert.equal(g.description(332).device.projection, undefined)
  }
  assert.equal(hall.d.notes.length, 12)
  assert.equal(booth.d.notes.length, 0)
})

test('Only resolved pinpricks use the former floor indices. Cloaking carries no location to other rooms', (t) => {
  const { g, w, add, reset } = scene(t)
  const a = add(1, [30, 43, 62]),
    b = add(1),
    detector = add(1, [42]),
    next = add(2, [42])
  for (const p of [a, b, detector]) p.d.consent = true
  w.floor[1] = [5, 0, 11, 5, 117, 3]
  reset()
  b.d.consent = false
  a.say('press #1')
  assert.equal(a.effects().length, 0)
  b.d.consent = true
  a.say('press #1')
  assert.deepEqual(b.cue('pinpricks').parts, [
    { index: 0, k: 5 },
    { index: 2, k: 11 },
    { index: 3, k: 5 },
  ])
  assert.deepEqual(w.floor[1], [0, 117, 3])
  a.say('press #2')
  assert.deepEqual(a.cue('pinpricks').parts, [])
  reset()
  a.say('press #3')
  assert(a.cue('cloak').on)
  assert.deepEqual(b.cue('vanish'), { t: 'moment', room: 1, local: true, cue: 'vanish', who: a.id })
  assert.equal(b.fx('press'), undefined)
  assert.deepEqual(detector.cue('detector'), { t: 'moment', room: 1, local: true, cue: 'detector', on: true })
  assert.equal(next.effects().length, 0)
  reset()
  a.go(2)
  assert.equal(b.effects().length + detector.effects().length + next.effects().length, 0)
  a.say('press #3')
  assert.equal(next.cue('detector').on, false)
  assert.equal(a.cue('cloak').on, false)
})

test('The private reader, heartbeat and tremor do not leak their results. Release requires a real floor slot', (t) => {
  const { w, add, reset } = scene(t)
  const a = add(277, [63, 47, 32]),
    b = add(277, [], 'Buddy')
  reset()
  for (let i = 277; i <= 284; i++) {
    a.go(i)
    a.say('read #1')
  }
  assert.equal(a.effects('silhouettes').length, 8)
  a.go(276)
  a.say('read #1')
  assert.equal(a.cue('station').room, 276)
  a.go(277)
  a.say('aim #2 at Buddy')
  assert.equal(a.cue('pulse').warm, false)
  b.last += 1
  a.say('aim #2 at Buddy')
  assert.equal(a.cue('pulse').warm, true)
  a.say('aim #3')
  assert(a.cue('tremor'))
  assert.equal(b.effects().length, 0)
  a.go(238)
  b.go(238)
  w.floor[238] = [0, 1, 2, 3, 4, 5]
  a.say('aim #3')
  assert.equal(a.effects('uncoil').length, 0)
  w.floor[238].pop()
  a.say('aim #3')
  assert.equal(b.cue('uncoil').index, 5)
  assert.equal(w.floor[238][5], 117)
  assert.equal(b.fx('aim').out, undefined)
  a.say('aim #3')
  assert.equal(b.effects('uncoil').length, 1)
})

test('Pack defenses disclose no item IDs. Beams scatter only what fits and conceal a stolen part from spectators', (t) => {
  const { w, add, reset } = scene(t)
  const a = add(285, [60, 67]),
    b = add(285, [48, 1, 2], 'Buddy'),
    other = add(285)
  w.floor[285] = [2, 2, 2, 2, 2]
  a.d.consent = true
  reset()
  a.say('aim #1 at Buddy')
  assert.equal(other.fx('aim').response, undefined)
  b.d.consent = true
  a.say('aim #1 at Buddy')
  assert.equal(other.fx('aim').response, 'mesh')
  assert(!('out' in other.fx('aim')))
  assert.equal(b.fx('drop'), undefined)
  b.d.bag = [4, 12, 9]
  a.say('aim #1 at Buddy')
  assert.equal(other.fx('aim').response, 'burst')
  assert.equal(b.fx('drop').trigger, 'ray')
  assert.equal(b.fx('drop').i, 5)
  assert.equal(b.fx('drop').k, 4)
  assert.deepEqual(b.d.bag, [12, 9])
  delete a.d.timers[60]
  reset()
  a.say('aim #1 at Buddy')
  assert.equal(a.fx('aim').response, 'full')
  assert.equal(b.fx('drop'), undefined)
  for (const shield of [51, 37]) {
    b.d.bag = [4, shield]
    a.say('aim #2 at Buddy')
    assert.equal(other.fx('aim').response, 'shield')
    assert(!('out' in other.fx('aim')))
  }
  b.d.bag = [18, 54]
  a.say('aim #2 at Buddy')
  assert.equal(a.fx('aim').out, 18)
  assert.equal(b.fx('aim').out, 18)
  assert.equal(other.fx('aim').response, 'grab')
  assert.equal(other.fx('aim').out, undefined)
  assert.deepEqual(a.d.bag, [60, 67, 18])
  assert.deepEqual(b.d.bag, [54])
})

test('Seam and charged box operate on both ends. A dry press cannot replay the orb', (t) => {
  const { w, add, reset, advance } = scene(t)
  const a = add(299, [19, 20]),
    b = add(304),
    c = add(193),
    d = add(349)
  reset()
  for (const cmd of ['aim #1 at wall', 'aim #1 at wall', 'aim #2 at wall', 'aim #2 at wall']) a.say(cmd)
  assert.equal(w.wall, false)
  for (const p of [a, b])
    assert.deepEqual(
      p.effects('seam').map((m) => m.on),
      [true, false],
    )
  c.say('touch orb')
  d.say('open box')
  d.say('open box')
  assert.deepEqual(d.d.bag, [61])
  assert.equal(c.cue('lid').charged, true)
  advance(30100)
  d.say('open box')
  assert.equal(d.cue('lid').charged, false)
  assert.equal(c.effects('lid').length, 1)
  assert.deepEqual(d.d.bag, [61, 21])
})

test('The gwirg vacuum, catch, dodge, antenna and open window follow actual robot state', (t) => {
  const { g, w, add, reset, advance } = scene(t)
  const a = add(296),
    b = add(296),
    above = add(316),
    shaft = add(301)
  reset()
  w.floor[296] = [6, 1, 2, 3, 4, 0]
  advance(5000)
  assert.equal(b.cue('vacuum').scrap, 0)
  assert.equal(b.cue('vacuum').index, 5)
  assert.equal(w.floor[296].length, 5)
  a.say('take gwirg')
  assert(b.cue('dodge'))
  a.d.bag = [68]
  a.say('aim #1')
  assert.equal(a.fx('aim').response, 'snap')
  a.say('take gwirg')
  assert.equal(w.gwirg.at, null)
  assert.deepEqual(a.d.bag, [116])
  assert.equal(b.fx('take').k, 116)
  a.go(301)
  a.say('aim gwirg up')
  assert.equal(a.d.room, 316)
  for (const p of [shaft, above]) assert.equal(p.cue('shaft').on, true)
  advance(90001)
  for (const p of [shaft, above]) assert.equal(p.cue('shaft').on, false)
  assert.equal(g.description(316).device.stage, 0)
})

test('Only completed words are revealed. Payout is private and supports a trade that leaves one cracker', (t) => {
  const { w, add, reset, advance } = scene(t)
  const a = add(291, [2, 2]),
    b = add(291, [], 'Buddy')
  reset()
  a.say('word')
  const answer = w.games.word.answer
  assert.deepEqual(b.cue('wordcall'), { t: 'moment', room: 291, cue: 'wordcall' })
  assert(!b.effects().some((m) => 'word' in m))
  const last = answer.at(-1)
  const miss = last === 'q' ? 'p' : 'q'
  a.say('yell ' + answer.slice(0, -1) + miss)
  a.say('yell ' + (answer[0] === 'q' ? 'p' : 'q').repeat(answer.length - 1) + last)
  assert.equal(w.games.word.open.every(Boolean), true)
  assert(!b.cue('wordwin'))
  advance(410) // Third shout must respect the channel's rate limit.
  a.say('yell ' + answer)
  assert.equal(b.cue('wordwin').word, answer)
  a.say('crack flungoon')
  const n = a.d.crackers
  assert.equal(a.cue('payout').count, n)
  assert.equal(b.cue('payout'), undefined)
  assert(a.log.find((m) => m.text?.includes('Trade with nearby pilots')))
  a.say('give ' + (n - 1) + ' crackers to Buddy')
  assert.equal(a.d.crackers, 1)
  assert.equal(b.d.crackers, n - 1)
  a.say('word')
  const lost = w.games.word.answer
  advance(600001)
  assert.equal(a.cue('lostword').word, lost)
  assert.equal(b.cue('lostword').word, lost)
  assert.equal(w.games.word, undefined)
})
test('Foon-Ball reports only the actual trail, two trap bells or the three winning positions', (t) => {
  const { w, add, reset, advance } = scene(t)
  const a = add(298, [0, 0]),
    b = add(298)
  reset()
  a.say('ball')
  assert.deepEqual(b.cue('serve').trail, w.games.ball.history)
  advance(7001)
  advance(7001)
  assert.equal(b.effects('hop').length, 2)
  assert.deepEqual(b.cue('hop').trail, w.games.ball.history)
  assert.equal(b.log.filter((m) => m.replace === 'court').length, 2)
  w.games.ball.history = [4, ...traps[0]]
  a.say('slap ball')
  assert.deepEqual(b.cue('bells').trail, traps[0])
  a.say('ball')
  w.games.ball.history = wins[0].slice()
  a.say('slap ball')
  assert.deepEqual(b.cue('victory').trail, wins[0])
  assert.deepEqual(a.d.bag, [55])
})
test('Osmotic requests all fifteen parts. Only the specified neighbors get filtered repeats', (t) => {
  const { w, add, reset, advance } = scene(t)
  const a = add(299),
    front = add(287),
    wall = add(304),
    other = add(300)
  reset()
  a.say('osmotic')
  a.say('osmotic')
  assert.equal(a.effects('hunger').length, 1)
  assert.equal(front.effects('hunger').length, 1)
  assert.equal(wall.effects('hunger').length, 0)
  for (let k = 0; k < 15; k++) {
    w.games.osmo.want = k
    w.games.osmo.end += 48000
    advance(48001)
    for (const p of [a, front, wall]) {
      const cue = p.cue('hunger'),
        v = lineFor(cue)
      assert.equal(v.clip, 'hunger' + k)
      assert.equal(!!v.cutoff, p !== a)
      assert(roomTakes[v.clip] > 1)
    }
  }
  assert.equal(other.effects('hunger').length, 0)
  a.d.bag = [0]
  a.say('feed #1')
  assert.equal(a.effects('groan').length, 1)
  assert.deepEqual(a.d.bag, [0])
  a.say('osmotic')
  a.d.bag = [w.games.osmo.want]
  a.say('feed #1')
  assert.equal(a.effects('hatch').length, 1)
  assert.deepEqual(a.d.bag, [57])
  assert.equal(other.effects('hatch').length, 0)
})
test('Green count, linked chambers and the panel signal only real changes, including timeout and repeated actions', (t) => {
  const { g, add, reset, advance } = scene(t)
  const a = add(302),
    guest = add(302),
    hall = add(303),
    panel = add(318)
  const dancers = [310, 311, 312].map((r) => add(r))
  reset()
  a.say('think violet')
  assert(a.cue('leaves') && !guest.cue('leaves'))
  for (let i = 0; i < 4; i++) a.say('think green')
  assert.deepEqual(
    hall.effects('chorus').map((m) => m.count),
    [1, 2, 3],
  )
  assert.deepEqual(
    hall.effects('chorus').map((m) => lineFor(m).clip),
    ['count1', 'count2', 'count3'],
  )
  assert.deepEqual(
    panel.effects('relay').map((m) => m.switched),
    [[0]],
  )
  advance(10001)
  assert.equal(panel.effects('relay').length, 1)
  advance(10001)
  assert.equal(hall.cue('chorus').rising, false)
  assert.equal(panel.cue('relay').lights[0], false)
  advance(10001)
  for (const p of dancers) for (let i = 0; i < 3; i++) p.say('dance')
  for (const p of dancers) {
    assert.deepEqual(
      p.effects('pulses').map((m) => m.count),
      [1, 2, 3],
    )
    assert.equal(p.cue('link').on, true)
  }
  g.receive(panel, { t: 'resync' })
  dancers[0].say('dance')
  assert.equal(dancers[0].cue('pulses').count, 0)
  assert.equal(dancers[1].cue('link').on, false)
  assert.deepEqual(
    panel.effects('relay').map((m) => m.switched),
    [[0], [0], [1], [1]],
  )
})
test('Automatic opening, consent and switch state share a timer across both lock exits. Chute always keeps the same position', (t) => {
  const { g, w, add, reset, advance } = scene(t)
  const a = add(307, [4, 1]),
    b = add(307, [2]),
    west = add(305),
    south = add(308),
    next = add(309)
  a.d.consent = true
  w.floor[307] = []
  reset()
  a.say('press button')
  assert.equal(g.description(307).device.releaseIn, 120000)
  advance(7100)
  assert.equal(g.description(307).device.releaseIn, 112900)
  a.say('press button')
  assert(b.cue('discharge'))
  assert.equal(a.fx('drop').trigger, 'pulse')
  assert.deepEqual(w.floor[307], [4, 1])
  assert.deepEqual(b.d.bag, [2])
  assert.equal(b.cue('seal').on, true)
  assert.deepEqual(g.exits(307), {})
  advance(120001)
  for (const p of [a, b, west, south])
    assert.deepEqual(
      p.effects('seal').map((m) => m.on),
      [true, false],
    )
  assert.equal(next.effects('seal').length, 0)
  a.go(336)
  const { x, z } = a.d
  a.say('chute')
  assert.equal(a.fx('tumble').small, true)
  a.say('chute')
  assert.equal(a.fx('tumble').small, false)
  assert.equal(a.effects('flood').length, 1)
  a.say('press switch')
  assert.equal(a.cue('flood').on, false)
  assert.deepEqual([a.d.x, a.d.z], [x, z])
})
test('Hopper, console, coils, failed transfer and release agree across rooms. A bad address never leaves the pilot', (t) => {
  const { g, w, add, reset } = scene(t)
  const seat = add(320, [129, 128]),
    console = add(321),
    buttons = add(322),
    globes = add(323)
  const deck = add(341),
    feeder = add(343, [0, 1, 10, 16, 40]),
    go = add(345)
  const panel = add(318),
    scale = add(319),
    far = add(352),
    voice = add(331, [2])
  reset()
  voice.say('feed #1')
  assert(voice.cue('granfalloon'))
  seat.say('feed #1')
  assert.equal(globes.cue('clamp').swap, false)
  buttons.say('press green')
  assert.equal(globes.effects('globes').length, 0)
  buttons.say('press blue')
  buttons.say('press green')
  seat.say('feed #1')
  assert.equal(buttons.cue('clamp').swap, true)
  seat.d.bag = [128]
  seat.say('feed #1')
  assert.equal(seat.fx('feed').bad, undefined)
  assert.equal(seat.fx('feed').out, 128)
  assert.deepEqual(seat.d.bag, [128])
  assert.deepEqual(globes.cue('globes').colors, ['green', 'blue'])
  assert.equal(buttons.cue('globes').colors, undefined)
  for (const c of ['blue', 'green', 'purple', 'red', 'yellow']) buttons.say('press ' + c)
  console.say('press button')
  console.say('press button')
  console.say('press button')
  assert.deepEqual(
    seat.effects('circuit').map((m) => m.on),
    [true, false, true],
  )
  feeder.say('feed #1')
  assert.equal(feeder.cue('contour').shape, 0)
  assert.equal(deck.effects('contour').length, 0)
  for (let i = 0; i < 4; i++) feeder.say('feed #2')
  go.say('press button')
  go.say('press button')
  assert.deepEqual(
    deck.effects('resonate').map((m) => m.on),
    [true],
  )
  panel.say('press panel')
  assert.equal(scale.cue('refused').fault, 'channels')
  w.green = 3
  w.greenAt = g.now() + 10000
  w.sparks = true
  panel.say('press panel')
  assert.equal(scale.cue('refused').fault, 'load')
  scale.d.bag = [117]
  w.ring = 129
  panel.say('press panel')
  assert.equal(scale.cue('refused').fault, 'ring')
  assert.equal(scale.d.room, 319)
  w.ring = 128
  panel.say('press panel')
  assert.equal(scale.d.room, 352)
  assert(scale.cue('horizon'))
  assert.equal(far.cue('horizon'), undefined)
  assert.equal(far.cue('transfer').room, 352)
  assert.equal(panel.cue('transfer').room, 318)
  assert.equal(scale.effects('transfer')[0].room, 319)
  assert.deepEqual(panel.cue('relay').switched, [2, 3])
  assert.equal(deck.cue('resonate').on, false)
  assert.equal(seat.cue('circuit').on, false)
  assert.equal(g.description(323).device.globes.length, 0)
  reset()
  scale.say('92377 51333 82393')
  assert.deepEqual(scale.cue('scatter'), { t: 'moment', cue: 'scatter', room: 352, local: true })
  assert.equal(far.effects().length, 0)
  assert.equal(far.fx('switch'), undefined)
  assert(!JSON.stringify([far.log, panel.log, scale.log]).includes('92377'))
})

test('A guess lights only fresh matches. The display never encodes the hidden letters.', (t) => {
  const { g, w, add, advance, reset } = scene(t)
  const a = add(291),
    b = add(291),
    c = add(290)
  w.games.word = { answer: 'laxofikazu', open: Array(10).fill(false), end: g.now() + 600000 }
  reset()
  a.say('yell fikavebaze')
  assert.deepEqual(b.cue('letters'), { t: 'moment', cue: 'letters', room: 291, size: 10, fresh: [7, 8] })
  assert.equal(c.cue('letters'), undefined)
  assert(!JSON.stringify(b.log).includes('laxofikazu'))
  a.say('yell fikavebaze')
  g.receive(b, { t: 'resync' })
  assert.equal(b.effects('letters').length, 1)
  advance(810)
  a.say('yell baxofikaza')
  b.say('yell lavekafiru')
  assert.deepEqual(b.cue('letters').fresh, [0, 9])
  assert.equal(w.games.word.open.every(Boolean), true)
  assert(!b.cue('wordwin'))
  a.say('yell laxofikazu')
  assert.equal(b.cue('wordwin').word, 'laxofikazu')
  assert.equal(a.d.bag[0], 59)
})
test('Every roulette tooth lands on time, including when two identical numbers follow', async (t) => {
  const { spin } = await import('../public/arcade.js')
  const { w, add } = scene(t)
  const a = add(306),
    b = add(306)
  a.say('spin')
  assert.equal(b.cue('roulette').number, w.wheel)
  assert.equal(b.cue('roulette').previous, 1)
  for (let from = 1; from <= 36; from++)
    for (let n = 1; n <= 36; n++) {
      const { angle, steps, at, end } = spin(from, n)
      assert.equal(at(steps), end)
      assert(Math.abs((angle(end) * 18) / Math.PI - n + 1) < 1e-8)
      for (let i = 0; i <= steps; i++) {
        const actual = (angle(at(i)) * 18) / Math.PI
        assert(Math.abs(actual - (n - 1 - steps + i)) < 1e-8)
        assert(Math.abs(Math.sin(((actual - i - from + 1) * Math.PI) / 36)) < 1e-8)
      }
    }
})
test('A miss preserves the next bounce. The final hop, latch and sleeping shell each resolve once', (t) => {
  const { g, w, add, advance, reset } = scene(t)
  const a = add(298, [0]),
    b = add(298),
    d = add(299),
    c = add(349)
  a.say('ball')
  const ball = w.games.ball
  ball.count = 42
  const before = structuredClone(ball)
  a.say('slap ball')
  assert.deepEqual(ball, before)
  assert.deepEqual(b.cue('glance').trail, ball.history)
  c.say('open box')
  assert.equal(g.description(349).device.cooling, 30000)
  d.say('osmotic')
  w.games.osmo.end = g.now() + 4600
  reset()
  advance(7100)
  assert.deepEqual(b.cue('clearcourt').trail, before.history)
  assert(!w.games.ball)
  assert.equal(d.effects('doze').length, 1)
  assert.equal(c.effects('latch').length, 0)
  advance(23000)
  assert.equal(g.description(349).device.cooling, undefined)
  for (const p of [b, c, d]) g.receive(p, { t: 'resync' })
  advance(1000)
  assert.equal(c.effects('latch').length, 1)
  assert.equal(b.effects('clearcourt').length, 1)
  assert.equal(d.effects('doze').length, 1)
})
test('The wrong ticket returns at the booth without restarting a film', (t) => {
  const { g, w, add, advance } = scene(t)
  const a = add(333, [1, 18, 31]),
    b = add(332),
    c = add(333)
  a.say('feed #1')
  assert.deepEqual(a.d.bag, [1, 18, 31])
  a.say('feed #2')
  const until = w.show.at
  a.say('feed #2')
  assert.equal(w.show.at, until)
  assert.equal(a.effects('refund').length, 2)
  assert.deepEqual(a.d.bag, [1, 31])
  assert(!c.cue('refund'))
  assert(!b.cue('refund'))
  for (let i = 0; i < 5; i++) advance(w.show.at - g.now() + 1)
  assert(!w.show)
  for (const p of [a, b, c]) {
    g.receive(p, { t: 'resync' })
    assert.equal(p.effects('iris').length, 1)
  }
})
test('Converters preserve the intended slot. Responses never expose a veiled item', (t) => {
  const { g, add, w, reset } = scene(t)
  const a = add(137),
    b = add(137)
  for (const [room, k, out] of [
    [137, 130, 128],
    [251, 38, 129],
    [284, 129, 130],
    [331, 2, 18],
    [331, 12, 31],
    [331, 23, 52],
    [349, 25, 24],
    [349, 24, 18],
    [349, 18, 25],
  ]) {
    a.go(room)
    b.go(room)
    reset()
    a.d.bag = [54, k, 0]
    a.say('feed #2')
    assert.deepEqual(a.d.bag, [54, out, 0])
    assert.equal(a.fx('feed').out, out)
    assert.equal(b.fx('feed').out, undefined)
    assert.equal(b.fx('feed').veiled, true)
    assert.deepEqual(
      b.effects().map((m) => m.cue),
      [room === 331 ? 'granfalloon' : 'converter'],
    )
    a.say('feed #3')
    assert.equal(a.fx('feed').bad, true)
    assert.equal(b.effects().length, 1)
  }
  a.go(320)
  b.go(320)
  a.say('feed #3')
  assert(a.cue('misfit') && !b.cue('misfit'))
  assert.equal(w.ring, null)
  a.go(343)
  b.go(342)
  a.d.bag = [1, 10, 16, 40]
  for (let i = 1; i <= 4; i++) a.say('feed #1')
  assert.deepEqual(
    b.effects('winding').map((e) => e.count),
    [1, 2, 3, 4],
  )
  assert.equal(w.coils, false)
  assert.equal(g.description(342).device.stage, 4)
})
test('A failed focus, a successful copy, a warm re-press and the antenna leave different traces', (t) => {
  const { add, w } = scene(t)
  const a = add(285),
    b = add(285)
  w.floor[285] = []
  for (const k of [28, 36, 46]) {
    a.d.bag = [k, 1, 63]
    a.say('aim #1 at #3')
    assert.equal(b.fx('aim').response, 'blur')
    assert(!('out' in b.fx('aim')))
    a.say('aim #1 at #2')
    assert.equal(b.fx('aim').out, 1)
    a.say('aim #1 at #2')
    assert.equal(b.fx('aim').response, 'warm')
    assert(a.log.findLast((m) => m.t === 'pack').warm[0] > 0)
    assert(!('warm' in b.fx('aim')))
  }
  assert.deepEqual(w.floor[285], [1, 1, 1])
  for (const k of [34, 44, 65]) {
    a.d.bag = [k]
    a.say('kick #1')
    assert.equal(b.fx('kick').out, a.d.bag[0])
  }
  a.d.bag = [19, 116]
  a.say('aim #1 at wall')
  assert.equal(b.fx('aim').response, 'fan')
  a.say('aim #2 up')
  assert.equal(b.fx('aim').response, 'antenna')
  a.d.bag.push(54)
  a.say('aim #1 at wall')
  assert(b.fx('aim').veiled && !b.fx('aim').response)
})
test('The panel carries the original message only in text. A whisper never trips the receiver', (t) => {
  const { add, reset } = scene(t)
  const a = add(318, [35]),
    b = add(352, [], 'Passenger'),
    c = add(321),
    d = add(345),
    e = add(290)
  reset()
  a.say('whisper test to Passenger')
  assert(!b.cue('radio'))
  a.say('say testing relay')
  for (const p of [b, c, d]) {
    assert.deepEqual(p.cue('radio'), { t: 'moment', room: p.d.room, cue: 'radio' })
    assert(p.log.some((m) => m.text === 'testing relay'))
  }
  b.say('say reply')
  assert.equal(a.effects('radio').length, 1)
  assert(!e.cue('radio'))
})

test('All eighteen records carry one local reading. Only the study gesture reaches a witness', (t) => {
  const { g, add, reset } = scene(t)
  const a = add(7),
    b = add(7)
  const ids = [
    7,
    24,
    86,
    152,
    172,
    202,
    262,
    294,
    319,
    ...rooms.filter((r) => r.stone !== undefined).map((r) => r.id),
  ]
  assert.equal(ids.length, 18)
  for (const id of ids) {
    a.go(id)
    b.go(id)
    reset()
    a.say(rooms[id].site[1])
    g.receive(a, { t: 'resync' })
    assert.deepEqual(a.effects('reading'), [{ t: 'moment', cue: 'reading', room: id, local: true }])
    assert(!b.cue('reading'))
    assert(b.fx('study').site)
    assert(a.d.notes.some((n) => n.room === id))
    assert(!b.d.notes.some((n) => n.room === id))
  }
})
