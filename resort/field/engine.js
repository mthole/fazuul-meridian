import { broadcast, callCrew, expireCalls, fadeTraces, readBook, traceView, writeBook } from './commons.js'
import { changeTicket, concourse, sendTicket, stamp } from './standby.js'
import { moment, privateMoment } from './events.js'
import { signal } from './signals.js'
import { cabView, crossSill, leaveLanding, arriveInCar, resumeLift } from './elevator.js'
import { stationFor } from './public/fixtures.js'
import { randomBytes, randomInt } from 'node:crypto'
import { observations, recorded, channelFor } from './descriptions.js'
import {
  wilderness,
  cardinal,
  blockSide,
  colors,
  constrain,
  crossing,
  entersPortal,
  portalSide,
  dockWalls,
  side,
  speed,
  dist,
  worldPoint,
} from './public/layout.js'
import { objects, items, rooms, mapPublic, label, combinations, pair, initialFloor } from './catalog.js'
import { boundary, lead } from './public/paths.js'
import { openRoads } from './geography.js'
import { patrol, startSites, siteView, siteAction, onEntry, updateSites, paths, describe } from './sites.js'
import { inscription, statues, landing, physicalJungle } from './catalog.js'
import { activate, advanceHeld, replayNote, voiceFor } from './devices.js'

const rnd = (n) => randomBytes(n).toString('hex')
const sanitize = (s, n) =>
  typeof s === 'string'
    ? s
        .replace(/[\p{Cc}\p{Cf}]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, n)
    : ''
const personalized = (d) => ({
  name: d.name,
  color: d.color,
  consent: d.consent,
  zleen: d.zleen,
  wins: d.wins,
})
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/\b(the|a|an)\s+/g, '')
    .trim()
const aliases = {
  walk: 'go',
  move: 'go',
  run: 'go',
  wiggle: 'go',
  grab: 'take',
  grasp: 'take',
  snatch: 'take',
  catch: 'take',
  get: 'take',
  pick: 'take',
  collect: 'take',
  discard: 'drop',
  release: 'drop',
  join: 'combine',
  attach: 'combine',
  assemble: 'combine',
  fit: 'combine',
  jam: 'combine',
  connect: 'combine',
  disassemble: 'split',
  break: 'split',
  undo: 'split',
  pull: 'split',
  inspect: 'look',
  examine: 'look',
  describe: 'look',
  see: 'look',
  eye: 'look',
  l: 'look',
  i: 'inventory',
  inv: 'inventory',
  hand: 'give',
  pass: 'give',
  push: 'press',
  flip: 'press',
  turn: 'press',
  hit: 'press',
  point: 'aim',
  direct: 'aim',
  concentrate: 'think',
  stroke: 'touch',
  shout: 'yell',
  scream: 'yell',
  holler: 'yell',
  mutter: 'whisper',
  speak: 'say',
  tell: 'say',
  toss: 'throw',
  fling: 'throw',
  hurl: 'throw',
  chuck: 'throw',
  xray: 'look',
}
const emotes = new Set([
  'dance',
  'bow',
  'wave',
  'laugh',
  'wink',
  'giggle',
  'jump',
  'cheer',
  'sigh',
  'shrug',
  'nod',
  'clap',
  'applaud',
  'smile',
  'blush',
  'yawn',
  'snort',
  'spin',
  'sit',
  'grin',
  'salute',
  'whistle',
])
const directions = { n: 'N', s: 'S', e: 'E', w: 'W', north: 'N', south: 'S', east: 'E', west: 'W' }
const direction = (str) => (Object.hasOwn(directions, str) ? directions[str] : null)

export class Game {
  constructor(db, now = Date.now, spawn = null) {
    this.spawn = spawn
    this.db = db
    this.now = now
    db.exec('CREATE TABLE IF NOT EXISTS field (id TEXT PRIMARY KEY, value TEXT NOT NULL)')
    this.read = db.prepare('SELECT value FROM field WHERE id = ?')
    this.write = db.prepare('INSERT OR REPLACE INTO field (id,value) VALUES (?,?)')
    this.people = new Map()
    this.linesOfSight = new Map()
    this.dirty = new Set()
    this.frames = new Set()
    this.world = this.load('world') || { floor: initialFloor(), ...startSites(now()) }
    this.world.games ??= {}
    // A saved call from the old, instantaneous lift has no physical seats.
    if (this.world.lift && this.world.lift.start == null) this.world.lift = null
    this.world.address = [...landing]
    this.lastSave = now()
    this.lastFrame = now()
    this.save()
  }
  load(k) {
    const a = this.read.get(k)
    return a ? JSON.parse(a.value) : null
  }
  save() {
    this.db.exec('BEGIN IMMEDIATE')
    try {
      this.write.run('world', JSON.stringify(this.world))
      for (const p of this.people.values()) this.write.run(p.key, JSON.stringify(p.d))
      this.db.exec('COMMIT')
      this.lastSave = this.now()
    } catch (e) {
      this.db.exec('ROLLBACK')
      throw e
    }
  }
  join(send, key, previous, initialName) {
    // A dropped phone connection may take two heartbeats to close. Only the
    // same page reconnecting with both its key and last connection ID can resume it.
    const old = this.people.get(previous)
    if (old && old.key === key) {
      this.save()
      this.people.delete(old.id)
      old.retire?.()
    }
    const inUse = Array.from(this.people.values()).some((p) => p.key === key)
    let d = typeof key === 'string' && /^[a-f0-9]{48}$/.test(key) && !inUse ? this.load(key) : null
    const fresh = !d
    if (fresh) {
      key = rnd(24)
      const n = this.inRoom(this.spawn?.room ?? 1).length
      d = {
        room: 1,
        x: 0,
        z: n ? (n % 2 ? -1 : 1) * (1 + (n % 4) * 0.55) : 0,
        angle: -Math.PI / 2,
        ...this.spawn,
        bag: [],
        seen: [],
        learned: [],
        notes: [],
        timers: {},
        visits: 0,
        crackers: 0,
        name: initialName || 'Guest ' + randomInt(100, 1000),
        color: this.people.size % colors.length,
        consent: false,
        wins: 0,
      }
      if (d.room === 1) d.ticket = { mode: 'parts' }
    }
    // Restore only inscriptions this guest previously read on the prototype.
    for (const n of d.notes) {
      if (
        (n.room === 202 && n.title === 'Emergency checklist') ||
        (n.room === 7 && n.title === 'Wall etching') ||
        (n.room === 294 && n.title === 'City survey')
      )
        [n.title, n.text] = recorded[n.room]
      if (
        n.title.startsWith('Marker ') &&
        /^Axis I+ · cut /.test(n.text) &&
        rooms[n.room]?.stone !== undefined
      )
        n.text = inscription(rooms[n.room])
    }
    if (!rooms[d.room]) {
      d.room = 1
      d.x = 5.15
      d.z = 0
      d.angle = -Math.PI / 2
    }
    if (this.named(d.name))
      do {
        d.name = 'Guest ' + randomInt(100, 1000)
      } while (this.named(d.name))
    if (!d.seen.includes(d.room)) d.seen.push(d.room)
    if (!resumeLift(this, d, key)) {
      const layout = this.layout(d.room)
      // Pre-trial saves have no layout flag. A retired trail may now
      // lead somewhere else or end in trees. Resume at its old mouth,
      // keeping the guest's clearing, facing and lateral offset.
      if (Boolean(d.physicalJungle) !== physicalJungle && d.room < 285 && d.room !== 1) {
        const dir = blockSide(d.x, d.z),
          road = layout.roads[dir]
        if (!road || road.curve || (physicalJungle && rooms[d.room].archivedExits[dir] !== road.id)) {
          const { x, z } = cardinal[dir]
          const over = Math.max(0, d.x * x + d.z * z - (lead - 0.5))
          d.x -= x * over
          d.z -= z * over
        }
      }
      constrain(d, layout)
      this.spaceFor(d)
      // A saved position on an older, longer trail must still be on this
      // side of the crossing. Only actual travel should advance the game.
      const gate = crossing(d, layout.roads)
      if (gate && (layout.roads[gate].curve || (d.room < 285 && layout.roads[gate].id < 285))) {
        const { x, z } = cardinal[gate]
        const over = d.x * x + d.z * z - boundary(layout.roads[gate]) + 0.12
        d.x -= x * over
        d.z -= z * over
      }
    }
    d.physicalJungle = physicalJungle
    const p = { send, key, d, id: rnd(6), energy: 1, last: this.now(), social: 0, token: 0 }
    this.people.set(p.id, p)
    send({ t: 'hello', id: p.id, key, fresh })
    this.pack(p)
    this.locate(p)
    this.touch(d.room)
    this.online()
    if (!d.timers[62]) this.say(d.room, d.name + ' arrives in a shimmer of static.', p)
    if (fresh && d.room === 1)
      this.tell(
        p,
        'You arrived on Fazuul for a seven-day holiday. The resort staff are missing. Guests can beam in, but the return beam is offline.',
        'info',
        undefined,
        undefined,
        true,
      )
    else if (!fresh) this.tell(p, 'Welcome back, ' + d.name + '.')
    this.flush()
    if (fresh && d.room === 1) privateMoment(p, 'arrivalStatic')
    this.save()
    return p
  }
  leave(p) {
    if (!this.people.has(p.id)) return
    this.save()
    // Send the last gesture before the roster removes its model, to the
    // same witnesses as the departure line. A resumed socket skips leave.
    for (const u of this.inRoom(p.d.room))
      if (u !== p && this.visible(u, p)) privateMoment(u, 'disconnect', { who: p.id })
    this.people.delete(p.id)
    this.describeAction(p, 'fades from view.')
    this.touch(p.d.room)
    this.online()
    this.flush()
  }
  named(name) {
    const key = String(name ?? '')
      .trim()
      .toLowerCase()
    return this.people.get(key) ?? [...this.people.values()].find((u) => u.d.name.toLowerCase() === key)
  }
  inRoom(id) {
    return [...this.people.values()].filter((p) => p.d.room === id)
  }
  spaceFor(d) {
    const others = this.inRoom(d.room).filter((p) => p.d !== d)
    if (!others.length) return
    for (const depth of [0, 1.35, 2.7, 4.05])
      for (const offset of [0, 1.36, -1.36, 2.72, -2.72, 4.08, -4.08]) {
        const a = d.angle
        const pos = constrain(
          {
            x: d.x + Math.cos(a) * offset + Math.sin(a) * depth,
            z: d.z + Math.sin(a) * offset - Math.cos(a) * depth,
          },
          this.layout(d.room),
        )
        if (others.every((p) => dist(p.d, pos) > 1.15)) {
          Object.assign(d, pos)
          return
        }
      }
  }
  exits(id) {
    return paths(this, id)
  }
  layout(id) {
    const r = rooms[id],
      exits = this.exits(id)
    return {
      id,
      exits,
      site: id === 336 && !this.world.hallLit ? ['Light switch', 'press switch'] : r.site,
      roads: openRoads(r, exits),
      device: { cab: cabView(this, id) },
    }
  }
  // Follow only walkable, unlocked streets. A cabin, a sealed wall or an
  // unseen person on the other side of a lock must never leak into a sightline.
  surroundings(id) {
    // Four crossings cover the visible streets, plus lookahead at the end
    // of long bends. The wall and lock are the only dynamic walking gates.
    const key = id * 4 + Number(!!this.world.wall) * 2 + Number(!!this.world.lock)
    if (this.linesOfSight.has(key)) return this.linesOfSight.get(key)
    const result = [],
      seen = new Set([id]),
      queue = [[id, 0]]
    for (const [at, depth] of queue) {
      if (depth >= 4) continue
      for (const { id: n } of Object.values(this.layout(at).roads)) {
        if (seen.has(n)) continue
        seen.add(n)
        result.push(n)
        queue.push([n, depth + 1])
      }
    }
    this.linesOfSight.set(key, result)
    return result
  }
  online() {
    broadcast(this)
  }
  note(p, title, text, thought, staged) {
    if (!p.d.notes.some((x) => x.title === title && x.text === text)) {
      p.d.notes.push({ title, text, room: p.d.room })
      if (p.d.notes.length > 120) {
        // Protect both the monoliths and the verses needed to interpret them.
        const drop = p.d.notes.findIndex((n) => !/^(Marker |Stone voice · )/.test(n.title))
        p.d.notes.splice(Math.max(0, drop), 1)
      }
    }
    stamp(p, title, thought)
    this.tell(p, text, 'discovery', undefined, thought, staged)
  }
  tell(p, text, kind = 'info', from, thought, staged) {
    const voice = kind === 'discovery' && voiceFor(text)
    p.send({ t: 'line', text, kind, from, thought, staged, ...(voice && { voice }) })
  }
  say(id, text, skip, kind, from, staged) {
    for (const u of this.inRoom(id)) if (u !== skip) this.tell(u, text, kind, from, undefined, staged)
  }
  announce(text) {
    for (const u of this.people.values()) this.tell(u, text, 'news')
  }
  fx(p, what, props) {
    if (p.d.ticket?.mode === 'parts' && props?.k === 0 && !props.bad) {
      if (what === 'take') p.button = p.d.room
      if (what === 'press') delete p.button
    }
    signal(this, p, what, props)
  }
  pulse(room, what, voice) {
    for (const u of this.inRoom(room))
      u.send({ t: 'fx', room, what, site: true, ...(voice ? { voice } : {}) })
  }
  describeAction(p, text) {
    for (const u of this.inRoom(p.d.room))
      if (u !== p && this.visible(u, p)) this.tell(u, p.d.name + ' ' + text)
  }
  touch(id) {
    if (id >= 310 && id <= 312) for (let i = 310; i <= 312; i++) this.dirty.add(i)
    this.dirty.add(id)
    this.frames.add(id)
  }
  pack(p) {
    const a = p.d
    const losses = p.losses
    delete p.losses
    const charted = new Set(a.seen.filter((id) => !wilderness(id)))
    p.send({
      t: 'pack',
      places: a.seen.length,
      bag: a.bag,
      learned: a.learned,
      notes: a.notes.map(replayNote),
      ...(losses && { losses: losses.map(({ k, slot, cause }) => ({ k, slot, cause })) }),
      crackers: a.crackers,
      profile: personalized(a),
      seen: [...charted].map((id) => ({
        ...mapPublic(rooms[id]),
        exits: Object.fromEntries(Object.entries(this.exits(id)).filter(([, n]) => charted.has(n))),
        lengths: Object.fromEntries(
          Object.entries(this.layout(id).roads)
            .filter(([, road]) => charted.has(road.id))
            .map(([d, road]) => [d, Math.round(road.length * 100) / 100]),
        ),
      })),
      recipes: a.learned.map((k) => [k, objects[k].components]),
      warm: a.bag.map((k) => (k === 62 ? 0 : a.timers[k] || 0)),
      invisible: !!a.timers[62],
      humming: !!p.song,
      riding: this.world.lift?.riders.includes(p.key) ?? false,
      guide: a.liftWalk?.kind,
    })
    sendTicket(this, p)
  }
  locate(p, via, renew = true) {
    const { room, x, z, angle } = p.d
    if (renew) ++p.token
    p.send({ t: 'position', room, x, z, angle, via, token: p.token })
  }
  description(id) {
    const r = rooms[id],
      visible = this.exits(id)
    return {
      t: 'room',
      ...mapPublic(r),
      text: describe(this, id),
      cue: r.cue,
      observations: observations(r, this),
      site: id === this.world.ship ? ['Transporter', 'board'] : r.site,
      props: r.props,
      exits: Object.fromEntries(Object.entries(visible).map(([d, k]) => [d, mapPublic(rooms[k])])),
      roads: openRoads(r, visible),
      items: this.world.floor[id],
      robot: this.world.gwirg.at === id,
      patrol: patrol(this, id),
      device: siteView(this, id),
      trace: traceView(this, id),
    }
  }
  flush() {
    if (expireCalls(this)) this.online()
    if (this.dirty.size) {
      const states = new Map()
      const get = (id) => {
        if (!states.has(id)) states.set(id, this.description(id))
        return states.get(id)
      }
      for (const id of new Set([...this.people.values()].map((p) => p.d.room))) {
        const listeners = this.inRoom(id),
          changed = this.dirty.has(id)
        if (changed)
          for (const p of listeners) {
            const book = readBook(this, p)
            p.send(book ? { ...get(id), book } : get(id))
          }
        const ids = this.surroundings(id)
        const refresh = changed || ids.some((n) => this.dirty.has(n))
        if (!refresh) continue
        // No puzzle transcript, notes, unvisited map or remote inventory is
        // required to draw geometry on the next block.
        // A new guest gets a full ring. Thereafter only entering or
        // changed blocks cross the socket. Never send another player's bag.
        const fresh = ids.filter((n) => this.dirty.has(n) || listeners.some((p) => !p.district?.has(n)))
        const blocks = fresh.map((n) => {
          const { id, title, center, zone, items, robot, patrol, site, roads, exits, device, cue } = get(n)
          return {
            id,
            title,
            center,
            zone,
            items,
            robot,
            patrol,
            cue,
            site,
            roads,
            exits,
            device: {
              mask: device.mask,
              active: device.active,
              globes: device.globes,
              slot: device.slot,
              number: device.number,
              frame: device.frame,
              occupied: device.occupied,
              cab: device.cab,
              stage: device.stage,
              lights: device.lights,
              detail: [290, 298, 330, 346].includes(id) ? device.detail : '',
              court: device.court,
            },
          }
        })
        const next = new Set(ids)
        for (const p of listeners) {
          const delta = p.district
            ? blocks.filter((b) => this.dirty.has(b.id) || !p.district.has(b.id))
            : blocks
          if (delta.length || changed || p.district?.size !== next.size) {
            const ok = p.send({ t: 'district', room: id, area: ids, blocks: delta })
            p.district = ok === false ? undefined : next
          }
        }
      }
      if ([...this.dirty].some(concourse))
        for (const p of this.people.values())
          if (p.d.ticket?.mode === 'parts' && concourse(p.d.room)) sendTicket(this, p)
      this.dirty.clear()
    }
    this.sendFrames()
  }
  visible(p, u) {
    return p === u || !u.d.timers[62] || p.d.bag.includes(42)
  }
  sendFrames() {
    if (!this.frames.size) return
    const guests = [...this.people.values()]
    const portrait = ({ id, d }) => ({
      id,
      x: d.x,
      z: d.z,
      angle: d.angle,
      ...personalized(d),
      ghost: !!d.timers[62],
    })
    const neighborhoods = new Map()
    for (const p of guests) {
      const room = p.d.room
      if (!neighborhoods.has(room)) neighborhoods.set(room, new Set(this.surroundings(room)))
      const near = neighborhoods.get(room)
      if (!this.frames.has(room) && ![...near].some((n) => this.frames.has(n))) continue
      const visitors = [],
        passers = []
      for (const u of guests) {
        if (!this.visible(p, u)) continue
        if (u.d.room === room) visitors.push(portrait(u))
        else if (near.has(u.d.room))
          passers.push({ ...portrait(u), room: u.d.room, ...worldPoint(rooms[u.d.room], u.d) })
      }
      // Echo only the listener’s movement state. A skipped final position
      // or pack update must not leave a browser steering a finished walk.
      p.send({
        t: 'frame',
        room,
        visitors,
        passers,
        token: p.token,
        guide: p.d.liftWalk?.kind,
        riding: this.world.lift?.riders.includes(p.key) ?? false,
      })
    }
    this.frames.clear()
  }
  enter(p, id, facing, opts = {}) {
    if (!rooms[id]) return this.tell(p, 'There is no trail in that direction.')
    const a = p.d,
      prev = a.room
    // Only discontinuous journeys use a vehicle. Ordinary strides still cross
    // the same continuous terrain, with no animation or extra round trip.
    const trip = opts.trip || (id === 351 ? 'board' : prev === 351 && facing ? 'exit' : null)
    const passage = trip
      ? { trip, up: opts.up, to: id, destination: rooms[id].title, crew: opts.crew }
      : undefined
    if (!opts.stride && id !== prev) this.fx(p, 'depart', passage)
    // Fellow riders have not parted company. Only bystanders see
    // departure and arrival notices for each member of a shared lift.
    const report = (room, text) => {
      if (a.timers[62]) return
      for (const u of this.inRoom(room))
        if (u !== p && !opts.crew?.includes(u))
          this.tell(u, text, 'info', undefined, undefined, trip === 'lift')
    }
    report(
      prev,
      a.name +
        ' ' +
        (a.zleen ? 'wriggles' : 'leaves') +
        (facing ? ' ' + cardinal[facing].label.toLowerCase() : '') +
        '.',
    )
    delete p.song
    leaveLanding(this, p)
    a.room = id
    if (opts.stride) {
      const delta = side(facing, opts.stride)
      a.x -= delta.x
      a.z -= delta.z
    } else if (trip === 'lift') {
      arriveInCar(a, opts.slot, this.now())
      p.energy = 0
      p.last = this.now()
    } else {
      // Match the direction of the landing. In 335, the generic southern
      // spawn would leave the camera wedged against the very low side wall.
      const heading =
        facing ||
        (trip === 'board'
          ? dockWalls[this.world.ship]
          : trip && { 335: 'E', 340: 'N', 301: 'S', 316: 'S' }[id])
      const start = heading
        ? side(heading, facing ? -4.42 : -3.02)
        : { x: id === 1 ? 3.75 : 0, z: id === 1 ? 0 : trip && id === 293 ? 1.26 : 4.42 }
      Object.assign(a, start, { angle: heading ? cardinal[heading].angle : id === 1 ? -Math.PI / 2 : 0 })
      if (trip) constrain(a, this.layout(id))
      this.spaceFor(a)
      if (trip === 'board') {
        const slot = stationFor(rooms[id])
        a.angle = Math.atan2(slot.x - a.x, a.z - slot.z)
      }
      p.energy = 0
      p.last = this.now()
    }
    if (!a.seen.includes(id)) a.seen.push(id)
    a.visits++
    this.locate(p, opts.stride ? facing : undefined)
    this.touch(prev)
    this.touch(id)
    report(id, a.name + ' arrives.')
    if (!opts.silent) onEntry(this, p)
    if (!opts.stride && id !== prev) this.fx(p, id === 352 ? 'launch' : 'arrive', passage)
  }
  move(p, m) {
    if (p.d.liftWalk) return
    if (m.token !== p.token || ![m.x, m.z, m.angle].every(Number.isFinite) || Math.abs(m.angle) > 1000) return
    const d = p.d,
      dt = Math.max(0, this.now() - p.last)
    p.last = this.now()
    p.energy = Math.min(2.6, p.energy + dt * 0.001 * speed * 1.12)
    const len = dist(m, d)
    if (len > p.energy + 0.03) return this.locate(p)
    p.energy = Math.max(0, p.energy - len)
    const layout = this.layout(d.room)
    const next = constrain({ x: m.x, z: m.z }, layout, d)
    const adjust = dist(next, m) > 0.035
    const door = portalSide(layout)
    const doorway = entersPortal(d, next, door) && door
    Object.assign(d, next, { angle: m.angle })
    const gate = crossing(d, layout.roads)
    if (gate || doorway) {
      advanceHeld(this, p)
      if (doorway) this.enter(p, layout.exits[doorway], doorway)
      else this.enter(p, layout.roads[gate].id, gate, { stride: layout.roads[gate].length })
      this.save()
      this.pack(p)
      this.flush()
      return
    }
    crossSill(this, p)
    if (adjust) this.locate(p)
    this.frames.add(d.room)
  }
  answerStone(id) {
    this.pulse(id, 'answer', voiceFor(statues[id]))
    for (const u of this.inRoom(id)) {
      delete u.song
      this.note(u, 'Stone voice · ' + rooms[id].title, statues[id])
      this.pack(u)
    }
  }
  tick() {
    const now = this.now()
    if (this.people.size) {
      updateSites(this, now)
      // Talking gets one traditional 1 in 16 chance. Sustaining a note is
      // a bounded alternative to spamming the public chat. It needs one turn.
      for (const p of this.people.values()) {
        const s = p.song
        if (!s) continue
        if (!statues[p.d.room]) {
          delete p.song
          continue
        }
        if (now < s.next) continue
        ++s.beat
        s.next = now + 900
        if (s.beat >= 16 || randomInt(16) === 0) this.answerStone(p.d.room)
        else if (s.beat % 4 === 0) this.fx(p, 'hum', { site: true })
      }
      if (now - this.lastFrame >= 1800) {
        fadeTraces(this)
        for (const u of this.people.values()) this.frames.add(u.d.room)
        this.lastFrame = now
      }
      this.flush()
      if (now - this.lastSave > 12000) this.save()
    }
  }
  receive(p, m) {
    if (!this.people.has(p.id) || !m || typeof m !== 'object') return
    if (m.t === 'move') return this.move(p, m)
    // If an overloaded socket missed part of the arrival, repeat just the
    // authoritative view. Never run a command, spend a token or enter again.
    if (m.t === 'resync') {
      if (p.nextSync > this.now()) return
      p.nextSync = this.now() + 1500
      p.district = undefined
      // A repeat must not invalidate an action sent as the landing opens.
      this.locate(p, undefined, false)
      p.lastTicket = undefined
      this.pack(p)
      this.touch(p.d.room)
      return this.flush()
    }
    if (m.t === 'ticket') return changeTicket(this, p, m)
    if (m.t === 'book') return writeBook(this, p, m)
    if (m.t === 'crew') return callCrew(this, p, m)
    if (m.t === 'profile') {
      const s = sanitize(m.name, 16)
      if (
        s.length < 3 ||
        !/^[\p{L}\p{N} .'_-]+$/u.test(s) ||
        s.toLowerCase() === 'sysop' ||
        !Number.isInteger(m.color) ||
        !colors[m.color]
      )
        return this.tell(p, 'Use a name with 3–16 letters, spaces or numbers.', 'error')
      const other = this.named(s)
      if (other && other !== p) return this.tell(p, 'That display name is taken.', 'error')
      Object.assign(p.d, { name: s, color: m.color, consent: m.consent === true })
      this.touch(p.d.room)
      if (p.call || p.answer) this.online()
      this.fx(p, 'salute', { local: true })
      this.tell(p, 'Passenger record saved.')
    } else if (m.t === 'cmd') {
      const input = sanitize(m.text, 200)
      if (!input) return
      if (m.token !== undefined && m.token !== p.token) return
      if (m.bag && String(p.d.bag) !== String(m.bag))
        return this.tell(p, 'Your pack changed. Select the object again.')
      if (m.floor && String(this.world.floor[p.d.room]) !== String(m.floor))
        return this.tell(p, 'The floor changed. Look again.')
      this.command(p, input)
    } else return
    this.save()
    this.pack(p)
    this.flush()
  }
  // One grammar for the terminal and touch commands. Numeric slots disambiguate
  // objects with a shared printed name and different properties.
  slot(list, str) {
    const word = normalize(str || '')
    if (/^#?[1-6]$/.test(word)) {
      const i = Number(word.replace('#', '')) - 1
      return i < list.length ? i : -1
    }
    return list.findIndex((k) => label(k).toLowerCase() === word)
  }
  learn(p, k) {
    if (objects[k]?.components && !p.d.learned.includes(k)) p.d.learned.push(k)
  }
  remove(p, i) {
    const k = p.d.bag.splice(i, 1)[0]
    if (!p.d.bag.includes(k)) delete p.d.timers[k]
    return k
  }
  // A single stride may expire a field and cross a detector. Resolve
  // the old slot before compaction, including duplicates. This queue lives
  // on the connection only. A resync or reconnect must never play it back.
  lose(p, i, cause) {
    const losses = (p.losses ??= [])
    let slot = i
    for (const earlier of losses.slice().reverse()) if (earlier.i <= slot) slot++
    const k = this.remove(p, i)
    losses.push({ k, slot, cause, i })
    this.fx(p, 'loss', { cause })
    return k
  }
  deposit(p, i) {
    const floor = this.world.floor[p.d.room]
    if (floor.length === 6 || i < 0 || i >= p.d.bag.length) return false
    floor.push(this.remove(p, i))
    this.touch(p.d.room)
    return true
  }
  dropAll(p, trigger) {
    const f = this.world.floor[p.d.room],
      first = f.length
    while (this.deposit(p, 0)) {}
    const n = f.length - first
    if (n) this.fx(p, 'drop', { k: f[first], i: first, n, trigger })
    return n
  }
  speak(p, verb, arg) {
    // Permit a whisper and quick follow-up without lifting the sustained limit.
    const time = this.now()
    if (p.social > time + 400) return this.tell(p, 'Give the channel a moment.', 'error')
    p.social = Math.max(p.social, time) + 400
    const d = p.d,
      id = d.room
    let text = arg
    if (d.zleen)
      text = text
        .split(' ')
        .map((x, i) => (i % 3 === 1 ? 'snrrf' : x))
        .join(' ')
    if (verb === 'whisper') {
      const match = arg.match(/^(.+)\s+to\s+([a-f0-9]{12})$/i) ?? arg.match(/^(.+)\s+to\s+(.+)$/i)
      const u = match && this.named(match[2])
      if (!u || u === p || (!d.bag.includes(35) && u.d.room !== id) || !this.visible(p, u))
        return this.tell(p, 'Whisper a message to someone here.')
      this.fx(p, 'whisper', { target: u.id })
      this.tell(u, match[1], 'private', d.name)
      this.tell(p, match[1], 'private', 'To ' + u.d.name)
      return
    }
    if (!text) return this.tell(p, 'What do you want to say?')
    const loud = verb === 'yell'
    if (loud && id === 291 && this.world.games.word) return siteAction(this, p, 'guess', text.toLowerCase())
    this.fx(p, verb)
    const from = d.timers[62] ? 'An unseen voice' : d.name
    this.say(id, loud ? text.toUpperCase() : text, null, 'chat', from)
    const near = new Set(Object.values(this.exits(id)))
    if (loud) for (const at of [...near]) for (const n of Object.values(this.exits(at))) near.add(n)
    if (id === 318) {
      near.add(321)
      near.add(345)
      near.add(352)
    }
    if (id === 352) near.add(318)
    // Only the live receivers hear the carrier. Never put the text in a cue.
    if (id === 318 || id === 352) moment(this, id === 352 ? 318 : [321, 345, 352], 'radio')
    near.delete(id)
    for (const n of near) this.say(n, text, null, 'distant', from + ' · ' + rooms[id].title)
    if (statues[id] && randomInt(16) === 0) this.answerStone(id)
  }
  command(p, input) {
    const d = p.d,
      id = d.room,
      b = d.bag,
      f = this.world.floor[id]
    const tell = (text, kind) => this.tell(p, text, kind),
      fail = (t, action = 'miss', props = {}) => {
        this.fx(p, action, { ...props, bad: true, local: true })
        return tell(t, 'error')
      }
    const text = input
      .replace(/^\//, '')
      .replace(/^pick up\s/i, 'take ')
      .replace(/^take apart\s/i, 'split ')
    let [raw, ...words] = text.split(' ')
    raw = raw.toLowerCase()
    let verb = Object.hasOwn(aliases, raw) ? aliases[raw] : raw
    let arg = normalize(words.join(' '))
    // A display name can contain an article, such as The Red Queen.
    if (verb === 'think' || verb === 'aim') {
      const to = words.join(' ').match(/^(.+?)\s+at\s+(.+)$/i)
      if (to && this.named(to[2])) arg = normalize(to[1]) + ' at ' + this.named(to[2]).id
    }
    if (verb === 'put' || verb === 'stick') verb = / (?:in|into|inside) /.test(arg) ? 'feed' : 'combine'
    if (verb === 'press') arg = arg.replace(/^(?:the )?button (?:on|of) /, '')
    if (verb === 'split') arg = arg.replace(/ apart$/, '')
    if (verb === 'go') verb = arg
    if (id === 352 && /^\d+(?:\s+\d+){2}$/.test(text)) return siteAction(this, p, 'submit', text)
    // 'South' was the prototype's universal disembark command. Keep the
    // shortcut for existing players while showing the original door bearings.
    const stepOut =
      id === 351 &&
      (direction(verb) === 'S' ||
        ['exit', 'out', 'disembark', 'leave'].includes(verb) ||
        (verb === 'step' && arg === 'out'))
    const dir = stepOut ? channelFor(this.world.ship) : direction(verb)
    if (['say', 'yell', 'whisper'].includes(verb)) return this.speak(p, verb, words.join(' '))
    if (verb === 'help' || verb === '?') return p.send({ t: 'open', view: 'help' })
    if (verb === 'map' || verb === 'notebook') return p.send({ t: 'open', view: verb })
    if (verb === 'inventory' || verb === 'pack')
      return tell(
        (b.length ? b.map((k, i) => i + 1 + ' ' + label(k)).join(' · ') : 'Your hands are empty.') +
          ' · ' +
          d.crackers +
          ' crackers.',
      )
    if (verb === 'look' && !arg) return p.send({ t: 'open', view: 'room' })
    if (verb === 'return' && arg === 'to port') {
      if (id === 352) {
        if (!b.includes(117) && f.includes(117) && b.length < 6) b.push(f.splice(f.indexOf(117), 1)[0])
        this.say(318, d.name + ' has recalled the transfer to the spaceport.')
      }
      this.enter(p, 1, null, { trip: 'beacon' })
      return tell('An emergency beacon pulls you back to the spaceport.')
    }
    if (id === 352 && verb === 'drop')
      return fail('There is no floor here. Keep the passenger or return to port.')
    advanceHeld(this, p)
    if (dir) {
      const dest = this.exits(id)[dir]
      if (dest === undefined) return fail('No way ' + cardinal[dir].label.toLowerCase() + '.')
      return this.enter(p, dest, dir)
    }
    if (verb === 'take') {
      if (b.length >= 6) return fail('All six slots are occupied.')
      const rob = this.world.gwirg
      if (arg === 'gwirg' && rob.at === id) {
        const i = b.indexOf(68)
        if (i < 0) {
          moment(this, id, 'dodge')
          return fail('The robot dances beyond reach. Something inside it rattles.', 'take', {
            k: 116,
            bot: true,
          })
        }
        this.remove(p, i)
        b.push(116)
        this.fx(p, 'take', { k: 116, bot: true })
        rob.at = null
        this.touch(id)
        return this.note(
          p,
          'Captured',
          'The gwirg swallowed the quilbert. Its antenna points straight up when the light goes out.',
        )
      }
      const i = this.slot(f, arg)
      if (i < 0) return fail('You see no such loose object here.')
      const k = f.splice(i, 1)[0]
      b.push(k)
      this.touch(id)
      this.describeAction(p, 'takes ' + label(k) + '.')
      this.fx(p, 'take', { k, i })
      return tell('Taken · ' + label(k))
    }
    if (verb === 'drop' && / (in|into) /.test(arg)) {
      verb = 'feed'
      arg = arg.split(/ (?:in|into) /)[0]
    }
    if (verb === 'drop') {
      if (arg === 'all') {
        const n = this.dropAll(p)
        return tell(n + ' dropped. ' + b.length + ' still held.')
      }
      const i = this.slot(b, arg)
      if (i < 0) return fail('You are not holding that.')
      const k = b[i]
      if (!this.deposit(p, i)) return fail('The floor already holds six objects.')
      this.fx(p, 'drop', { k, i: f.length - 1 })
      this.describeAction(p, 'drops ' + label(k) + '.')
      return tell('Dropped · ' + label(k))
    }
    if (verb === 'give' || verb === 'throw') {
      const match = arg.match(/^(.+?)\s+(?:to|at)\s+(.+)$/)
      const who = match && this.named(match[2])
      if (!who || who === p || who.d.room !== id || !this.visible(p, who))
        return fail('Choose a guest here. Try GIVE #1 TO their name.')
      if (/^\d+ crackers?$/.test(match[1])) {
        const count = parseInt(match[1], 10)
        if (count < 1 || count >= d.crackers) return fail('Keep at least one cracker.')
        d.crackers -= count
        who.d.crackers += count
        this.fx(p, 'give', { target: who.id })
        this.pack(who)
        const amount = count + (count === 1 ? ' cracker' : ' crackers')
        this.tell(who, d.name + ' gave you ' + amount + '.')
        return tell('Handed over ' + amount + '.')
      }
      const i = this.slot(b, match[1])
      if (i < 0) return fail('Choose an object you hold.')
      if (who.d.bag.length >= 6) return fail('Their hands are full.')
      const k = this.remove(p, i)
      who.d.bag.push(k)
      this.fx(p, verb, { k, target: who.id })
      this.pack(who)
      this.tell(
        who,
        d.name + (verb === 'throw' ? ' tossed you ' : ' gave you ') + label(k) + '.',
        'discovery',
      )
      return tell((verb === 'throw' ? 'Tossed ' : 'Gave ') + label(k) + ' to ' + who.d.name + '.')
    }
    if (verb === 'combine') {
      const [a, c] = arg.split(/ (?:to |and |with |on |onto |\+ )?/)
      const i = this.slot(b, a),
        j = this.slot(b, c)
      if (i < 0 || j < 0 || i === j) return fail('Select two separate objects in your hands.')
      const k = combinations.get(pair(b[i], b[j]))
      const pieces = [b[i], b[j]]
      if (k === undefined) return fail('They slip apart without catching.', 'combine', { pair: pieces })
      this.remove(p, Math.max(i, j))
      this.remove(p, Math.min(i, j))
      b.splice(Math.min(i, j), 0, k)
      this.learn(p, k)
      this.fx(p, 'combine', { pair: pieces, out: k })
      this.describeAction(p, 'snaps two objects together.')
      return tell('Assembled · ' + label(k), 'discovery')
    }
    if (verb === 'split') {
      const i = this.slot(b, arg),
        k = b[i],
        parts = objects[k]?.components
      if (!parts) return fail('There is no seam to pull apart.')
      if (b.length >= 6) return fail('Free one slot before pulling the pieces apart.')
      this.learn(p, k)
      this.remove(p, i)
      b.splice(i, 0, ...parts)
      this.fx(p, 'split', { k, pair: parts })
      return tell('Separated · ' + parts.map(label).join(' + '))
    }
    if (verb === 'shuffle') {
      const [i, j] = arg.split(' ').map((s) => this.slot(b, s))
      if (i >= 0 && j >= 0) this.fx(p, 'shuffle', { pair: [b[i], b[j]], local: true })
      if (i >= 0 && j >= 0) [b[i], b[j]] = [b[j], b[i]]
      else if (b.length) b.push(b.shift())
      return tell('Pack reordered.')
    }
    if (verb === 'look') {
      const u = this.named(arg)
      if (u && u.d.room === id && this.visible(p, u)) {
        this.fx(p, 'study', { target: u.id, local: true })
        return tell(
          u.d.name +
            (u.d.bag.includes(54)
              ? ' keeps their pack hidden.'
              : ' holds ' + (u.d.bag.map(label).join(', ') || 'nothing') + '.'),
        )
      }
      const i = this.slot(b, arg)
      const floor = i < 0 ? this.slot(f, arg) : undefined
      const k = i >= 0 ? b[i] : f[floor]
      if (k !== undefined) this.fx(p, 'inspect', { k, i: floor, local: true })
      if (k !== undefined) return tell(label(k) + ' · ' + items[k].look)
    }
    if (verb === 'crackers' || verb === 'crackers?') return tell('You have ' + d.crackers + ' crackers.')
    if (
      (verb === 'dance' && ![310, 311, 312].includes(id)) ||
      (emotes.has(verb) && verb !== 'dance' && !(id === 306 && verb === 'spin'))
    ) {
      const peer = this.named(arg.replace(/^at /, ''))
      this.fx(p, verb, peer && peer.d.room === id && this.visible(p, peer) ? { target: peer.id } : {})
      for (const u of this.inRoom(id)) if (this.visible(u, p)) this.tell(u, d.name + ' · ' + verb, 'emote')
      return
    }
    if (['press', 'kick', 'aim', 'think', 'crack', 'read', 'teleport', 'use'].includes(verb)) {
      const [thing, target] = arg.replace(/^(button on |about |on )/, '').split(/ (?:at |to |on )?(.+)/)
      const i = verb === 'teleport' ? b.indexOf(61) : this.slot(b, thing)
      if (i >= 0) return activate(this, p, verb, i, verb === 'teleport' ? arg : target)
    }
    if (['insert', 'put', 'slip'].includes(verb)) {
      arg = arg.split(' ')[0]
      verb = 'feed'
    }
    if (siteAction(this, p, verb, arg) !== false) return
    if (verb === 'look') return tell(describe(this, id))
    return fail('Nothing responds. Try LOOK, HELP or a direction.')
  }
}
