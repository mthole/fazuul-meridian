import * as T from './three.js'
import { group, destroy } from './forms.js'
import { frame } from './atelier.js'
import { stationFor } from './fixtures.js'
import { altitude } from './island.js'
import { lifetime } from './orchestra.js'
import { soundEpoch, roomSound } from './sound.js'
import { projector } from './cinema.js'
import { sceneEffect } from './stagecraft.js'
import { atmosphere, weather } from './weather.js'
import { reading } from './readings.js'
import { detail } from './details.js'
import { machinery } from './machinery.js'
import { field } from './arcade.js'
import { rest, flight } from './layout.js'
const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
const clamp = (n, l, h) => Math.max(l, Math.min(h, n))
const anchors = {
  287: [0, 3, 9.9],
  304: [-9.86, 2.21, 0],
  305: [10, 2.3, 0],
  308: [0, 2.3, -10],
  309: [0, 2.3, 10],
  332: [0, 5.44, -10.82],
}
export const courtPoint = (i) => [2.51 * field[i][0], 4.63 - field[i][1] * 1.476, -3.56]
const line = document.querySelector('#broadcast')
const timer = document.querySelector('#sealTimer')
const label = line.querySelector('b'),
  copy = line.querySelector('span')
const frameText = (name, words, kind, point, eye, side = 0) => {
  if (line.hidden) line.hidden = false
  if (line.dataset.cue !== kind) line.dataset.cue = kind
  if (label.textContent !== name) label.textContent = name
  if (copy.textContent !== words) copy.textContent = words
  const p = point.clone().project(eye)
  const film = kind === 'movie'
  const width = Math.min(innerWidth - 36, film ? 512 : 308)
  const x = clamp(
    p.z < 1 && p.z > 0 ? (0.5 + 0.5 * p.x) * innerWidth : 0.5 * innerWidth,
    20 + width / 2,
    innerWidth - 20 - width / 2,
  )
  const y = film
    ? innerHeight * (innerHeight <= 530 ? 0.68 : 0.753)
    : clamp(
        (p.z < 1 && p.z > 0 ? 0.5 - 0.5 * p.y : 0.32) * innerHeight,
        Math.min(146, innerHeight * 0.34),
        innerHeight * 0.53,
      )
  const place =
    'translate3d(' +
    Math.round(x) +
    'px,' +
    Math.round(y) +
    'px,0) translate(-50%,' +
    (film ? '-38%' : '-100%') +
    ')'
  if (line.style.transform !== place) line.style.transform = place
  if (line.dataset.side !== String(side)) line.dataset.side = side
}

// The environment has its own short-lived timeline. A valve can drain while
// someone reads a clue. A reel survives inventory changes, dialogue, and a
// room refresh, but never travels with a guest to the projection booth.
export function roomStage(world, renderer, eye, motion) {
  const active = new Map(),
    pending = [],
    due = new Map()
  let id,
    clock,
    session,
    recharge,
    countdown,
    arrival,
    oldSecond,
    windAt = 0,
    mirrorAt = 0
  const meters = ['station', 'silhouettes', 'pulse']
  function lowerDevice() {
    for (const k of meters) clear(k)
    for (let i = pending.length - 1; i >= 0; i--) if (meters.includes(pending[i].cue)) pending.splice(i, 1)
  }
  function listen() {
    clear('whispers')
    due.set('whispers', performance.now() / 1000 + 7.83)
  }
  function queue(m) {
    if (document.hidden) return
    if (pending.length >= 28) pending.shift()
    pending.push(m)
  }
  function clear(key) {
    const job = active.get(key)
    if (!job) return
    job.sound?.stop()
    job.reset?.()
    destroy(job.root)
    active.delete(key)
  }
  function enter(room) {
    const now = performance.now() / 1000
    if (id !== room.id) {
      for (const k of active.keys()) clear(k)
      due.clear()
      clock = null
      arrival = null
      oldSecond = undefined
      id = room.id
      timer.hidden = line.hidden = true
      if (room.device.wind) due.set('wind', now + 2.86)
    }
    const { projection, releaseIn, flowing } = room.device
    const at = room.received ?? now
    if (clock?.until !== projection?.until) {
      clear('movie')
      clock = projection && { until: projection.until, start: at - projection.elapsed / 1000 }
    }
    countdown = releaseIn > 0 ? at + releaseIn / 1000 : null
    if (!countdown) timer.hidden = true
    // The spout's progress is independent of the last guest who drank.
    if (id === 108) session = flowing ? at + flowing / 1000 : 0
    recharge = flowing || room.device.cooling ? at + (flowing || room.device.cooling) / 1000 : 0
  }
  function play(t, room, art, actor, catalog, live, avatars) {
    if (!actor) return
    const quiet = motion.matches
    const start = (m, key = m.cue) => {
      clear(key)
      if (active.size >= 24) clear([...active.keys()].find((k) => k !== 'movie'))
      const root = group(world)
      root.name = 'moment-' + m.cue
      root.position.copy(art.root.position)
      const s = stationFor(room)
      const dy = id < 285 ? altitude(room.center, s.x, s.z) - root.position.y : 0
      const site = frame(root, room, dy)
      const local = (x, y, z) => vec(x, y, z).add(root.position)
      const at = (x = 0, y = 1.8, z = 0) => site.localToWorld(vec(x, y, z))
      const job = { root, m, start: t, end: t + (m.span ?? lifetime[m.cue] ?? 1.7) }
      const bot = () => art.parts.floats.find((o) => o.kind === 'robot')
      const spot = (i) => {
        const a = rest(room, i)
        return vec(room.center.x + a.x, altitude(room.center, a.x, a.z) + 0.935, room.center.z + a.z)
      }
      let point = anchors[id] ? local(...anchors[id]) : at()
      let points, target
      if (m.cue === 'movie') {
        job.film = projector(root, room.device.screening)
        job.start = clock.start
        job.end = Infinity
      } else {
        const info = {
          root,
          site,
          art,
          m,
          quiet,
          catalog,
          actor,
          eye,
          at,
          local,
          spot,
          bot,
          room,
          courtPoint,
        }
        const effect =
          m.cue === 'reading'
            ? reading(info)
            : (sceneEffect(info) ?? machinery(info) ?? detail(info) ?? weather(info))
        if (effect) {
          job.draw = effect.draw
          job.reset = effect.reset
        }
        if (m.local || m.cue === 'wind') point = actor.root.position.clone()
        if (effect?.point) point = effect.point
        if (effect?.target) target = effect.target
        if (effect?.points) points = effect.points
        if (m.cue === 'tremor') target = point.clone().add(vec(5, 2, -5))
        if (m.cue === 'seam' || m.cue === 'groan' || m.cue === 'hatch')
          point = m.cue === 'seam' ? local(id === 299 ? 9.61 : -9.61, 2.44, 0) : at()
        if (m.cue === 'wordcall' || m.cue === 'wordwin' || m.cue === 'lostword') point = local(-6.1, 3.13, 0)
        if (m.cue === 'letters') {
          points = m.fresh.map((i) => local(-6.19, 3.06, (((m.size - 1) / 2 - i) * 6.4) / m.size))
          point = points[0]
        }
        if (m.cue === 'winding' && id === 342)
          point = local(m.count > 2 ? 6.46 : -6.46, 2.58, m.count % 2 ? -6.91 : 6.91)
        if (m.cue === 'reel' || (m.cue === 'iris' && id === 333)) point = local(-9.78, 0.49, 0)
        if (m.cue === 'projector') target = id === 333 ? local(-9.65, 3, 0) : local(8.36, 3, -6.69)
        if (m.cue === 'motor' || m.cue === 'vacuum' || m.cue === 'dodge') {
          const machine = bot()?.q?.getWorldPosition(vec())
          if (machine) {
            point = m.cue === 'vacuum' ? spot(m.index) : machine
            if (m.cue === 'vacuum') {
              const location = room.patrol ? flight(room.patrol, 2050) : { x: -0.65, z: -2.63 }
              target = local(location.x, 1.42, location.z)
            } else target = machine.clone().add(vec(1.46, 0, 0.21))
          }
        }
        if (m.parts) points = m.parts.map((o) => spot(o.index))
        if (m.trail) {
          points = m.trail.map((i) => local(...courtPoint(i)))
          point = points.at(-1)
        }
        if (m.cue === 'relay') {
          // Match the four conduits, spread across the room for distant listeners.
          points = m.switched.map((i) => at((i - 1.5) * 3.42, 2.8, 0.53))
          point = points[0]
        }
        if (m.cue === 'pulses') point = local(0, 0, 0)
        if (m.cue === 'whispers') target = local(-4, 2, -5)
        if (m.cue === 'wind') target = point.clone().add(vec(1.72, 0, 0.1))
      }
      job.point = point
      if (live && (!job.film || m.frame)) {
        job.epoch = soundEpoch()
        job.sound = roomSound(m, point, target, actor, eye, points)
      }
      active.set(key, job)
    }
    // The destination is installed while the crossing is still on screen.
    // Let the arriving guest hear the full prompt after the ride or Skip.
    if (arrival && live) {
      start(arrival)
      arrival = null
    }
    for (const m of pending)
      if (m.room === id) {
        if (m.cue === 'horizon' && !live) {
          arrival = m
          continue
        }
        if (meters.includes(m.cue)) for (const k of meters) clear(k)
        if (['groan', 'hatch', 'doze'].includes(m.cue)) clear('hunger')
        if (m.cue === 'hunger') clear('doze')
        if (m.cue === 'winding' || m.cue === 'resonate') {
          clear('resonator')
          due.set('resonator', t + 3.47)
        }
        if (m.cue === 'iris') clear('reel')
        if (m.cue === 'pulses') clear('singe')
        if (m.cue === 'projector') clear('iris')
        if (m.cue === 'hop' || m.cue === 'clearcourt') clear('glance')
        if (m.cue === 'glance') clear('hop')
        if (m.cue === 'scatter') clear('horizon')
        if (['wordwin', 'lostword'].includes(m.cue)) {
          clear('wordcall')
          clear('letters')
        }
        start(m)
      }
    pending.length = 0
    const epoch = live ? soundEpoch() : -1
    // Running timelines adopt the server's phase even when Web Audio first
    // unlocks halfway through a scene, or the browser wakes from the background.
    if (id === 332 && clock && !active.has('movie')) {
      start({ cue: 'movie', room: id, elapsed: Math.max(0, t - clock.start), frame: room.device.frame })
    }
    const every = (cue, interval, gain = 1, data) => {
      if (t < (due.get(cue) ?? 0)) return
      due.set(cue, t + interval)
      if (live) start({ cue, room: id, ambient: true, gain, ...data })
    }
    if (live) atmosphere(room, t, due, active, start, avatars)
    if (id === 333 && clock && room.device.frame) every('reel', 2.151, 0.49)
    else clear('reel')
    if ([341, 342, 343, 345].includes(id) && room.device.stage)
      every('resonator', 3.78, id === 342 ? 0.6 : 0.37, { count: room.device.stage })
    else clear('resonator')
    if (recharge) {
      const readout = document.getElementById('recharge')
      const seconds = Math.max(0, Math.ceil(recharge - t))
      if (readout && readout.dataset.left !== String(seconds)) {
        readout.textContent = ' · ' + seconds + 's'
        readout.dataset.left = seconds
      }
      if (id === 349) {
        const fins = art.stone.root.getObjectByName('coolingFins')
        if (fins)
          for (const fin of fins.children) fin.rotation.x = 0.14 + clamp((recharge - t) / 30, 0, 1) * 0.91
      }
    }
    if (id === 238 && !room.device.stage) {
      if (!due.has('breath')) due.set('breath', Math.ceil(t / 5) * 5)
      every('breath', 5)
    } else clear('breath')
    if (id === 108 && session) {
      const stream = art.stone.root.getObjectByName('spout')
      if (stream) {
        const width = 0.19 + 0.81 * clamp((session - t) / 60, 0, 1)
        stream.scale.x = 0.163 * width
        stream.scale.z = 0.163 * width
      }
    }
    if (room.robot) every('motor', 0.684, 0.92)
    else clear('motor')
    if (id === 68) {
      const r = stationFor(room)
      const d = Math.hypot(
        art.root.position.x + r.x - actor.root.position.x,
        art.root.position.z + r.z - actor.root.position.z,
      )
      const examining = document.querySelector('dialog[open][data-page=site]')
      if (examining || d < 5.3) {
        if (examining && !mirrorAt) due.delete('mirror')
        every('mirror', 2.36, examining ? 1.28 : clamp((5.3 - d) / 3, 0.13, 1))
      }
      mirrorAt = !!examining
    }
    if (room.device.wind && live && t >= windAt && t >= due.get('wind')) {
      windAt = t + 126
      due.set('wind', Infinity)
      start({ cue: 'wind', room: id })
    }
    if (id === 303) every('whispers', 7.83, 0.63)
    if (id === 309) every('tapping', 4.69, 0.88)
    if (id === 331) every('idle', 3.31, 0.81)
    if (countdown) {
      const seconds = Math.max(0, Math.ceil(countdown - t))
      if (oldSecond !== seconds) {
        timer.hidden = !seconds
        timer.textContent =
          'Sealed · ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
        if (seconds && oldSecond != null && epoch >= 0) every('tick', 0.54, seconds < 10 ? 0.91 : 0.49)
        oldSecond = seconds
      }
    } else oldSecond = undefined
    let caption = false
    let light = 1
    for (const [k, job] of active) {
      const { m, root } = job
      if (t >= job.end) {
        clear(k)
        continue
      }
      const dt = Math.max(0, t - job.start)
      const beat = job.sound?.beat?.() || 0
      if (job.film) {
        if (job.epoch !== epoch) {
          job.sound?.stop()
          job.epoch = epoch
          if (epoch >= 0 && m.frame) job.sound = roomSound({ ...m, elapsed: dt }, job.point, null, actor, eye)
        }
        const phrase = job.film(renderer, dt, beat, quiet)
        light = m.frame ? 0.49 : 1 - 0.51 * clamp(dt / 3.2, 0, 1)
        if (phrase) {
          const { speaker, words, side } = phrase
          const point = vec(side * 2.83, 1.42, -10.4).add(root.position)
          frameText(speaker, words, 'movie', point, eye, side)
          caption = true
        }
      } else {
        const out = job.draw?.(dt, beat, art, actor, t)
        if (out?.light != null) light = out.light
        if (out?.words) {
          frameText(out.title, out.words, m.cue, out.point || job.point, eye)
          caption = true
        }
      }
    }
    if ((!caption || !live) && !line.hidden) line.hidden = true
    return light
  }
  return { queue, enter, play, lowerDevice, listen }
}
