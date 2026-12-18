import {
  cycle,
  closing,
  opened,
  transit,
  landing,
  floors,
  floorName,
  phaseAt,
  phaseEnd,
  inside,
  local,
  point,
  lookIn,
  lookOut,
  door,
  rail,
  back,
  stop,
} from './public/lift.js'

const refresh = (g) => floors.forEach((id) => g.touch(id))
const seats = [
  [-0.68, -0.58],
  [0.68, -0.58],
  [0, 0.59],
  [-1.34, 0.66],
  [1.34, 0.66],
]
const seconds = (ms) => Math.max(0, Math.ceil(ms / 1000))
const service = (g) => g.world.lift || g.world.liftArrival

// Never send keys, routes or real time stamps to any client. An observer
// sees the car's clock, its destination and the actual number on board.
export function cabView(g, id) {
  if (!floors.includes(id)) return
  const run = service(g)
  if (!run) return
  const now = g.now(),
    phase = phaseAt(run, now)
  const count = run.arrival ? run.count : g.inRoom(run.at).filter((p) => run.riders.includes(p.key)).length
  const left = Math.max(0, run.end - now)
  return {
    at: run.at,
    to: run.to,
    phase,
    count,
    seconds: seconds(left),
    elapsed: Math.max(0, now - run.start),
    left,
    next: seconds(phaseEnd(run, phase) - now),
    waiting:
      !run.arrival &&
      g.inRoom(run.at).some((p) => p.d.liftWalk?.kind === 'board' && !run.riders.includes(p.key)),
  }
}

export function liftPanel(g, id) {
  const c = cabView(g, id)
  const options = floors
    .filter((n) => n !== id)
    .map((n) => [
      (n < id ? 'Up to ' : 'Down to ') + floorName[n] + ' deck',
      'lift ' + floorName[n].toLowerCase(),
    ])
  if (!c)
    return [
      'Choose a deck to call the lift. You’ll walk aboard when the doors open. Move to take control.',
      options,
    ]
  const dest = floorName[c.to]
  if (c.phase === 'landed') return ['Doors open at ' + dest + '.', []]
  if (c.phase === 'moving')
    return [(c.to < c.at ? 'Ascending' : 'Descending') + ' to ' + dest + ' · ' + c.next + 's', []]
  if (c.at !== id)
    return ['Lift at ' + floorName[c.at] + ' · Bound for ' + dest + ' · ' + c.seconds + 's', []]
  if (c.phase === 'closing') return ['Doors closing · ' + dest, []]
  const line =
    c.phase === 'calling'
      ? 'Arrives in ' + c.next + 's'
      : c.phase === 'opening'
        ? 'Doors opening'
        : 'Doors close in ' + c.next + 's'
  return [
    line + ' · ' + dest,
    [
      ['Walk in', 'lift join'],
      ['Step out', 'lift leave'],
    ],
  ]
}

function occupy(g, p, aboard) {
  const run = g.world.lift
  if (!run || run.at !== p.d.room || run.riders.includes(p.key) === aboard) return false
  if (aboard) run.riders.push(p.key)
  else run.riders = run.riders.filter((key) => key !== p.key)
  refresh(g)
  return true
}
export function crossSill(g, p) {
  const run = g.world.lift
  if (run?.at !== p.d.room || phaseAt(run, g.now()) !== 'boarding') return
  if (occupy(g, p, inside(p.d.room, p.d))) g.pack(p)
}
export function leaveLanding(g, p) {
  delete p.d.liftWalk
  occupy(g, p, false)
}

// A short walk follows a few timed points around the frame, pauses on
// the lit apron, then crosses the open sill. The guest is still in the
// same room and visible in the normal multiplayer movement stream.
function walk(d, kind, start, slot) {
  const path = [{ x: d.x, z: d.z, t: start }]
  d.liftWalk = { kind, slot, path }
  return (x, z, waitUntil = 0) => {
    const prev = path.at(-1)
    const at = point(d.room, x, z)
    const travel = Math.hypot(at.x - prev.x, at.z - prev.z) / 0.0046
    if (travel > 0.01) path.push({ ...at, t: prev.t + travel })
    if (waitUntil > path.at(-1).t) path.push({ ...at, t: waitUntil })
  }
}
function board(g, p, run, now) {
  const id = p.d.room
  const busy = g
    .inRoom(id)
    .filter((q) => q !== p && (q.d.liftWalk?.kind === 'board' || run.riders.includes(q.key)))
  const slot = seats.findIndex(([x, z], i) =>
    busy.every((q) => {
      if (q.d.liftWalk) return q.d.liftWalk.slot !== i
      const at = local(id, q.d)
      return Math.hypot(x - at.x, z - at.z) > 1.12
    }),
  )
  const seat = slot < 0 ? busy.length % seats.length : slot
  const [x, z] = seats[seat],
    from = local(id, p.d)
  const go = walk(p.d, 'board', now, seat)
  if ((from.z < stop && Math.abs(from.x) > door) || from.z <= back) {
    const side = (from.x < 0 ? -1 : 1) * (rail + 0.24)
    if (from.z <= back) go(side, back - 0.15)
    go(side, 3)
  }
  const apron = now < run.start + opened ? 3.65 : 2.45
  go(x, apron, run.start + opened)
  go(x, z)
  if (p.d.liftWalk.path.at(-1).t > run.end - closing) {
    delete p.d.liftWalk
    return g.tell(p, 'Too late to walk aboard. The doors are closing.')
  }
  g.locate(p)
  refresh(g)
}
function stepOut(g, p, now) {
  const x = local(p.d.room, p.d).x
  walk(p.d, 'leave', now)(x, 3.65)
  g.locate(p)
}
export function arriveInCar(d, slot, now) {
  const [x, z] = seats[slot % seats.length]
  Object.assign(d, point(d.room, -x, z), { angle: lookOut(d.room) })
  const go = walk(d, 'arrive', now + transit + 480, slot)
  go(-x, 3.93 + (slot > 1 ? 1.37 : 0))
}

export function liftCommand(g, p, arg) {
  const w = g.world,
    now = g.now(),
    id = p.d.room,
    d = p.d
  const run = w.lift
  const tell = (text) => g.tell(p, text)
  if (arg === 'cancel' && d.liftWalk) {
    delete d.liftWalk
    crossSill(g, p)
    g.locate(p)
    refresh(g)
    return
  }
  if (
    w.liftArrival &&
    now >= w.liftArrival.start + transit &&
    !g.inRoom(w.liftArrival.to).some((q) => q.d.liftWalk || inside(q.d.room, q.d))
  )
    w.liftArrival = null
  if (w.liftArrival) return tell('The lift is letting passengers off at ' + floorName[w.liftArrival.to] + '.')
  if (!run) {
    const dest = floors.find((n) => floorName[n].toLowerCase() === arg)
    if (!dest || dest === id) return tell('Choose another deck on the lift panel.')
    const trip = (w.lift = { at: id, to: dest, start: now, end: now + cycle, riders: [] })
    board(g, p, trip, now)
    return g.say(id, 'Lift called for ' + floorName[dest] + '.', undefined, 'info', undefined, true)
  }
  if (run.at !== id) return tell('The lift is at ' + floorName[run.at] + '.')
  if (now >= run.end - closing) return tell('The lift doors are closing.')
  const rider = run.riders.includes(p.key)
  if (arg === 'go') {
    if (!rider) return tell('Step inside to start the lift.')
    if (g.inRoom(id).some((q) => q.d.liftWalk?.kind === 'board' && !run.riders.includes(q.key)))
      return tell('Another passenger is walking in.')
    run.end = Math.min(run.end, now + 3000 + closing)
    return refresh(g)
  }
  if (arg === 'leave') {
    if (rider || inside(id, d)) stepOut(g, p, now)
    else if (d.liftWalk) {
      delete d.liftWalk
      g.locate(p)
      refresh(g)
    }
    return
  }
  if (arg !== 'join' && arg !== floorName[run.to].toLowerCase())
    return tell('The lift is bound for ' + floorName[run.to] + '.')
  if (!rider && !d.liftWalk) board(g, p, run, now)
}

export function resumeLift(g, d, key) {
  const run = service(g)
  const walking = d.liftWalk
  if (
    walking &&
    (!run || walking.path[0].t < run.start || (walking.kind === 'arrive' ? run.to : run.at) !== d.room)
  )
    delete d.liftWalk
  return !!d.liftWalk || (run?.at === d.room && run.riders?.includes(key) && inside(d.room, d))
}
function moveGuide(g, p, now) {
  const d = p.d,
    { path, kind } = d.liftWalk
  const end = path.at(-1)
  if (now < path[0].t) return
  const next = path.findIndex((a) => a.t > now)
  if (next > 0) {
    const a = path[next - 1],
      b = path[next],
      f = (now - a.t) / (b.t - a.t)
    const dx = b.x - a.x,
      dz = b.z - a.z
    d.x = a.x + dx * f
    d.z = a.z + dz * f
    d.angle = dx || dz ? Math.atan2(dx, -dz) : lookIn(d.room)
  } else {
    d.x = end.x
    d.z = end.z
    d.angle = kind === 'board' ? lookIn(d.room) : lookOut(d.room)
    delete d.liftWalk
    g.locate(p)
  }
  const changed = kind !== 'arrive' && occupy(g, p, inside(d.room, d))
  if (changed || !d.liftWalk) g.pack(p)
  g.frames.add(d.room)
}

export function updateLift(g, now) {
  const w = g.world,
    run = service(g)
  if (!run) return
  for (const p of g.people.values()) if (p.d.liftWalk) moveGuide(g, p, now)
  if (now >= run.end) {
    if (run.arrival) {
      w.liftArrival = null
      // A guest who took control in the arriving car must be safely clear
      // of its sill before the empty shaft closes again.
      for (const p of g.inRoom(run.to)) {
        const q = local(run.to, p.d)
        if (Math.abs(q.x) <= door + 0.001 && q.z < stop && q.z > -1.05) {
          Object.assign(p.d, point(run.to, q.x, stop + 0.2))
          g.locate(p)
        }
      }
    } else {
      const crew = g.inRoom(run.at).filter((p) => run.riders.includes(p.key) && inside(run.at, p.d))
      if (crew.length === 2) crew.sort((a, b) => local(run.at, a.d).x - local(run.at, b.d).x)
      w.lift = null
      w.liftArrival = {
        arrival: true,
        at: run.at,
        to: run.to,
        start: now,
        end: now + landing,
        count: crew.length,
      }
      for (const [slot, p] of crew.entries()) {
        g.enter(p, run.to, null, { trip: 'lift', slot, up: run.to < run.at, crew })
        g.pack(p)
      }
      g.save()
    }
    return refresh(g)
  }
  const phase = phaseAt(run, now)
  const display = [phase, seconds(phaseEnd(run, phase) - now), seconds(run.end - now)].join()
  if (display !== g.liftDisplay) {
    g.liftDisplay = display
    if (phase === 'closing') {
      for (const p of g.inRoom(run.at)) {
        const q = local(run.at, p.d)
        if (
          !run.riders.includes(p.key) &&
          !p.d.liftWalk &&
          Math.abs(q.x) < rail &&
          q.z < stop &&
          q.z >= 1.25
        ) {
          Object.assign(p.d, point(run.at, q.x, stop))
          g.locate(p)
        }
      }
    }
    refresh(g)
  }
}
