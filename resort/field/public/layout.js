import { standsFor } from './waybook.js'
import { stationFor, solidSite, obstructions, limits } from './fixtures.js'
import { floors, constrainLift } from './lift.js'
import { lead, boundary, arcAt, alongCurve } from './paths.js'
// Navigation and geometry shared with the server. The camera faces north at 0.
export const cardinal = {
  N: { x: 0, z: -1, angle: 0, back: 'S', label: 'North' },
  E: { x: 1, z: 0, angle: Math.PI / 2, back: 'W', label: 'East' },
  S: { x: 0, z: 1, angle: Math.PI, back: 'N', label: 'South' },
  W: { x: -1, z: 0, angle: -Math.PI / 2, back: 'E', label: 'West' },
}
export const directions = Object.keys(cardinal)

// The white chamber moves. Walking, tapping and the animated doorway must
// agree on which wall is open. A dock has no ordinary road on that wall.
export const dockWalls = { 290: 'W', 330: 'E', 346: 'N' }
export const portalPlane = (id) => (id === 290 ? 8.33 : 9.76)
const entryDepth = 8.26,
  entryWidth = 1.59
export function portalSide(room) {
  if (room.id === 351) return Object.keys(room.exits)[0]
  const d = dockWalls[room.id]
  return d && room.exits?.[d] ? d : undefined
}
export function entersPortal(from, to, d) {
  if (!d) return false
  const { x, z } = cardinal[d]
  const forward = to.x * x + to.z * z
  const change = forward - (from.x * x + from.z * z)
  const across = Math.abs(to.x * z - to.z * x)
  const wasOutside = Math.abs(from.x * z - from.z * x) >= entryWidth
  // The wall clamps forward movement. A sideways step from beyond the
  // jamb into the oval counts too. Turning in place or backing up never does.
  return forward > entryDepth && across < entryWidth && (change > 0.001 || (change >= -0.0001 && wasOutside))
}
export const colors = ['#f6793f', '#37cdb5', '#ebba3a', '#ad97ff', '#ed6171', '#4593df', '#c8e477', '#f1eddd']
export { block } from './paths.js'
export const radius = 9.62,
  pace = 7.1,
  speed = 10.5
export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const rests = [
  { x: -1.8, z: -1.05 },
  { x: 1.85, z: 1.15 },
  { x: 3.5, z: 3.3 },
  { x: -3.65, z: 3.3 },
  { x: -3.8, z: -3.6 },
  { x: 0, z: -4.5 },
]
// Keep all six possible pickup positions clear if a desk or a bench occupies
// an old resting place. The ordering is stable as the floor empties.
const pads = new Map()
export function rest(r, i) {
  if (!pads.has(r.id)) {
    const landingPads =
      r.id === 335
        ? [
            { x: 0.73, z: 2.43 },
            { x: 0.73, z: -2.55 },
          ]
        : r.id === 340
          ? [
              { x: -3.16, z: 1.45 },
              { x: 2.92, z: -1.93 },
            ]
          : []
    const positions = landingPads.concat(rests, [
      { x: 1.83, z: -1.22 },
      { x: -2.21, z: 1.41 },
      { x: 0, z: 3.7 },
      { x: 0, z: -2.53 },
      { x: -4.64, z: 0 },
      { x: 4.62, z: 0 },
      { x: -2.02, z: 3.8 },
      { x: 2.03, z: 3.79 },
    ])
    const free = positions.filter((p) => {
      if (
        r.site &&
        stationFor(r).base < 1 &&
        Math.hypot(p.x - stationFor(r).x, p.z - stationFor(r).z) < stationFor(r).r + 0.81
      )
        return false
      return !obstructions(r)?.some(
        (o) => Math.abs(p.x - o.x) < o.w / 2 + 0.72 && Math.abs(p.z - o.z) < o.d / 2 + 0.72,
      )
    })
    pads.set(r.id, free)
  }
  return pads.get(r.id)[i] ?? rests[i]
}
// Locations have room-local save coordinates and a fixed survey origin.
// Player and server use the same corridor profiles and collision response.
// Distance to the right of the surveyed compass line. The curve has a
// horizontal tangent at both ends and is continuous at a handover.
export function offset(road, along) {
  if (!road?.bend || along <= 0 || along >= road.length) return 0
  return road.bend * Math.sin((Math.PI * along) / road.length) ** 2
}
export function crossing(p, roads) {
  for (const d of directions) {
    const road = roads?.[d]
    if (!road) continue
    const { x, z } = cardinal[d]
    if (
      x * p.x + z * p.z > boundary(road) &&
      Math.abs(x * p.z - z * p.x - offset(road, x * p.x + z * p.z)) <= road.width + 0.0001
    )
      return d
  }
}
export function blockSide(x, z) {
  return Math.abs(x) > Math.abs(z) ? (x > 0 ? 'E' : 'W') : z > 0 ? 'S' : 'N'
}
function keepClear(p, x, z, r) {
  const dx = p.x - x,
    dz = p.z - z,
    sq = dx * dx + dz * dz
  if (sq >= r * r) return
  if (sq < 0.000001) {
    p.z = z + r
    return
  }
  const scale = r / Math.sqrt(sq)
  p.x = x + dx * scale
  p.z = z + dz * scale
}
function furniture(p, room, prior) {
  if (!room) return
  if (floors.includes(room.id)) return constrainLift(p, room, prior)
  for (const q of standsFor(room.id)) {
    const c = Math.cos(q.yaw),
      s = Math.sin(q.yaw)
    const local = { x: (p.x - q.x) * c - (p.z - q.z) * s, z: (p.z - q.z) * c + (p.x - q.x) * s }
    const along = Math.min(q.w / 2 - 0.22, Math.max(0.22 - q.w / 2, local.x))
    keepClear(local, along, 0, q.d / 2 + 0.355)
    p.x = q.x + local.x * c + local.z * s
    p.z = q.z + local.z * c - local.x * s
  }
  if (solidSite(room)) {
    const a = stationFor(room)
    keepClear(p, a.x, a.z, a.r + 0.19)
  }
  for (const q of obstructions(room) ?? []) {
    const dx = p.x - q.x,
      dz = p.z - q.z
    const x = q.w / 2 + 0.38 - Math.abs(dx),
      z = q.d / 2 + 0.38 - Math.abs(dz)
    if (x <= 0 || z <= 0) continue
    if (x < z) p.x += x * (dx >= 0 ? 1 : -1)
    else p.z += z * (dz >= 0 ? 1 : -1)
  }
}
export function constrain(p, room, prior) {
  const cap = (v, lim = radius) => Math.max(-lim, Math.min(lim, v))
  const side = blockSide(p.x, p.z),
    c = cardinal[side],
    road = room?.roads?.[side]
  const long = p.x * c.x + p.z * c.z,
    across = p.x * c.z - p.z * c.x
  if (road?.curve && long > lead) {
    // Slot the walkway between the trees only after the pilot has lined up.
    // Outside the mouth, slide along the edge without a sideways snap.
    const on = Math.abs(across) <= road.width || (prior && prior.x * c.x + prior.z * c.z > lead + 0.001)
    const n = on ? Math.min(boundary(road) + 2.48, long) : lead
    const a = cap(across, on ? road.width : 5.88)
    p.x = c.x * n + c.z * a
    p.z = c.z * n - c.x * a
    if (!on) furniture(p, room, prior)
    return p
  }
  // Open glades flow into a broad shoulder on either side of the trail.
  // Leave room for a short prediction beyond the server handoff.
  if (road?.bend != null && long > 6.7) {
    const depth = Math.min(long, road.length / 2 + 2.48)
    const mid = offset(road, depth)
    const across0 = -across
    const outer = Math.max(road.width, Math.sqrt(Math.max(0, 104 - depth * depth)))
    const lat = mid + cap(across0 - mid, outer)
    if (Math.abs(lat - across0) < 1e-6 || long > radius || (prior && prior.x * c.x + prior.z * c.z > 7.2)) {
      p.x = c.x * depth - c.z * lat
      p.z = c.z * depth + c.x * lat
      return p
    }
  }
  // The small overrun lets a walking packet cross the halfway plane.
  if (
    road &&
    long > radius &&
    (Math.abs(across) <= road.width || (prior && prior.x * c.x + prior.z * c.z > radius + 0.001))
  ) {
    const a = cap(across, road.width),
      n = Math.min(long, road.length / 2 + 2.48)
    p.x = c.x * n + c.z * a
    p.z = c.z * n - c.x * a
    return p
  }
  p.x = cap(p.x)
  p.z = cap(p.z)
  const edge = Math.abs(p.x) + Math.abs(p.z)
  if (edge > 13.2) {
    p.x *= 13.2 / edge
    p.z *= 13.2 / edge
  }
  furniture(p, room, prior)
  // Leave a step between a closed cradle and its threshold. Without
  // this stop, a guest waiting at the wall could already be past the
  // threshold when another passenger called the transporter.
  if (
    room &&
    (side === dockWalls[room.id] || (room.id === 351 && side !== 'N')) &&
    !room.exits?.[side] &&
    Math.abs(across) < 2.6
  ) {
    const excess = p.x * c.x + p.z * c.z - (entryDepth - 0.18)
    if (excess > 0) {
      p.x -= c.x * excess
      p.z -= c.z * excess
    }
  }
  if (room?.id === 1) {
    // The baggage stands and parked shuttle leave a wide central runway.
    keepClear(p, 5.64, 8.4, 3.55)
    for (const x of [-8.58, -6.04, -3.5]) for (const z of [-8.14, 8.14]) keepClear(p, x, z, 1.78)
  }
  if (room?.id >= 313) {
    const [w, h] = limits(room.id)
    if (!room.roads?.[side] || Math.abs(across) > 2.85) {
      p.x = cap(p.x, Math.min(radius, w - 0.84))
      p.z = cap(p.z, Math.min(radius, h - 0.84))
    }
  }
  p.x = cap(p.x)
  p.z = cap(p.z)
  return p
}
export function curvePosition(r, p) {
  const d = blockSide(p.x, p.z),
    road = r?.roads?.[d]
  if (!road?.curve) return
  const c = cardinal[d],
    t = p.x * c.x + p.z * c.z
  if (t <= lead) return
  const side = c.x * p.z - c.z * p.x
  return { road, c, d, t, side }
}
// Saves measure progress down a trail and distance to its right. Manual
// input instead describes a straight line in the plane of the ground.
// Project the requested endpoint back onto this branch of the trail.
// A local solve is important where two different branches overlap.
export function freeStep(room, p, dx, dz) {
  const ordinary = constrain({ x: p.x + dx, z: p.z + dz }, room, p)
  const curve = curvePosition(room, p) || curvePosition(room, ordinary)
  if (!curve) return ordinary
  const { road, c } = curve
  const start = c.x * p.x + c.z * p.z,
    side = c.x * p.z - c.z * p.x
  const forward = c.x * dx + c.z * dz,
    right = c.x * dz - c.z * dx
  const a = arcAt(road, start)
  const cos = Math.cos(a.turn),
    sin = Math.sin(a.turn)
  const f = a.f + cos * forward - sin * (side + right),
    r = a.r + sin * forward + cos * (side + right)
  let t = start + forward,
    offset = side + right
  for (let i = 0; i < 7; i++) {
    const b = arcAt(road, t)
    const x = f - b.f,
      z = r - b.r,
      u = Math.cos(b.turn),
      v = Math.sin(b.turn)
    const error = x * u + z * v
    offset = z * u - x * v
    if (Math.abs(error) < 0.000005) break
    t += error
  }
  // A glancing step can skim the verge. When walking directly into it,
  // stop at the brush rather than sliding sideways all the way around.
  const step = Math.hypot(dx, dz),
    across = offset - side
  if (Math.abs(offset) > road.width && Math.abs(across) > step * 0.32) {
    const stop = Math.sign(offset) * road.width
    t = start + (t - start) * Math.max(0, (stop - side) / across)
    offset = stop
  }
  // The server meters steps in save coordinates. Do not spend extra
  // movement budget on the short, inside edge of a turn.
  const stretch = Math.hypot(t - start, offset - side)
  if (stretch > step) {
    t = start + ((t - start) * step) / stretch
    offset = side + ((offset - side) * step) / stretch
  }
  return constrain({ x: c.x * t - c.z * offset, z: c.z * t + c.x * offset }, room, p)
}
export function trailTurn(room, p) {
  const path = curvePosition(room, p)
  return path ? arcAt(path.road, path.t).turn : 0
}
export function worldPoint(r, p) {
  const x = r?.center?.x ?? 0,
    z = r?.center?.z ?? 0
  const curve = curvePosition(r, p)
  if (!curve) return { x: x + p.x, z: z + p.z }
  const { road, c, t, side } = curve
  const a = alongCurve(road, c, t, side)
  return { x: x + a.x, z: z + a.z, turn: a.turn, arc: road.arc, along: t }
}
export const wilderness = (id) => id >= 4 && id <= 284
export const bearing = (room, dir) =>
  wilderness(room.id) || wilderness(room.exits[dir].id)
    ? cardinal[dir].label
    : cardinal[dir].label + ' · ' + room.exits[dir].title
export const idText = (id) => String(id).padStart(3, '0')
export function side(d, n = 8.95) {
  const { x, z } = cardinal[d]
  return { x: x * n, z: z * n }
}
export function nearest(p, room) {
  const things = room.items.map((k, i) => ({ at: rest(room, i), type: 'take', k, i }))
  if (room.site) things.push({ type: 'site', at: stationFor(room) })
  for (const at of standsFor(room.id)) things.push({ type: 'register', at })
  for (const d of Object.keys(room.exits)) {
    const c = cardinal[d],
      road = room.roads?.[d]
    const depth = p.x * c.x + p.z * c.z
    const along = road ? Math.max(8.95, depth) : 8.95
    const point = side(d, along)
    const right = offset(road, along)
    point.x -= c.z * right
    point.z += c.x * right
    things.push({ type: 'go', d, at: point })
  }
  for (const o of things) o.r = dist(p, o.at)
  return things.sort((a, b) => a.r - b.r)[0]
}

// The custodian decelerates over the central paving before it sets off
// again. Endpoints are exact, including bends and the long market street.
export function flight(path, ms) {
  const t = Math.min(1, Math.max(0, (path.elapsed + ms) / path.duration))
  const incoming = t < 0.5
  const [gx, gz] = incoming ? path.start : path.end
  const f = Math.min(1, Math.abs(t - 0.5) * 2)
  const a = f * f * (3 - 2 * f)
  const x = gx * a - 0.65 * (1 - a),
    z = gz * a - 2.63 * (1 - a)
  const angle = Math.atan2(incoming ? -0.65 - gx : gx + 0.65, incoming ? -2.63 - gz : gz + 2.63)
  return { x, z, angle, thrust: 4 * f * (1 - f) }
}

// Area is the full ordered list of nearby places. Blocks carries just the
// changed records. An evicted block is never reused without a fresh record.
export function applyDistrict(previous, message) {
  const entries = new Map((previous ?? []).map((r) => [r.id, r]))
  for (const r of message.blocks) entries.set(r.id, r)
  return message.area.map((id) => entries.get(id)).filter(Boolean)
}
