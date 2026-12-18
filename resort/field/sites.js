import { touched } from './commons.js'
import { moment, privateMoment, changes, circuits, sequence } from './events.js'
import { station } from './signals.js'
import { cabView, liftCommand, liftPanel, updateLift } from './elevator.js'
import { floors } from './public/lift.js'
import { exhibits } from './public/fixtures.js'
import { dockWalls } from './public/layout.js'
import { recordTitle, recorded, inspectProp, sceneText, film, channelFor } from './descriptions.js'
import { spots, syllables, wins, score, trail } from './public/arcade.js'
import { randomInt } from 'node:crypto'
import { rooms, label, scenes, inscription, statues, landing } from './catalog.js'
import { voices, tellHint, discover, dreamFor, voiceFor } from './devices.js'

const route = [
  286, 296, 294, 292, 285, 289, 290, 291, 286, 296, 297, 298, 300, 287, 299, 287, 300, 302, 303, 301, 300,
  298, 288, 295, 294, 296,
]
// A catch belongs to the same room as the robot. The sweep begins and
// ends halfway down the adjoining streets, just like a walking guest.
export function patrol(g, id) {
  const bot = g.world.gwirg
  if (bot.at !== id) return
  const c = rooms[id].center
  function midpoint(n) {
    const other = rooms[n].center
    return [(other.x - c.x) / 2, (other.z - c.z) / 2]
  }
  return {
    start: bot.from === undefined ? [-0.65, -2.63] : midpoint(bot.from),
    end: midpoint(route[(bot.step + 1) % route.length]),
    duration: 5000,
    elapsed: Math.max(0, Math.min(5000, 5000 + g.now() - bot.next)),
  }
}
// Draw a new 42-hop round. Each phrase ends with an opportunity to
// score, and a light cannot repeat either of its last two positions.
export function courtSequence() {
  const hops = []
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 11; j++) {
      const choices = spots.map((_, n) => n).filter((n) => !hops.slice(-2).includes(n))
      hops.push(choices[randomInt(choices.length)])
    }
    const valid = wins.filter((row) => !hops.slice(-2).includes(row[0]) && hops.at(-1) !== row[1])
    hops.push(...valid[randomInt(valid.length)])
  }
  return hops
}
export function describe(g, id) {
  return sceneText(g, id, lit(g.world, g.now()))
}
const clock = (until, now) => Math.max(0, Math.ceil((until - now) / 1000))
const timeLeft = (until, now) => {
  const s = clock(until, now)
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')
}
const wordMask = (a) => [...a.answer].map((l, i) => (a.open[i] ? l : '_')).join(' ')
const ballTag = (a) => trail(a.history)
const lit = (w, now) => [w.green > 1 && w.greenAt > now, w.sparks, w.lab, w.coils]
export function startSites(now) {
  return {
    wall: false,
    hallLit: false,
    shaft: 0,
    gwirg: { at: 286, step: 0, next: now + 5000 },
    stage: [0, 0, 0],
    sparks: false,
    green: 0,
    greenAt: 0,
    coils: false,
    coil: 0,
    coilTurns: 0,
    lab: false,
    globes: 0,
    ring: null,
    ship: 346,
    lift: null,
    lock: 0,
    lockUntil: 0,
    boxAt: 0,
    orb: false,
    freed: false,
    games: {},
    address: [...landing],
    show: null,
    winners: [],
  }
}
export function paths(g, id) {
  const w = g.world,
    e = { ...rooms[id].exits }
  if (id === 299 && w.wall) e.E = 304
  if (id === 304 && !w.wall) delete e.W
  if (id === 307 && w.lock) return {}
  if (w.lock) for (const d in e) if (e[d] === 307) delete e[d]
  if (id === 351) return { [channelFor(w.ship)]: w.ship }
  const dock = dockWalls[id]
  if (dock) {
    if (w.ship === id) e[dock] = 351
    else delete e[dock]
  }
  return e
}
export function onEntry(g, p) {
  const d = p.d,
    b = d.bag,
    id = d.room
  if (id === 337 && b.includes(2)) {
    g.lose(p, b.indexOf(2), 'steam')
    g.tell(p, 'A mongoo dissolves into a little curl of steam.')
  }
  if (id === 338 && b[2] % 2 === 1 && b[2] !== 117)
    g.tell(p, 'The measuring beam evaporates your ' + label(g.lose(p, 2, 'beam')) + '.')
  if (id === 352) {
    privateMoment(p, 'horizon')
    g.tell(p, 'Set all three coordinates. The panel operator can still hear you.', 'news')
  }
  if (id === 318) g.tell(p, 'The laboratory and coil operators can hear speech from here.')
  if (id === 334) g.tell(p, 'The light will yield to an emergency return.')
}
export function siteView(g, id) {
  const w = g.world,
    now = g.now(),
    a = w.games
  let detail = '',
    actions = [],
    stage = 0,
    lights = []
  switch (id) {
    case 104:
    case 109:
    case 113:
    case 116:
      detail =
        'Sound carries through the hollow stone. Speak nearby, or sustain a note until the statue answers.'
      actions = [
        ['Speak', ':chat'],
        ['Hum a note', 'hum'],
      ]
      break
    case 77:
      actions = [['Step onto the X', 'stand']]
      break
    case 108:
      stage = now < (w.springAt || 0) ? 1 : 0
      detail = stage ? 'The spout is draining.' : 'Bubbles rise through the tubing.'
      actions = [['Drink', 'drink']]
      break
    case 193:
      stage = w.orb ? 1 : 0
      break
    case 238:
      stage = w.freed ? 1 : 0
      detail = stage ? 'The binding vines are empty.' : 'Something green breathes beneath the vines.'
      break
    case 287:
      stage = a.osmo ? 1 : 0
      break
    case 290:
    case 330:
    case 346:
      stage = w.ship === id ? 1 : 0
      detail =
        w.ship === id
          ? 'Docked · Walk through the oval or board here.'
          : 'Call the transporter with the hexagonal slot.'
      if (w.ship === id) actions.push(['Board', 'board'])
      else actions.push(['Use call slot', ':feed'])
      break
    case 291:
      stage = a.word ? 1 : 0
      detail = a.word
        ? wordMask(a.word) + ' · ' + timeLeft(a.word.end, now)
        : 'Win a flungoon. Crack it open for crackers to trade with other guests.'
      actions = a.word ? [['Yell a guess', ':guess']] : [['Drop mongoo to start', 'word']]
      break
    case 293:
    case 335:
    case 340: {
      const panel = liftPanel(g, id)
      detail = panel[0]
      actions = panel[1]
      break
    }
    case 298:
      detail = a.ball
        ? 'Hop ' + a.ball.count + ' / 42 · ' + ballTag(a.ball)
        : 'Slap when the last three lights follow a winning pattern.'
      if (a.ball) stage = a.ball.history.at(-1) + 1
      actions = a.ball ? [['Slap', 'slap ball']] : [['Insert gwingus to start', 'ball']]
      break
    case 299:
      stage = a.osmo ? 1 : 0
      detail = a.osmo
        ? 'It wants a ' + label(a.osmo.want) + ' · ' + clock(a.osmo.end, now) + 's'
        : 'The hemisphere is asleep.'
      actions = a.osmo ? [['Make an offering', ':feed']] : [['Wake it', 'osmotic']]
      break
    case 301:
      stage = w.shaft > now ? 1 : 0
      detail = w.shaft > now ? 'A lift is waiting.' : 'A faint mechanical chattering comes from above.'
      if (w.shaft > now) actions = [['Go up', 'up']]
      else actions = [['Aim an object', ':up']]
      break
    case 316:
      stage = w.shaft > now ? 1 : 0
      break
    case 302:
      stage = w.green
      detail = stage + ' / 3 illuminated'
      actions = [['Concentrate', ':think']]
      break
    case 306:
      detail = w.wheel ? 'Last turn · ' + w.wheel : 'Give the wheel a spin.'
      break
    case 307:
      stage = w.lock
      detail = ['Doors unlocked', 'Doors sealed', 'Floor discharge'][w.lock]
      break
    case 310:
    case 311:
    case 312:
      stage = w.stage[id - 310]
      lights = w.stage.map((n) => n === 3)
      detail = 'Pulse ' + stage + ' / 3' + (w.sparks ? ' · Linked' : '')
      break
    case 318:
      lights = lit(w, now)
      detail = lights.every(Boolean)
        ? 'All four channels ready.'
        : 'Waiting for ' +
          ['the dome', 'the sparks', 'the lab', 'the coils'].filter((name, i) => !lights[i]).join(', ') +
          '.'
      actions = [['Press panel', 'press panel']]
      break
    case 320:
    case 321:
    case 322:
    case 323:
      stage = w.globes
      detail =
        (w.ring === null ? 'Hopper empty' : label(w.ring) + ' inserted') +
        ' · ' +
        stage +
        ' / 5 globes' +
        (w.lab ? ' · Active' : '')
      if (id === 322) actions = ['red', 'purple', 'green', 'yellow', 'blue'].map((n) => [n, 'press ' + n])
      break
    case 332:
    case 333:
      if (w.show) detail = film(w)?.title ?? 'The projector is warming up.'
      break
    case 341:
    case 342:
    case 343:
    case 345:
      stage = w.coil
      detail = 'Charge ' + w.coil + ' / 4' + (w.coils ? ' · Active' : '')
      break
    case 336:
      stage = Number(!!w.hallLit)
      if (stage)
        actions = [
          ['Enter chute', 'chute'],
          ['Turn lights off', 'press switch'],
        ]
      else actions = [['Turn lights on', 'press switch']]
      break
    case 349:
      stage = now < w.boxAt ? 1 : 0
      detail = stage ? 'The box is cooling.' : 'The latch is ready.'
      actions = [
        ['Open box', 'open box'],
        ['Use slot', ':feed'],
      ]
      break
    case 351:
      actions = [
        ['Insert token', ':feed'],
        ['Step out', channelFor(w.ship)],
      ]
      detail = 'Docked · ' + rooms[w.ship].title
      break
    case 352:
      actions = [['Set coordinates', ':coordinates']]
      break
  }
  if (!actions.length && rooms[id].site && rooms[id].site[1] !== 'observe') {
    const [name, cmd] = rooms[id].site
    actions = [[cmd === 'feed' ? 'Insert a part' : name, cmd === 'feed' ? ':feed' : cmd]]
  }
  return {
    record: recordTitle(rooms[id]),
    detail,
    actions,
    stage,
    lights,
    globes: id === 323 ? sequence.slice(0, w.globes) : undefined,
    mask: id === 291 && a.word ? wordMask(a.word) : undefined,
    frame: [332, 333].includes(id) ? film(w)?.frame : undefined,
    screening: id === 332 ? film(w) : undefined,
    projection:
      [332, 333].includes(id) && w.show
        ? {
            elapsed: Math.max(0, (w.show.step ? 20000 : 3800) + now - w.show.at),
            // Distinguish consecutive runs of the same title, including after a tab sleeps.
            until: w.show.at,
          }
        : undefined,
    releaseIn: id === 307 && w.lock ? Math.max(0, w.lockUntil - now) : undefined,
    wind: /^FAZ11[2-9]$/.test(rooms[id].message) || undefined,
    appetite: id === 299 ? a.osmo?.want : undefined,
    flowing: id === 108 && w.springAt > now ? w.springAt - now : undefined,
    cooling: id === 349 && w.boxAt > now ? w.boxAt - now : undefined,
    slot: id === 320 ? w.ring : undefined,
    active: id === 321 ? w.lab : [341, 342, 343, 345].includes(id) ? w.coils : undefined,
    number: id === 306 ? w.wheel : undefined,
    occupied: id >= 310 && id <= 312 ? [310, 311, 312].map((n) => g.inRoom(n).length > 0) : undefined,
    cab: cabView(g, id),
    court: id === 298 && a.ball ? { history: a.ball.history, count: a.ball.count } : undefined,
  }
}
const seats = (g, id) => g.inRoom(id)
const everyone = (g, ids) => ids.forEach((id) => g.touch(id))
const labRooms = [320, 321, 322, 323],
  coilRooms = [341, 342, 343, 345]
function vessel(g, at) {
  const w = g.world,
    old = w.ship
  // The room moves, even when another traveler calls it from a distant dock.
  for (const p of g.inRoom(351)) {
    p.send({ t: 'voyage', trip: 'sail', destination: rooms[at].title })
    // The room number stays 351. Retire commands and footsteps still in
    // flight for the previous landing before the exit changes under them.
    g.locate(p)
  }
  w.ship = at
  everyone(g, [old, at, 351])
  g.say(old, 'The white chamber lifts away.')
  g.say(at, 'A white chamber docks with a soft chirp.')
  // The cabin indicator stays up. Keep the arrival in history without
  // drawing another notice over the door on short phone screens.
  g.say(351, 'Now moored at ' + rooms[at].title + '.', undefined, 'info', undefined, true)
}
function hand(g, p, k) {
  const b = p.d.bag,
    room = p.d.room,
    f = g.world.floor[room]
  if (b.length < 6) b.push(k)
  else if (f.length < 6) {
    f.push(k)
    g.touch(room)
  } else return false
  return true
}
export function siteAction(g, p, verb, arg = '') {
  const before = circuits(g.world)
  const result = station(g, p, verb, arg, operate)
  changes(g, before)
  return result
}
function operate(g, p, verb, arg) {
  const w = g.world,
    d = p.d,
    b = d.bag,
    id = d.room,
    r = rooms[id],
    now = g.now(),
    a = w.games
  const tell = (text, kind) => g.tell(p, text, kind),
    note = (title, t) => g.note(p, title, t)
  const say = (text) => g.say(id, text)
  const refresh = (ids) => everyone(g, [...ids, 318])
  const consume = (i) => g.remove(p, i)
  if (verb === 'feed') {
    const i = g.slot(b, arg.split(' ')[0]),
      k = b[i]
    if (k === undefined) return tell('Choose a held object for the slot.')
    if (id === 291 || id === 298) {
      if ((id === 291 && k !== 2) || (id === 298 && k !== 0)) return tell('The part rolls straight back.')
      return operate(g, p, id === 291 ? 'word' : 'ball', String(i))
    }
    const change = {
      137: [[130, 128]],
      251: [[38, 129]],
      284: [[129, 130]],
      331: [
        [2, 18],
        [12, 31],
        [23, 52],
      ],
      349: [
        [25, 24],
        [24, 18],
        [18, 25],
      ],
    }[id]
    if (change) {
      const out = change.find((row) => row[0] === k)?.[1]
      if (out === undefined) return tell('The part rolls straight back.')
      consume(i)
      b.splice(i, 0, out)
      touched(g, p)
      moment(g, id, id === 331 ? 'granfalloon' : 'converter')

      return note(r.title, 'A ' + label(k) + ' went in and a ' + label(out) + ' came out.')
    }
    if ([290, 330, 346].includes(id)) {
      if (w.ship === id) return tell('The chamber is here. Try BOARD.')
      if (k !== 4) return tell('The ' + label(k) + ' pops back out. The call slot has six straight edges.')
      consume(i)
      touched(g, p)
      vessel(g, id)
      return
    }
    if (id === 351) {
      const at = { 6: 346, 9: 290, 29: 330 }[k]
      if (!at)
        return tell(
          k === 4
            ? 'The wigglesnort is for the call slot outside. This slot is egg-shaped.'
            : 'The ' + label(k) + ' pops back out of the egg-shaped slot.',
        )
      if (at === w.ship)
        return tell('Already docked at ' + rooms[at].title + '. The ' + label(k) + ' pops back out.')
      consume(i)
      vessel(g, at)
      return
    }
    if (id === 299) {
      if (!a.osmo) return tell('The hemisphere is asleep.')
      const want = a.osmo.want
      delete a.osmo
      touched(g, p)
      everyone(g, [287, 299])
      moment(g, id, k === want ? 'hatch' : 'groan')
      if (k !== want) return say('A low groan. The hemisphere pushes the offering back and falls asleep.')
      consume(i)
      hand(g, p, 57)

      return say(d.name + ' satisfied the Osmotic. A little zleen wriggles free.')
    }
    if (id === 320) {
      if (![128, 129, 130].includes(k)) {
        privateMoment(p, 'misfit')
        return tell('Only a smooth ring would fit.')
      }
      if (w.ring !== null) {
        const prev = w.ring
        consume(i)
        hand(g, p, prev)
      } else consume(i)
      moment(g, labRooms, 'clamp', { swap: w.ring !== null })
      touched(g, p)
      w.ring = k
      w.lab = false
      w.globes = 0
      refresh(labRooms)

      return say('The hopper holds a ' + label(k) + '.')
    }
    if (id === 343) {
      if (w.coils) return tell('The coils are already resonating.')
      if (k !== [1, 10, 16, 40][w.coil]) {
        privateMoment(p, 'contour', { shape: w.coil })
        return tell(
          'The feeder rejects this shape. The next outline is ' +
            ['a long bar', 'a warm crystal', 'a bundle of threads', 'a green cube', 'a switch'][w.coil] +
            '.',
        )
      }
      consume(i)
      touched(g, p)
      w.coil++
      moment(g, coilRooms, 'winding', { count: w.coil })
      w.coilTurns = 0
      refresh(coilRooms)

      return say('One more turn of copper glows · ' + w.coil + ' / 4')
    }
    if (id === 333) {
      const iShow = [18, 31, 52].indexOf(k)
      if (iShow < 0 || w.show) {
        privateMoment(p, 'refund')
        return tell(iShow < 0 ? 'The slit smells of old tickets.' : 'A screening is in progress.')
      }
      consume(i)
      touched(g, p)
      w.show = { i: iShow, step: 0, at: now + 3800 }
      moment(g, [332, 333], 'projector')
      everyone(g, [332, 333])
      return tell('The projector coughs to life.')
    }
    return tell('There is no open slot here.')
  }
  if (verb === 'look' || verb === 'read') {
    const line = inspectProp(r, arg, g)
    if (line && (!recorded[id] || r.site?.[1].split(' ')[1] !== arg)) {
      if (exhibits.includes(id)) privateMoment(p, 'reading')
      return tell(line)
    }
    if (
      recorded[id] &&
      (verb === 'read' || arg === r.site?.[1].split(' ')[1] || [7, 202, 294, 262].includes(id))
    ) {
      if (id !== 68) privateMoment(p, 'reading')
      return note(...recorded[id])
    }
    if (id === 332 && w.show?.step) return tell(film(w).text, 'discovery')
  }
  if (r.stone !== undefined && ['read', 'look'].includes(verb)) {
    privateMoment(p, 'reading')
    return note('Marker ' + (r.stone + 1) + ' / 9', inscription(r))
  }
  if ([290, 330, 346].includes(id) && verb === 'board')
    return w.ship === id ? g.enter(p, 351) : tell('The cradle is empty.')
  if (floors.includes(id) && verb === 'lift') return liftCommand(g, p, arg)
  if (statues[id] && (verb === 'statue' || verb === 'hum')) {
    if (p.song) {
      delete p.song
      return tell('The humming fades.')
    }
    p.song = { beat: 0, next: now + 900 }
    return say('A low note rises. Stay with the stone as it resonates.')
  }
  if (id === 77 && verb === 'stand') {
    g.note(p, 'A vision on the platform', scenes[465], { source: 'platform' })
    return { vision: dreamFor(scenes[465]) }
  }
  if (id === 108 && verb === 'drink') {
    if (now < (w.springAt || 0)) return tell('The last bubbles are still rising.')
    touched(g, p)
    w.springAt = now + 60000
    moment(g, 108, 'flow', { on: true })
    g.touch(id)

    g.tell(p, scenes[460], 'info', undefined, undefined, true)
    const text = tellHint(g, p, 50, { source: 'freenish', intro: scenes[460] })
    return { vision: dreamFor(text) }
  }
  if (id === 193 && verb === 'touch') {
    w.orb = true
    g.touch(193)

    note('The voice of the orb', scenes[1350])
    return { voice: voiceFor(scenes[1350]) }
  }
  if (id === 238 && verb === 'look')
    return tell(
      w.freed
        ? 'The binding vines are empty.'
        : 'A dark sphere is carved in the wood. Four rings enclose it.',
    )
  if (id === 291) {
    if (verb === 'word' || verb === 'play' || verb === 'open') {
      if (a.word) return tell(wordMask(a.word))
      const token = b.indexOf(2)
      if (token < 0) return tell('Drop a mongoo into the hole to play.')
      consume(token)
      const answer = Array.from(
        { length: randomInt(2, 6) },
        () => syllables[randomInt(syllables.length)],
      ).join('')
      moment(g, id, 'wordcall')
      a.word = { answer, open: Array(answer.length).fill(false), end: now + 600000 }
      g.touch(id)
      return say('The voice calls for a word. Yell your guess · ' + wordMask(a.word))
    }
    if (verb === 'guess' && a.word) {
      const q = a.word
      if (!/^[a-z]+$/.test(arg)) return tell('Try one word, letters only.')
      const fresh = []
      for (let i = 0; i < q.answer.length; i++)
        if (!q.open[i] && q.answer[i] === arg[i]) {
          q.open[i] = true
          fresh.push(i)
        }
      // The stage only needs positions. Raw guesses stay in the room log.
      if (fresh.length && q.answer !== arg) moment(g, id, 'letters', { fresh, size: q.answer.length })
      g.touch(id)
      if (q.answer !== arg)
        return say((d.timers[62] ? 'A guest' : d.name) + ' yells ' + arg + ' · ' + wordMask(q))
      if (!hand(g, p, 59)) return tell('Clear a space for your prize and yell again.')
      touched(g, p)
      moment(g, id, 'wordwin', { word: q.answer })
      delete a.word

      return say((d.timers[62] ? 'A guest' : d.name) + ' found the word ' + arg + ' and won a flungoon.')
    }
  }
  if (id === 298) {
    if (verb === 'ball' || verb === 'play') {
      if (a.ball) return tell('Watch the last three lights.')
      const token = b.indexOf(0)
      if (token < 0) return tell('Insert a gwingus to start the match.')
      consume(token)
      const hops = courtSequence()
      a.ball = { history: [hops[0]], hops, count: 1, next: now + 7000 }
      moment(g, id, 'serve', { trail: [hops[0]] })
      g.touch(id)
      return say('A new round. First light · ' + ballTag(a.ball))
    }
    if (verb === 'slap') {
      if (!a.ball) return tell('Start a round first.')
      const verdict = score(a.ball.history)
      if (verdict === 'trap') {
        moment(g, id, 'bells', { trail: a.ball.history.slice(-2) })
        delete a.ball
        g.touch(id)
        return say('Two red bells. The trap ends the round.')
      }
      if (verdict !== 'win') {
        moment(g, id, 'glance', { trail: a.ball.history.slice(-1) })
        return say('A glancing blow. The ball spins on.')
      }
      if (!hand(g, p, 55)) return tell('You need space for a prize.')
      touched(g, p)
      moment(g, id, 'victory', { trail: a.ball.history.slice(-3) })
      delete a.ball

      g.touch(id)
      return say(d.name + ' caught the winning sequence and earned a foonprize!')
    }
  }
  if (id === 299 && verb === 'osmotic') {
    if (!a.osmo) {
      a.osmo = { want: randomInt(15), end: now + 330000, next: now + 48000 }
      moment(g, [287, 299], 'hunger', { want: a.osmo.want })
    }
    everyone(g, [287, 299])
    return say('The hemisphere demands a ' + label(a.osmo.want) + '.')
  }
  if (id === 301 && verb === 'up')
    return w.shaft > now
      ? g.enter(p, 316, null, { trip: 'shaft', up: true })
      : tell('The lift needs a guide.')
  if (id === 316 && verb === 'down') return g.enter(p, 301, null, { trip: 'shaft', up: false })
  if (id === 302 && (verb === 'think' || verb === 'green')) {
    if (arg !== 'green') {
      privateMoment(p, 'leaves')
      return tell('You catch the scent of new leaves. Concentrate on a colour.')
    }
    w.green = Math.min(3, w.green + 1)
    w.greenAt = now + 10000
    refresh([302])

    g.say(303, 'A chorus counts to ' + w.green + '.')
    return say('Green lights · ' + w.green + ' / 3')
  }
  if (id === 303 && ['listen', 'hear'].includes(verb))
    return { voice: voiceFor(discover(g, p, 'Hall of Voices', voices)) }
  if (id === 306 && verb === 'spin') {
    touched(g, p)
    const previous = w.wheel || 1
    w.wheel = randomInt(1, 37)
    moment(g, id, 'roulette', { previous, number: w.wheel })
    g.touch(id)
    return say('The wheel stops on ' + w.wheel + '.')
  }
  if (id === 307 && verb === 'press') {
    w.lock = (w.lock + 1) % 3
    w.lockUntil = now + 120000
    refresh([305, 307, 308])

    if (w.lock === 2) {
      moment(g, 307, 'discharge')
      for (const u of seats(g, id))
        if (u.d.consent) {
          g.dropAll(u, 'pulse')
          g.pack(u)
        }
    }
    return say(
      [
        'The locks release.',
        'The doors seal. A two-minute timer starts.',
        'A pulse shakes loose the bags of willing guests.',
      ][w.lock],
    )
  }
  if (id >= 310 && id <= 312 && verb === 'dance') {
    const i = id - 310
    touched(g, p)
    w.stage[i] = (w.stage[i] + 1) % 4
    w.sparks = w.stage.every((n, j) => n === 3 && seats(g, 310 + j).length > 0)
    refresh([310, 311, 312])
    moment(g, id, 'pulses', { count: w.stage[i] })
    g.fx(p, 'dance')
    if (w.sparks) g.announce('All three spark chambers are linked.')
    return say(
      [
        'The floor goes dark.',
        'The floor flashes once.',
        'The floor flashes twice.',
        'The floor flashes three times.',
      ][w.stage[i]],
    )
  }
  if (id === 322 && verb === 'press') {
    if (w.ring === null) return tell('The hopper must be seated first.')
    const color = arg.replace(/ button$/, '')
    touched(g, p)
    const ok = color === sequence[w.globes]
    w.lab = false
    w.globes = ok ? w.globes + 1 : 0
    refresh(labRooms)

    return say(ok ? 'A globe ignites · ' + w.globes + ' / 5' : 'The globes go dark.')
  }
  if (id === 323 && verb === 'look') return tell(w.globes + ' of five globes are lit.')
  if (id === 321 && verb === 'press') {
    if (w.globes !== 5) return tell('The console is waiting for five lights.')
    w.lab = !w.lab
    refresh(labRooms)

    return say(w.lab ? 'The laboratory sends a pulse to the control panel.' : 'The indicator goes dark.')
  }
  if (id === 336 && (verb === 'light' || (verb === 'press' && ['switch', 'light', 'lights'].includes(arg)))) {
    w.hallLit = !w.hallLit
    g.touch(336)

    return say(
      w.hallLit ? 'The stone floor brightens. A chute gleams in the orange light.' : 'The hall falls dark.',
    )
  }
  if (id === 336 && ['chute', 'dropin', 'enter'].includes(verb)) {
    if (!w.hallLit) {
      w.hallLit = true
      g.touch(336)
    }
    d.zleen = !d.zleen

    g.touch(id)
    return say(
      (d.timers[62] ? 'A guest' : d.name) +
        (d.zleen ? ' tumbles out as a zleen!' : ' comes back to human proportions.'),
    )
  }
  if ([341, 342].includes(id) && verb === 'look')
    return tell(w.coil + ' turns are lit. The large feeder stands east of the coils.')
  if (id === 345 && verb === 'press') {
    if (w.coil !== 4) return tell('Four sockets glow faintly. ' + w.coil + ' of 4 are filled.')
    w.coils = true
    refresh(coilRooms)

    return say('The coils report ready.')
  }
  if (id === 349 && (verb === 'open' || verb === 'box')) {
    if (now < w.boxAt) return tell('The box is cooling · ' + clock(w.boxAt, now) + 's')
    const k = w.orb ? 61 : 21
    if (!hand(g, p, k)) return tell('Make a little space first.')
    moment(g, w.orb ? [193, 349] : 349, 'lid', { charged: w.orb })
    touched(g, p)
    w.boxAt = now + 30000
    w.orb = false
    everyone(g, [193, 349])

    return tell('A ' + label(k) + ' slips from the box.')
  }

  if (id === 318 && (verb === 'press' || verb === 'panel')) {
    const reject = (fault, text) => {
      moment(g, [318, 319], 'refused', { fault, ...(fault === 'channels' && { lights: lit(w, now) }) })
      return tell(text)
    }
    if (!lit(w, now).every(Boolean))
      return reject('channels', 'The panel needs all four channels. Listen to the voices below.')
    const crew = seats(g, 319),
      u = crew[0]
    if (crew.length !== 1 || u.d.bag.length !== 1 || u.d.bag[0] !== 117)
      return reject('load', 'The scale next door reports an incorrect load.')
    if (w.ring !== 128) return reject('ring', 'The indicator light blinks blue. Check the ring in the hopper.')
    moment(g, [318, 319], 'transfer')
    w.coil = 0
    w.coils = false
    w.lab = false
    w.globes = 0
    w.ring = null
    refresh([...coilRooms, ...labRooms])
    g.enter(u, 352, null, { trip: 'cross' })
    moment(g, 352, 'transfer')
    g.pack(u)

    return say(u.d.name + ' has crossed the threshold.')
  }
  if (id === 352 && verb === 'submit') {
    if (arg.trim().split(/\s+/).join(' ') !== w.address.join(' ')) {
      privateMoment(p, 'scatter')
      return tell('The signal scatters. Check your inscriptions and verses, then try again.', 'error')
    }
    if (b[0] !== 117 || b.length !== 1) return tell('Hold the green passenger alone.')
    consume(0)
    w.freed = false
    d.wins++
    w.winners.unshift({ name: d.name, when: now })
    w.winners.length = Math.min(10, w.winners.length)
    g.enter(p, 1, null, { trip: 'flight' })

    g.announce(d.name + ' is through! A flight has left the spaceport.')
    note(
      'Departure confirmed',
      'The sky opened just long enough for one flight. You chose to return. The next crew could use your help.',
    )
    return p.send({ t: 'win' })
  }
  if (id === 334 && verb === 'let' && arg.startsWith('there be ')) {
    return tell('A weak field answers. The atlas has an emergency return beacon.')
  }
  return false
}

export function updateSites(g, now) {
  const before = circuits(g.world)
  const w = g.world,
    a = w.games,
    bot = w.gwirg
  if (bot.at !== null && now >= bot.next) {
    const from = bot.at
    bot.from = from
    bot.at = route[(bot.step = (bot.step + 1) % route.length)]
    bot.next = now + 5000
    everyone(g, [from, bot.at])
    const f = w.floor[bot.at]
    if (f.length === 6 && f.at(-1) < 5) {
      moment(g, bot.at, 'vacuum', { index: f.length - 1, scrap: f.pop() })
      g.say(bot.at, 'The custodian vacuums up a loose scrap.')
    }
  }
  if (w.shaft && w.shaft <= now) {
    w.shaft = 0
    moment(g, [301, 316], 'shaft', { on: false })
    everyone(g, [301, 316])
  }
  if (w.lock && w.lockUntil <= now) {
    w.lock = 0
    everyone(g, [305, 307, 308])
  }
  while (w.green > 0 && now >= w.greenAt) {
    w.green--
    w.greenAt += 10000
    everyone(g, [302, 318])
    g.say(303, 'The chorus loses a voice.')
  }
  changes(g, before)
  updateLift(g, now)
  if (a.word && a.word.end <= now) {
    moment(g, 291, 'lostword', { word: a.word.answer })
    g.say(291, 'Time. The lost word was ' + a.word.answer + '.')
    delete a.word
    g.touch(291)
  }
  if (a.osmo) {
    if (now >= a.osmo.end) {
      delete a.osmo
      moment(g, 299, 'doze')
      everyone(g, [287, 299])
      g.say(299, 'The hemisphere falls asleep.')
    } else if (now >= a.osmo.next) {
      a.osmo.next = now + 48000
      moment(g, [299, 287, 304], 'hunger', { want: a.osmo.want })
      for (const n of [299, 287, 304]) g.say(n, 'A low voice calls for a ' + label(a.osmo.want) + '.')
    }
  }
  const ball = a.ball
  if (ball && now >= ball.next) {
    if (++ball.count > 42) {
      moment(g, 298, 'clearcourt', { trail: ball.history.slice() })
      delete a.ball
      g.say(298, 'The scoreboard clears.')
    } else {
      // A saved round from the earlier court can still finish.
      if (!ball.hops) {
        const start = ball.history.slice()
        while (start.length < 42) {
          const choices = spots.map((_, n) => n).filter((n) => !start.slice(-2).includes(n))
          start.push(choices[randomInt(choices.length)])
        }
        ball.hops = Array(ball.count - 1 - ball.history.length)
          .fill(0)
          .concat(start)
      }
      ball.history.push(ball.hops[ball.count - 1])
      if (ball.history.length > 3) ball.history.shift()
      ball.next = now + 7000
      moment(g, 298, 'hop', { trail: ball.history.slice() })
      for (const p of g.inRoom(298))
        p.send({ t: 'line', kind: 'info', text: 'Lights · ' + ballTag(ball), replace: 'court' })
    }
    g.touch(298)
  }
  const s = w.show
  if (s && now >= s.at) {
    if (s.step >= 4) {
      w.show = null
      moment(g, [332, 333], 'iris')
    } else {
      s.step++
      s.at = now + 20000
      const f = film(w)
      // Send actual film information only to people in the hall, not to
      // every spectator in another room as part of their scene prefetch.
      for (const viewer of g.inRoom(332)) {
        g.note(viewer, f.title, f.text, undefined, true)
        g.pack(viewer)
      }
      g.say(333, 'A scene comes into focus on the other side of the west wall.')
    }
    everyone(g, [332, 333])
  }
  for (const [timer, id] of [
    ['springAt', 108],
    ['boxAt', 349],
  ])
    if (w[timer] && now >= w[timer]) {
      w[timer] = 0
      if (id === 108) moment(g, id, 'flow', { on: false })
      else moment(g, id, 'latch')
      g.touch(id)
    }
  // Repaint a visible countdown at one-second resolution.
  const sec = Math.floor(now / 1000)
  if (sec !== g.lastSecond) {
    g.lastSecond = sec
    if (a.word) g.touch(291)
    if (a.osmo) g.touch(299)
  }
}
