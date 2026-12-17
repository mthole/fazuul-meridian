import { lead, boundary, alongCurve } from './paths.js'
import { cardinal, offset, block } from './layout.js'

// All distances are metres. The drawing plan contains physical lines only.
// Server-only destinations, room numbers, puzzle state and inventories never
// enter this terrain file. In particular the ozone gate is not a public line.
// Directions mentioned in the room records are part of the landscape.
// Keep the distinction between a glimpse of the skyline, a distant hint
// of the city through the trees, and the sound of rain on one side.
export function skyCue(r) {
  const k = Number(r.message?.slice(3))
  if (k >= 112 && k <= 119) return { type: 'bells', heading: [3, 2, 1, 0, 7, 6, 5, 4][k - 112] }
  if (k >= 121 && k <= 126)
    return { type: k >= 125 ? 'glint' : 'vista', heading: [1, 4, 0, 6, 6, 6][k - 121] }
  if (k >= 161 && k <= 163) return { type: 'rain', heading: [6, 0, 4][k - 161] }
}
export function landSurvey(rooms) {
  const points = [],
    trails = [],
    arcs = [],
    decks = {},
    vistas = []
  for (const r of rooms) {
    const { x, z, level } = r.center
    if (level !== 'surface') {
      if (['tower', 'works', 'lab'].includes(level)) {
        const deck = (decks[level] ??= { points: [], trails: [] })
        deck.points.push([x, z, 1])
        for (const road of Object.values(r.roads)) {
          if (road.id <= r.id) continue
          const c = rooms[road.id].center
          deck.trails.push([x, z, c.x - x, c.z - z, 0, 1])
        }
      }
      continue
    }
    const city = r.id === 1 || r.id >= 285
    points.push([x, z, city ? 1 : 0, Number(!city && !!r.site && r.id !== 24 && r.id !== 7)])
    const cue = skyCue(r)
    if (cue?.type === 'vista' || cue?.type === 'glint') {
      const a = (cue.heading * Math.PI) / 4
      vistas.push([x, z, Math.sin(a), -Math.cos(a), cue.type === 'vista' ? 1 : 0])
    }
    for (const [d, road] of Object.entries(r.roads)) {
      if (road.curve) {
        arcs[road.arc] = { x, z, d, curve: road.curve, length: road.length }
        continue
      }
      if (road.id <= r.id || (r.id === 299 && road.id === 304)) continue
      const c = cardinal[d]
      trails.push([x, z, c.x * road.length, c.z * road.length, road.bend || 0, +(city || road.id >= 285)])
    }
  }
  return { points, trails, arcs, decks, vistas }
}

export const sea = -3.65,
  pitch = block / 20,
  width = 961,
  minX = -598,
  minZ = -624
export const regions = {
  port: {
    name: 'Meridian',
    leaf: 0x217a6b,
    ground: 0x87a25a,
    track: 0xe6b277,
    sky: 0xffddb2,
    caption: 'Copper domes and green roofs overlook the inland sea.',
  },
  dawn: {
    name: 'Dawn Steps',
    leaf: 0x953737,
    ground: 0x9a704f,
    track: 0xe2a86d,
    sky: 0xf9ba91,
    caption: 'Scarlet fans cling to the terraced rock of the northern headland.',
  },
  high: {
    name: 'The Needles',
    leaf: 0x365973,
    ground: 0x708193,
    track: 0xb4c5bd,
    sky: 0xb6cfe6,
    caption: 'The highest trails wind through blue granite and suspended stone.',
  },
  glass: {
    name: 'Glasswater',
    leaf: 0x208f8a,
    ground: 0x54a68f,
    track: 0xd4d49c,
    sky: 0x9ddede,
    caption: 'Pale reeds surround four sentinels and a gold machine buried in the spray.',
  },
  veil: {
    name: 'Thunder Veil',
    leaf: 0x514183,
    ground: 0x635d80,
    track: 0xab94a4,
    sky: 0xa48bc2,
    caption: 'Rain and blue fire sweep three scattered camps at the limits of the island.',
  },
  rust: {
    name: 'Cinnabar Wood',
    leaf: 0xb35139,
    ground: 0x697747,
    track: 0xc99560,
    sky: 0xffc593,
    caption: 'Red shelf fungi spiral up the trunks above beds of golden spore cups.',
  },
  crown: {
    name: 'The Undertree',
    leaf: 0x186258,
    ground: 0x458059,
    track: 0xb09557,
    sky: 0x91c5a7,
    caption: 'Ancient monoliths lie tangled in the roots of a single giant tree.',
  },
  wall: {
    name: 'Hanging Gardens',
    leaf: 0x337944,
    ground: 0x7eaa4f,
    track: 0xddac67,
    sky: 0xffdea0,
    caption: 'Green curtains spill over the old city wall. The south arch glows at dusk.',
  },
  coast: {
    name: 'Hull Strand',
    leaf: 0x317876,
    ground: 0xc48f5c,
    track: 0xf7ce8d,
    sky: 0xffd6af,
    caption: 'The bright ribs of a stranded ship rise over the eastern sands.',
  },
  salt: {
    name: 'Rose Shoals',
    leaf: 0x9a485c,
    ground: 0xb8696a,
    track: 0xf5b694,
    sky: 0xffc0b3,
    caption: 'Coral flowers grow from pink shelves below the jungle canopy.',
  },
}
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const blend = (a, b, t) => a + (b - a) * t
export function ramp(a, b, x) {
  const t = clamp((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}
function hash(x, z) {
  let a = Math.imul(x, 1566083941) ^ Math.imul(z, 534198419)
  a = Math.imul(a ^ (a >>> 13), 1274126177)
  return ((a ^ (a >>> 16)) >>> 0) / 2147483648 - 1
}
export function noise(x, z) {
  const ix = Math.floor(x),
    iz = Math.floor(z)
  const u = ramp(0, 1, x - ix),
    v = ramp(0, 1, z - iz)
  return blend(blend(hash(ix, iz), hash(ix + 1, iz), u), blend(hash(ix, iz + 1), hash(ix + 1, iz + 1), u), v)
}
export function regionAt(x, z) {
  const u = (x + noise(x * 0.017, z * 0.017) * 8) / 26,
    v = (z + noise(x * 0.024 + 7, z * 0.024) * 8) / 26
  if ((u < -14.52 && v < 12.2) || v < -15.35 || (u > 13.3 && u < 17 && v < -1.5 && v > -4.6)) return 'veil'
  if (u > 11.7 && v < -5.85) return 'crown'
  if (v < -10.14) return 'high'
  if (v < -7.25) return 'dawn'
  if (u < -5.94 && v > 10.3) return 'glass'
  if (u < -6.14) return 'rust'
  if ((u > 9.78 && v >= 4.7) || (v > 7.55 && u > -5.9)) return 'salt'
  if (u > 11.4) return 'coast'
  if (v > 3.36 || v < -5.53 || u > 4.62 || u < -4.63) return 'wall'
  return 'port'
}
// A continuous highland profile is evaluated once per vertex. Main ridges
// run across many sites. There are no separate height fields at room edges.
function hill(x, z, a, b, w, h) {
  const dx = (x - a) / w,
    dz = (z - b) / h
  return Math.exp(-dx * dx - dz * dz)
}
function contours(x, z) {
  const high = 35 * hill(x, z, -146, -407, 98, 144) + 18 * hill(x, z, -13, -236, 81, 64)
  const west = 14 * hill(x, z, -207, 110, 74, 146) + 15 * hill(x, z, -396, 314, 84, 110)
  const plateau =
    22 * hill(x, z, 290, -14, 86, 91) + 19 * hill(x, z, 474, 3, 92, 108) + 16 * hill(x, z, 390, -274, 152, 61)
  const south = 6.7 * hill(x, z, -69, 246, 102, 89) + 7 * hill(x, z, 478, 198, 101, 77)
  const lookouts =
    10 * hill(x, z, 338, -26, 33, 37) + 17 * hill(x, z, 442, 0, 41, 41) + 5 * hill(x, z, 234, 0, 33, 33)
  return (
    high +
    west +
    plateau +
    south +
    lookouts -
    1.18 +
    noise(x / 45, z / 45) * 2.31 +
    noise(x / 23 + 2.16, z / 23) * 0.91
  )
}
// A single transferable buffer lets a slow device use exactly the surface
// generated by the server. Keep bridge coordinates at their original double
// precision. The remaining layers have the same types as the live mesh.
const n = width * width
function layers(plan, buffer) {
  const spans = plan.arcs.map((road) => {
    const length = boundary(road) - lead
    const count = Math.ceil(length / 0.69)
    return { length, count, step: length / count }
  })
  const samples = spans.reduce((sum, s) => sum + s.count + 1, 0) * 5
  const start = samples * Float64Array.BYTES_PER_ELEMENT
  const layerSize = n * Float32Array.BYTES_PER_ELEMENT
  const size = start + 7 * layerSize + n
  if (buffer === undefined) buffer = new ArrayBuffer(size)
  if (!(buffer instanceof ArrayBuffer) || buffer.byteLength !== size) throw Error('Incomplete island surface')
  const field = (i) => new Float32Array(buffer, start + i * layerSize, n)
  return {
    buffer,
    spans,
    points: new Float64Array(buffer, 0, samples),
    trail: field(0),
    civic: field(1),
    nodes: field(2),
    heights: field(3),
    verdure: field(4),
    street: field(5),
    crown: field(6),
    strata: new Uint8Array(buffer, start + 7 * layerSize, n),
  }
}

// Interpolate along the same diagonal as the terrain triangles. This also
// works outside the mesh, where the horizon is entirely below sea level.
function sample(field, x, z) {
  const a = clamp((x - minX) / pitch, 0, width - 1.001),
    b = clamp((z - minZ) / pitch, 0, width - 1.001)
  const i = Math.floor(a),
    j = Math.floor(b),
    k = i + j * width,
    u = a - i,
    v = b - j
  return u + v <= 1
    ? field[k] * (1 - u - v) + field[k + 1] * u + field[k + width] * v
    : field[k + width + 1] * (u + v - 1) + field[k + 1] * (1 - v) + field[k + width] * (1 - u)
}

export function bakeLand(plan) {
  const { buffer, spans, points, trail, civic, nodes, heights, verdure, street, crown, strata } = layers(plan)
  const keys = Object.keys(regions)
  for (const field of [trail, civic, nodes, crown]) field.fill(99)
  const fromX = (x) => clamp(Math.floor((x - minX) / pitch), 0, width - 1)
  const fromZ = (z) => clamp(Math.floor((z - minZ) / pitch), 0, width - 1)
  // Rasterise physical distances near each curve once. Subsequent rendering,
  // planting, walking and mapping all sample the same surface.
  for (const [x, z, dx, dz, bend, town] of plan.trails) {
    const reach = town ? 100 : 98,
      pad = reach + Math.abs(bend)
    const length = Math.abs(dx + dz),
      c = dx / length,
      s = dz / length
    const x1 = fromX(Math.min(x, x + dx) - pad),
      x2 = fromX(Math.max(x, x + dx) + pad)
    const z1 = fromZ(Math.min(z, z + dz) - pad),
      z2 = fromZ(Math.max(z, z + dz) + pad)
    const road = { bend, length }
    for (let j = z1; j <= z2; j++) {
      const v = minZ + j * pitch - z
      for (let i = x1; i <= x2; i++) {
        const u = minX + i * pitch - x,
          m = j * width + i
        const f = u * c + v * s,
          t = clamp(f, 0, length)
        const w = v * c - u * s - offset(road, t),
          delta = f - t
        const dist = Math.sqrt(delta * delta + w * w)
        if (dist < trail[m]) trail[m] = dist
        if (town && dist < civic[m]) civic[m] = dist
      }
    }
  }
  for (const [x, z, city] of plan.points) {
    const reach = 100
    const x1 = fromX(x - reach),
      x2 = fromX(x + reach),
      z1 = fromZ(z - reach),
      z2 = fromZ(z + reach)
    for (let j = z1; j <= z2; j++)
      for (let i = x1; i <= x2; i++) {
        const k = i + j * width,
          dx = minX + i * pitch - x,
          dz = minZ + j * pitch - z
        const d = Math.sqrt(dx * dx + dz * dz)
        if (d < nodes[k]) nodes[k] = d
        if (city && d < civic[k]) civic[k] = d
      }
  }
  for (let j = 0; j < width; j++)
    for (let i = 0; i < width; i++) {
      const k = j * width + i,
        x = minX + i * pitch,
        z = minZ + j * pitch
      const zone = regionAt(x, z)
      strata[k] = keys.indexOf(zone)
      const wild = ramp(11.9, 50, Math.min(50, civic[k]))
      const broken = noise(x / 15 + 3, z / 15 + 4),
        grain = noise(x * 0.21, z * 0.21)
      const bumps = broken + 0.32 * grain,
        inland = noise(x / 66 + 7, z / 66)
      const near = nodes[k],
        way = trail[k]
      const ground = Math.max(-2.2, contours(x, z))
      const pathClear = Math.min(way - 8, near - 10.45)
      const steep = ramp(0.1, 8, pathClear)
      const grove = ramp(3.4, 10, way - 1.3 * bumps) * ramp(5, 10, near)
      let y =
        Math.min(ground * wild, Math.max(0, civic[k] - 12) * 0.315 + Math.max(0, civic[k] - 49) * 0.1) +
        (bumps * (0.073 + grove * 1.1) + steep * (1.5 + inland * 1.1)) * wild
      // An apron of level stone runs out into Tideglass Bay. The north and
      // west shoulders drop into separate inlets behind the outer ridges.
      const bay = hill(x, z, 78, 37, 67, 56) + 0.41 * hill(x, z, 12, 50, 44, 36)
      const cove =
        hill(x, z, 87, -115, 62, 39) + hill(x, z, -151, -120, 77, 39) + hill(x, z, -100, 42, 28, 56)
      const distance = Math.min(way - 9.7, near - 11.9)
      const jagged = noise(x / 30, z / 30) * 3 + bumps * 1.87
      const side = Math.min(way, near)
      const outer = ramp(38, 59, side + jagged * 2.64 + inland * 20 + noise(x * 0.014 + 2, z * 0.014) * 17)
      const lake = ramp(0.16, 0.51, Math.max(bay, cove) + 0.057 * bumps)
      const water = Math.max(outer, lake)
      y = blend(y, sea - 6.5 + bumps, clamp(water) * ramp(0, 6.8, distance + 0.45 * bumps))
      heights[k] = y
      verdure[k] = clamp(0.48 + inland * 0.33 + broken * 0.24 + grain * 0.18)
      street[k] = clamp(
        Math.max(1 - ramp(0.95, 2.95, way + bumps * 0.81), 0.8 - 0.8 * ramp(1.17, 4.61, near + grain)),
      )
    }
  // Set the feet of large installations on benches cut into the slope.
  // The blend ends well before the next site and retains the surrounding hill.
  for (const [x, z, , built] of plan.points) {
    if (!built) continue
    const y = sample(heights, x, z)
    for (let j = fromZ(z - 13); j <= fromZ(z + 13); j++)
      for (let i = fromX(x - 13); i <= fromX(x + 13); i++) {
        const k = i + j * width
        const d = Math.hypot(minX + i * pitch - x, minZ + j * pitch - z)
        heights[k] = blend(y, heights[k], 0.03 + 0.97 * ramp(7.11, 12.76, d))
      }
  }
  const ground = (x, z) => sample(heights, x, z)
  // A raised trail can pass over ground routes and water. Compute its vertical
  // profile once. Keep large branches clear of the headroom on every curve.
  let cursor = 0
  for (const [index, road] of plan.arcs.entries()) {
    const c = cardinal[road.d],
      { count, step, length } = spans[index]
    const path = Array.from({ length: count + 1 }, (_, i) => {
      const u = alongCurve(road, c, lead + i * step)
      const x = road.x + u.x,
        z = road.z + u.z
      const yaw = c.angle + u.turn
      return { x, z, y: ground(x, z), sx: Math.cos(yaw), sz: Math.sin(yaw) }
    })
    const a = path[0].y,
      b = path[count].y
    const climb = Math.min(22, length * 0.108)
    for (let i = 1; i < count; i++) {
      const p = path[i],
        t = i / count
      const arc = climb * Math.sin(t * Math.PI)
      const lane = Math.max(
        p.y,
        ground(p.x + p.sx * 1.45, p.z + p.sz * 1.45),
        ground(p.x - p.sx * 1.45, p.z - p.sz * 1.45),
      )
      p.y = Math.max(blend(a, b, t) + arc, lane + 0.16)
    }
    // Forward and backward slope limits keep a pedestrian above uneven banks.
    const grade = 0.472 * step
    for (let i = 1; i < count; i++) path[i].y = Math.max(path[i].y, path[i - 1].y - grade)
    for (let i = count - 1; i > 0; i--) path[i].y = Math.max(path[i].y, path[i + 1].y - grade)
    for (let i = 1; i < count; i++) path[i].y = Math.min(path[i].y, a + i * grade, b + (count - i) * grade)
    for (let pass = 0; pass < 3; pass++)
      for (let i = 1; i < count; i++) {
        const p = path[i]
        p.y = (p.y * 2 + path[i - 1].y + path[i + 1].y) / 4
      }
    for (const p of path) {
      const ix = fromX(p.x),
        iz = fromZ(p.z)
      // Limit a plant by the height under the walk OR the distance
      // available for its spread. Trunks can stand beneath a high bridge.
      for (let j = iz - 11; j <= iz + 12; j++)
        for (let i = ix - 11; i <= ix + 12; i++) {
          const k = i + j * width,
            dx = minX + i * pitch - p.x,
            dz = minZ + j * pitch - p.z
          const dd = dx * dx + dz * dz
          if (dd > 224) continue
          const room = p.y - heights[k] - 0.817
          const spread = (Math.sqrt(dd) - 2.389) * 1.524
          crown[k] = Math.min(crown[k], Math.max(room * 0.796, spread))
        }
    }
    for (const p of path) {
      points[cursor++] = p.x
      points[cursor++] = p.z
      points[cursor++] = p.y
      points[cursor++] = p.sx
      points[cursor++] = p.sz
    }
  }
  return buffer
}

export function makeLand(plan, buffer = bakeLand(plan)) {
  const { spans, points, trail, civic, nodes, heights, verdure, street, crown, strata } = layers(plan, buffer)
  const keys = Object.keys(regions)
  const ground = (x, z) => sample(heights, x, z)
  const altitude = (center, x = 0, z = 0) =>
    center.level === 'surface' ? ground(x + center.x, z + center.z) : 0
  let cursor = 0
  const profiles = spans.map(({ count, step, length }) => {
    const path = Array.from({ length: count + 1 }, () => ({
      x: points[cursor++],
      z: points[cursor++],
      y: points[cursor++],
      sx: points[cursor++],
      sz: points[cursor++],
    }))
    return { path, step, length }
  })
  function heightAt(p) {
    if (p.arc == null) return ground(p.x, p.z)
    const { path, step, length } = profiles[p.arc]
    const dist = p.along - lead
    if (dist < 0 || dist > length) return ground(p.x, p.z)
    const i = clamp(Math.floor(dist / step), 0, path.length - 2),
      along = dist / step - i
    const y = blend(path[i].y, path[i + 1].y, along)
    return blend(ground(p.x, p.z), y, ramp(0, 1.4, Math.min(dist, length - dist)))
  }
  return {
    plan,
    trail,
    civic,
    nodes,
    heights,
    street,
    verdure,
    strata,
    keys,
    ground,
    sample,
    altitude,
    crown,
    profiles,
    heightAt,
  }
}
