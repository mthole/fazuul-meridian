// A physical walking arc for an exit whose compass direction cannot be
// represented by a straight line. Coordinates are metres forward and right
// relative to the selected exit. Endpoint tangents match the compass line,
// so a key can stay held through the bend and the arrival.
export const lead = 7.33
const samples = new WeakMap()
function arc(waypoints) {
  const points = [[lead, 0, 0]],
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
      points.push([x, z, length])
    }
  }
  return { points, length }
}
export function arcRoad(id, forward, side, turn) {
  const end = forward - lead,
    s = side === 0 ? turn : Math.sign(side)
  let curve
  if (forward >= 25.99 && side === 0) {
    const half = (end - lead) / 2,
      bow = turn * Math.min(7, half * 0.17)
    curve = [
      [lead, 0, half, 0],
      [forward * 0.5, bow, half, 0],
      [end, 0, half, 0],
    ]
  } else {
    // Rounded switchbacks keep every walk in the same frame as the island.
    // Hermite handles for a quarter circle are 4*tan(pi/8) times the radius.
    const e = 4 * Math.tan(Math.PI / 8)
    const push = (f, r, u, v) => curve.push([f, r * s, u, v * s])
    if (forward > 0) {
      const radius = Math.min((end - lead) / 2, Math.abs(side) * 0.5, 14)
      const a = e * radius
      const extra = end - lead - 2 * radius
      curve = []
      push(lead, 0, a, 0)
      if (extra > 1) push(lead + extra / 2, 0, a, 0)
      push(forward / 2, radius, 0, a)
      if (Math.abs(side) - 2 * radius > 1) push(forward / 2, Math.abs(side) - radius, 0, a)
      if (extra > 1) push(end - extra / 2, Math.abs(side), a, 0)
      push(end, Math.abs(side), a, 0)
    } else {
      const z = Math.abs(side),
        r = side === 0 ? 8 : Math.min(z * 0.25, 13),
        a = e * r
      const v = side === 0 ? -1 : 1,
        mid = side === 0 ? 2 * r : z * 0.5
      curve = []
      push(lead, 0, a, 0)
      push(lead + r, r, 0, a)
      if (mid > 2 * r + 1) push(lead + r, mid - r, 0, a)
      push(lead, mid, -a, 0)
      push(end, mid, -a, 0)
      if (mid > 2 * r + 1) push(end - r, mid + v * r, 0, v * a)
      push(end - r, z - v * r, 0, v * a)
      push(end, z, a, 0)
    }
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
  const theta = (i) => {
    if (i === 0 || i === a.length - 1) return 0
    const j = a[Math.max(0, i - 2)],
      k = a[Math.min(a.length - 1, i + 2)]
    return Math.atan2(k[1] - j[1], k[0] - j[0])
  }
  const base = theta(lo),
    delta = theta(hi) - base
  const turn = base + w * Math.atan2(Math.sin(delta), Math.cos(delta))
  return { f: u[0] + w * (v[0] - u[0]), r: u[1] + w * (v[1] - u[1]), turn }
}
export function alongCurve(road, c, t, side = 0) {
  const { f, r, turn } = arcAt(road, t)
  const u = f - side * Math.sin(turn),
    v = r + side * Math.cos(turn)
  return { x: u * c.x - v * c.z, z: u * c.z + v * c.x, turn }
}
