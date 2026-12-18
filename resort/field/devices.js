import { moment, privateMoment } from './events.js'
import { outcome, publicEffect } from './outcomes.js'
import { randomInt } from 'node:crypto'
import { items, label, rooms, scenes, statues } from './catalog.js'

const generators = new Map([
  [5, 2],
  [14, 1],
  [17, 4],
  [22, 3],
  [27, 0],
])
const duplicators = new Map([
  [28, 15],
  [36, 25],
  [46, 35],
])
const mutants = new Map([
  [34, 25],
  [44, 44],
  [65, 55],
])
// Preserve each discovery as a private entry. A voice, joke or burst of
// shapes that was audible/visible in the room remains a shared event.
const hints = new Map([
  [3, 1300],
  [7, 1301],
  [8, 1302],
  [11, 1303],
  [13, 1304],
  [39, 1305],
  [24, 1306],
  [25, 1307],
  [26, 1308],
  [41, 1309],
  [45, 1310],
  [49, 1311],
  [53, 1312],
  [56, 1313],
  [64, 1317],
  [66, 1318],
  [33, 1319],
])
export const voices = Array.from({ length: 10 }, (_, i) => scenes[890 + i])
const dreams = [1351, 1352, 1353, 1354].map((k) => scenes[k])
export function discover(g, p, title, choices, thought) {
  const unseen = choices.filter((text) => !p.d.notes.some((n) => n.text === text))
  const pool = unseen.length ? unseen : choices
  const text = pool[randomInt(pool.length)]
  g.note(p, title, text, thought)
  return text
}
export function tellHint(g, p, k, thought) {
  if (k === 50) return discover(g, p, 'An echo', dreams, thought)
  const t = scenes[hints.get(k)]
  const staged = !!outcome(k)
  g.note(p, label(k), t, thought, staged)
  if (publicEffect(k)) {
    // Keep the historical scene line when there is no visible performer.
    // A veiled pack must never send a model or its voice metadata.
    for (const u of g.inRoom(p.d.room))
      if (u !== p)
        g.tell(u, t, 'discovery', undefined, undefined, staged && g.visible(u, p) && !p.d.bag.includes(54))
  }
}
export function advanceHeld(g, p) {
  const d = p.d
  for (const key of Object.keys(d.timers)) {
    const k = +key
    if (--d.timers[k] > 0) continue
    delete d.timers[k]
    if (!d.bag.includes(k)) continue
    if (k === 62) {
      g.lose(p, d.bag.indexOf(62), 'cloak')
      g.touch(d.room)
      g.tell(p, 'The light bends back. The three arms vanish with a crack.')
    } else if (k === 49) {
      const i = d.bag.findIndex((v) => v !== 49 && v !== 116 && v !== 117)
      if (i >= 0) g.tell(p, 'The pale field swallows your ' + label(g.lose(p, i, 'wongum')) + '.')
    }
  }
}
// The narrator chooses the image, including the same randomly selected
// narret fragment recorded in the private notebook. No coordinates are sent.
const images = new Map([
  [8, 'coils'],
  [11, 'tower'],
  [49, 'probe'],
  [56, 'hunter'],
  [64, 'statues'],
])
// Bind the recording or model to the actual passage that was drawn. This
// also lets an old notebook replay an earned clue without a new command.
const memories = new Map([...images].map(([k, image]) => [scenes[hints.get(k)], image]))
const echoes = ['particles', 'galaxies', 'dancers', 'stars']
const spoken = new Map([
  [scenes[1350], 'oracle'],
  ...[104, 109, 113, 116].map((room, i) => [statues[room], 'stone' + (i + 1)]),
  ...voices.map((text, i) => [text, 'echo' + i]),
])
export const voiceFor = (text) => spoken.get(text)
export const dreamFor = (text) => (text === scenes[465] ? 'port' : echoes[dreams.indexOf(text)])
export function replayNote(n) {
  const voice = voiceFor(n.text)
  if (voice) return { ...n, voice }
  const vision = memories.get(n.text) ?? dreamFor(n.text)
  return vision ? { ...n, vision } : n
}
export function activate(g, p, verb, i, target = '') {
  const id = p.d.room,
    k = p.d.bag[i]
  const props = { k }
  if (verb === 'aim' && [19, 20, 32, 116].includes(k) && [238, 299, 301, 304].includes(id)) props.site = true
  if (verb === 'aim' && duplicators.has(k)) {
    const j = g.slot(p.d.bag, target)
    if (j >= 0 && j !== i) props.pair = [k, p.d.bag[j]]
  }
  const result = useDevice(g, p, verb, i, target, props)
  if (verb === 'think' && !props.bad) {
    if (k === 50) props.vision = dreamFor(result)
    else if (k === 58) props.vision = target ? 'contact' : 'haze'
    else props.vision = images.get(k)
  }
  if (!props.bad && (verb === 'kick' || verb === 'press')) {
    props.outcome = outcome(k)
    props.publicEffect = publicEffect(k)
  }
  if (id === p.d.room) g.fx(p, verb === 'use' ? 'inspect' : verb, props)
  return result
}
function useDevice(g, p, verb, i, target, props) {
  const d = p.d,
    k = d.bag[i],
    id = d.room,
    f = g.world.floor[id],
    w = g.world
  // Tag the private line itself. Chat, public actions and repeated notes
  // cannot replace the passage being read or disclose it to a witness.
  const thought = verb === 'think' && (images.has(k) || k === 50 || k === 58) ? k : undefined
  const tell = (t) => g.tell(p, t, 'info', undefined, thought),
    fail = (t) => {
      props.bad = true
      g.tell(p, t, 'error')
    },
    note = (t) => g.note(p, label(k), t)
  if (verb === 'use') return tell('Try a physical action. Press, aim, kick, read or think about it.')
  if (!items[k]?.verbs.includes(verb)) return fail('Nothing happens. ' + (items[k]?.look || ''))
  if (d.timers[k] && k !== 62) {
    props.response = 'warm'
    return fail('Still warm. Give it ' + d.timers[k] + ' more turns.')
  }
  if (verb === 'read') {
    if (k === 63) {
      privateMoment(p, id >= 277 && id <= 284 ? 'silhouettes' : 'station')
      return note(
        id >= 277 && id <= 284
          ? 'Three silhouettes brighten. There is a converter at the northern edge.'
          : 'The screen reads the local station number, ' + id + '.',
      )
    }
    return note(scenes[1000 + k] ?? items[k].look)
  }
  if (k === 59) {
    const n = [2, 2, 2, 2, 5, 5, 12][randomInt(7)]
    g.remove(p, i)
    d.crackers += n

    privateMoment(p, 'payout', { count: n })
    return tell(
      'Cracked open · ' +
        n +
        ' crackers. You have ' +
        d.crackers +
        '. Trade with nearby pilots for parts, clues or help. Keep one cracker.',
    )
  }
  if (k === 61) {
    const n = Number(target)
    if (!/^\d{1,3}$/.test(target) || !rooms[n] || (n >= 313 && n <= 319) || [334, 351, 352].includes(n))
      return fail('That address is shielded or invalid.')
    g.enter(p, n, null, { trip: 'jump' })
    return
  }
  if (k === 0) {
    return tell(scenes[1204])
  }
  if (k === 58 && !target) return tell(scenes[1314])
  if (k === 49) d.timers[k] = 5
  if (k === 33) {
    props.consumed = true
    g.remove(p, i)
  }
  if (hints.has(k) || k === 50) return tellHint(g, p, k, thought)
  if (generators.has(k) || duplicators.has(k)) {
    let out = generators.get(k)
    if (out === undefined) {
      const j = g.slot(d.bag, target)
      if (j < 0) return fail('Aim at a second object in your pack.')
      out = d.bag[j]
      if (out >= duplicators.get(k)) {
        props.response = 'blur'
        return fail('The focusing lens cannot hold that much detail.')
      }
    }
    if (f.length >= 6) return fail('No room for another object on the ground.')
    d.timers[k] = 3
    props.i = f.length
    props.out = out
    f.push(out)
    g.touch(id)

    return g.say(id, 'A new ' + label(out) + ' takes shape on the ground.', null, 'discovery')
  }
  if (mutants.has(k)) {
    const n = randomInt(mutants.get(k))
    props.out = n
    d.bag[i] = n

    return tell('The hinge swings inside out. You now hold ' + label(n) + '.')
  }
  if (k === 19 || k === 20) {
    if (![299, 304].includes(id) || !['wall', 'east', 'west', 'e', 'w', ''].includes(target)) {
      props.response = 'fan'
      return tell('A cool beam skims the surface and scatters.')
    }
    if (w.wall !== (k === 19)) moment(g, [299, 304], 'seam', { on: k === 19 })
    w.wall = k === 19
    g.touch(299)
    g.touch(304)

    return g.say(id, w.wall ? 'Ozone hisses from a new passage.' : 'The seam knits closed.')
  }
  if (k === 32) {
    if (id !== 238) {
      privateMoment(p, 'tremor')
      return tell('A tremor passes through the roots, in the northeastern canopy.')
    }
    if (w.freed) return tell('The roots are quiet now.')
    if (f.length >= 6) return fail('Clear the ground first.')
    const index = f.length
    f.push(117)
    w.freed = true
    moment(g, 238, 'uncoil', { index })
    g.touch(id)

    return g.say(id, 'The roots unravel. A limp green creature blinks up at you.', null, 'discovery')
  }
  if (k === 68) {
    props.response = 'snap'
    return tell('Its jaws snap at the sound of a passing motor. Try catching the gwirg when it passes.')
  }
  if (k === 116) {
    if (id !== 301 || target !== 'up') {
      props.response = 'antenna'
      return tell('The antenna longs for darkness overhead.')
    }
    const opened = w.shaft <= g.now()
    w.shaft = g.now() + 90000
    if (opened) moment(g, [301, 316], 'shaft', { on: true })
    g.touch(301)
    g.touch(316)
    g.say(id, 'The lift opens for ninety seconds. Step UP to follow.', p)
    return g.enter(p, 316, null, { trip: 'shaft', up: true })
  }
  if (k === 62) {
    if (d.timers[k]) delete d.timers[k]
    else d.timers[k] = 15
    const on = !!d.timers[k]
    // Ordinary witnesses can finish fading the last visible model at its
    // old position. Only the wearer and nearby detectors hear the switch.
    // No event follows a hidden traveler into the next room.
    privateMoment(p, 'cloak', { on })
    for (const observer of g.inRoom(id)) {
      if (observer === p) continue
      if (observer.d.bag.includes(42)) privateMoment(observer, 'detector', { on })
      else if (on) privateMoment(observer, 'vanish', { who: p.id })
    }
    g.touch(id)
    return tell(d.timers[k] ? 'The floor shows through your boots.' : 'Your outline returns.')
  }
  if (k === 30 || k === 43) {
    if (!d.consent || g.inRoom(id).some((u) => !u.d.consent))
      return fail('Everyone here must enable pranks first.')
    const parts = []
    w.floor[id] = f.filter((a, index) => {
      if (a < 5 || (a >= 55 && !items[a].canSplit)) return true
      parts.push({ index, k: a })
      return false
    })
    moment(g, id, 'pinpricks', { parts })
    if (!parts.length) return tell('The dweezle sputters. Nothing here can collapse.')

    g.touch(id)
    return g.say(id, 'The loose devices collapse into pinpricks of light.')
  }
  const u = g.named(target)
  if (!u || u === p || !g.visible(p, u) || (k !== 58 && u.d.room !== id))
    return fail('Choose another visible player.')
  if (k === 58) return tell(u.d.name + ' · ' + g.description(u.d.room).text)
  props.target = u.id
  if (k === 47) {
    privateMoment(p, 'pulse', { warm: u.last > p.last })
    return tell(u.d.name + '’s pulse is ' + (u.last > p.last ? 'warmer' : 'cooler') + ' than yours.')
  }
  if (!d.consent || !u.d.consent) return fail('Both players must enable pranks.')
  if (k === 60) {
    if (u.d.bag.includes(48)) {
      props.bad = true
      props.response = 'mesh'
      return tell('A fine mesh catches your ray.')
    }
    props.response = g.dropAll(u, 'ray') ? 'burst' : 'full'
    d.timers[k] = 11
  } else if (k === 67) {
    if (d.bag.length >= 6 || !u.d.bag.length) return fail('One pack is too full or too empty.')
    if (u.d.bag.includes(51) || u.d.bag.includes(37)) {
      props.bad = true
      props.response = 'shield'
      return tell('An invisible field stops the beam.')
    }
    props.response = 'grab'
    props.privateOut = u.d.bag.includes(54)
    props.out = g.remove(u, 0)
    d.bag.push(props.out)
  }
  g.pack(u)

  g.tell(u, (g.visible(u, p) ? d.name : 'An unseen guest') + ' aimed a ' + label(k) + ' at you.')
  g.touch(id)
}
