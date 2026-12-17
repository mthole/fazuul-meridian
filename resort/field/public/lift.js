// Geometry and timing shared by the room solver, the car and the server.
// Coordinates here are relative to the sill. +Z points out into the hall.
import { stationFor } from './fixtures.js'
export const floors = [293, 335, 340]
export const floorName = { 293: 'City', 335: 'Lower', 340: 'Coil' }
export const cycle = 20000,
  approach = 3350,
  opened = 4150,
  closing = 1150,
  transit = 2100,
  landing = 4200
export const sill = 1.26,
  door = 1.41,
  rail = 2.53,
  stop = 1.97,
  back = -2.15

export function local(id, p) {
  const s = stationFor({ id }),
    dx = p.x - s.x,
    dz = p.z - s.z
  const c = Math.cos(s.yaw),
    n = Math.sin(s.yaw)
  return { x: dx * c - dz * n, z: dx * n + dz * c }
}
export function point(id, x, z) {
  const s = stationFor({ id }),
    c = Math.cos(s.yaw),
    n = Math.sin(s.yaw)
  return { x: s.x + x * c + z * n, z: s.z - x * n + z * c }
}
export const lookIn = (id) => -stationFor({ id }).yaw
export const lookOut = (id) => Math.PI + lookIn(id)
function within({ x, z }) {
  return Math.abs(x) <= door + 0.001 && z >= -1.02 && z < sill
}
export const inside = (id, p) => within(local(id, p))

// Treat the jambs as solid even while the doors are open. A step from
// the side, or through the back wall, can never register as boarding.
export function constrainLift(p, room, prior) {
  const id = room.id
  const q = local(id, p),
    from = prior ? local(id, prior) : q
  const cab = room.device?.cab
  const open = cab?.at === id && cab.phase === 'boarding'
  const rider = within(from)
  if (
    rider &&
    (open ||
      (cab?.at === id && cab.phase === 'closing') ||
      (cab?.to === id && ['moving', 'landed'].includes(cab.phase)))
  ) {
    q.x = Math.max(-door, Math.min(door, q.x))
    q.z = Math.max(-1, open || cab.phase === 'landed' ? q.z : Math.min(0.8, q.z))
    return Object.assign(p, point(id, q.x, q.z))
  }
  if (Math.abs(q.x) >= rail || q.z >= stop || q.z <= back) return
  if (
    open &&
    from.z >= sill &&
    Math.abs(q.x) <= door &&
    (from.z >= stop - 0.001 || Math.abs(from.x) <= door + 0.001)
  ) {
    q.z = Math.max(-1, q.z)
  } else if (from.z >= stop - 0.001 || (from.z >= sill && Math.abs(from.x) < rail)) {
    q.z = stop
  } else if (from.z <= back + 0.001) q.z = back
  else if (Math.abs(from.x) >= rail - 0.001) q.x = Math.sign(from.x) * rail
  else if (q.z >= 0) q.z = stop
  else if (Math.abs(q.x) <= door) q.z = stop
  else q.x = Math.sign(q.x) * rail
  return Object.assign(p, point(id, q.x, q.z))
}

export function phaseAt(run, now) {
  if (run.arrival) return now < run.start + transit ? 'moving' : 'landed'
  if (now < run.start + approach) return 'calling'
  if (now < run.start + opened) return 'opening'
  return now < run.end - closing ? 'boarding' : 'closing'
}
export function phaseEnd(run, phase) {
  if (phase === 'calling') return run.start + approach
  if (phase === 'opening') return run.start + opened
  if (phase === 'boarding') return run.end - closing
  if (phase === 'moving') return run.start + transit
  return run.end
}

export function liftButtons(id, cab, pack) {
  if (!cab || cab.at !== id || !['calling', 'opening', 'boarding'].includes(cab.phase)) return {}
  if (pack?.guide === 'leave') return {}
  if (pack?.riding)
    return { text: 'Step out', command: 'lift leave', go: !cab.waiting && cab.next > 3 && !pack.guide }
  if (pack?.guide === 'board') return { text: 'Cancel', command: 'lift leave' }
  return { text: cab.phase === 'boarding' ? 'Walk in' : 'Meet lift', command: 'lift join' }
}
