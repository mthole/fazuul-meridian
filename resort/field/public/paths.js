// A physical walking arc for an exit whose compass direction cannot be
// represented by a straight line. Coordinates are metres forward and right
// relative to the selected exit. Endpoint tangents match the compass line,
// so a compass walk can follow the bend through the arrival.
export const block = 26
export const lead = 7.33
const samples = new WeakMap()
function arc(waypoints) {
  const points = [[lead, 0, 0, 0]],
    count = waypoints.length
  let length = 0
  for (let i = 0; i + 1 < count; i++) {
    const a = waypoints[i],
      b = waypoints[i + 1]
    const span = Math.hypot(a[0] - b[0], a[1] - b[1])
    const steps = Math.ceil(span * 1.32) + 6
    const straight = (a[0] === b[0] && !a[2] && !b[2]) || (a[1] === b[1] && !a[3] && !b[3])
    for (let k = 1; k <= steps; k++) {
      const t = k / steps,
        u = 1 - t
      const f = (j) =>
        straight
          ? a[j] * u + b[j] * t
          : a[j] * (1 + 2 * t) * u * u +
            b[j] * (1 + 2 * u) * t * t +
            a[j + 2] * t * u * u -
            b[j + 2] * u * t * t
      const x = f(0),
        z = f(1),
        p = points[points.length - 1]
      length += Math.hypot(x - p[0], z - p[1])
      // Use the tangent of the actual curve. Finite differences near
      // the first and last sample doubled the camera turn at the verge.
      const derivative = (j) =>
        straight
          ? b[j] - a[j]
          : 6 * t * u * (b[j] - a[j]) + u * (1 - 3 * t) * a[j + 2] + t * (3 * t - 2) * b[j + 2]
      points.push([x, z, length, Math.atan2(derivative(1), derivative(0))])
    }
  }
  return { points, length }
}
export function arcRoad(id, forward, side, turn, reciprocal) {
  const end = forward - lead,
    s = side === 0 ? turn : Math.sign(side)
  const curve = []
  const push = (f, r, u, v) => curve.push([f, r * s, u, v * s])
  const z = Math.abs(side)
  if (id === 1) {
    // Three one-way paths enter the tarmac through the force field.
    // Leave a straight run past the shuttle, mast and baggage stands.
    push(lead, 0, 19, 0)
    if (z) {
      const north = forward > block
      push(north ? 26 : 20, 19, 0, 29)
      push(north ? 26 : 14, z - 41, 0, 33)
      push(forward - (north ? 24 : 19), z - 10, 0, 15)
      push(forward - 12.5, z, north ? 17 : 12, 0)
    }
    push(end, z, 13, 0)
  } else if (forward === block && !z) {
    const half = (end - lead) / 2
    push(lead, 0, half, 0)
    push(forward / 2, half * 0.17, half, 0)
    push(end, 0, half, 0)
  } else {
    // Stay on the half-block lines between clearings. A long exit can
    // cross other trails, but mustn't pass through a different room's
    // machines, loose objects or visitors on the way to its destination.
    const r = forward === block ? block / 2 - lead : block / 4
    const a = 4 * Math.tan(Math.PI / 8) * r
    // At an even number of blocks the midpoint falls on a clearing.
    // Choose the same flank when approaching from the other end.
    const mid = z ? z / 2 + (z % (2 * block) === 0 ? ((reciprocal ? turn : -1) * block) / 2 : 0) : block / 2
    const v = z ? 1 : -1
    push(lead, 0, a, 0)
    push(lead + r, r, 0, a)
    if (forward !== block) {
      const dir = forward > 0 ? 1 : -1
      if (mid > 2 * r + 1) push(lead + r, mid - r, 0, a)
      push(lead + r + dir * r, mid, dir * a, 0)
      push(end - r - dir * r, mid, dir * a, 0)
      if (Math.abs(z - mid) > 2 * r + 1) push(end - r, mid + v * r, 0, v * a)
    }
    push(end - r, z - v * r, 0, v * a)
    push(end, z, a, 0)
  }
  const travel = arc(curve)
  samples.set(curve, travel)
  return { id, length: travel.length + lead * 2, width: 1.48, curve }
}
export const boundary = (road) => (road.curve ? road.length - lead : road.length / 2)
export function arcAt(road, t) {
  const { curve, length } = road
  if (t <= lead) return { f: t, r: 0, turn: 0 }
  const n = length - lead
  if (t >= n) {
    const tail = curve[curve.length - 1]
    return { f: tail[0] + t - n, r: tail[1], turn: 0 }
  }
  let data = samples.get(curve)
  if (!data) {
    data = arc(curve)
    samples.set(curve, data)
  }
  const a = data.points
  let lo = 0,
    hi = a.length - 1
  const dist = t - lead
  while (lo + 1 < hi) {
    const m = (lo + hi) >> 1
    if (a[m][2] < dist) lo = m
    else hi = m
  }
  const u = a[lo],
    v = a[hi],
    w = (dist - u[2]) / (v[2] - u[2])
  // Interpolate tangents too. Holding a segment's angle for a full sample
  // produced a sequence of small camera cuts even at a constant walk speed.
  const base = u[3],
    delta = v[3] - base
  const turn = base + w * Math.atan2(Math.sin(delta), Math.cos(delta))
  return { f: u[0] + w * (v[0] - u[0]), r: u[1] + w * (v[1] - u[1]), turn }
}
export function alongCurve(road, c, t, side = 0) {
  const { f, r, turn } = arcAt(road, t)
  const u = f - side * Math.sin(turn),
    v = r + side * Math.cos(turn)
  return { x: u * c.x - v * c.z, z: u * c.z + v * c.x, turn }
}
