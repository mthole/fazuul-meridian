import { physicalTrails } from './trails.js'
import { arcRoad } from './public/paths.js'
import { cardinal, block } from './public/layout.js'

// A survey in physical blocks. Long streets account for unequal numbers of
// rooms on opposite sides of a loop. Crossing an edge never rotates the map.
const town = {
  1: [3, -4],
  285: [0, -1],
  286: [2, -4],
  287: [1, -8],
  288: [-1, -5],
  289: [2, -1],
  290: [2, -2],
  291: [2, -3],
  292: [0, -3],
  293: [-1, -3],
  294: [0, -4],
  295: [-1, -4],
  296: [1, -4],
  297: [1, -5],
  298: [0, -5],
  299: [1, -7],
  300: [0, -8],
  301: [0, -9],
  302: [-1, -8],
  303: [-1, -9],
  304: [2, -7],
  305: [3, -7],
  306: [3, -6],
  307: [4, -7],
  308: [4, -6],
  309: [5, -6],
  310: [4, -5],
  311: [5, -5],
  312: [6, -5],
}
// Placement is separate from the recovered compass table. Numbered cells are
// visual anchors only. Empty cells are room for hills, open water or buildings.
// No direction is inferred from proximity. In particular the maze can send a
// traveller back to the same clearing or to a different side of the island.
export function outerSurvey() {
  const at = {}
  function put(id, x, z) {
    if (at[id]) throw new Error('Duplicate site ' + id)
    at[id] = [x, z]
  }
  function row(z, x, ids) {
    ids.forEach((id, j) => {
      if (id !== null) put(id, x + j, z)
    })
  }
  function column(x, z, ids) {
    ids.forEach((id, j) => {
      if (id !== null) put(id, x, z + j)
    })
  }
  // Two complete belts around the wall and the open landing apron.
  row(4, -7, [69, 33, 6, 7, 8, 0, 9, null, 10, null, 11, null, 12, 43])
  row(5, -7, [92, null, 34, 35, 36, 37, 38, null, 39, null, 40, null, 41, 42])
  row(6, -4, [70, 71, 72, 73, null, 74, null, 75, null, 76, 77])
  row(-6, -7, [87, 61, 25, 24, 23, 22, 2, null, 21, null, 20, null, 19, 51])
  row(-7, -6, [60, 59, 58, 57, 56, 55, null, 54, null, 53, null, 52])
  row(-8, -5, [86, 85, 84, 83, 82, null, 81])
  column(-5, -5, [26, 27, 28, 29, 3, null, 4, null, 5])
  column(-6, -5, [62, 63, 64, 65, 30, null, 31, null, 32])
  column(-7, -5, [88, 89, 90, 91, 66, null, 67, null, 68])
  column(5, -5, [18, 17, 16, 15, 14, null, null, 13])
  column(6, -5, [50, 49, 48, 47, 46, 45, null, 44])
  column(7, -1, [80, 79, null, 78])
  // Western descent, four sentinels and the first storm.
  column(-7, 6, [93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103])
  column(-8, 12, [104, 105, 106, 107, 108])
  column(-9, 13, [109, 110, 111, 112])
  column(-10, 14, [113, 114, 115])
  column(-11, 15, [116, 117])
  row(16, -14, [120, 119, 118])
  column(-14, 9, [127, 126, 125, 124, 123, 122, 121])
  row(9, -18, [133, 137, 129, 128])
  row(10, -18, [132, 131, 130])
  row(8, -18, [134, null, 136])
  put(135, -16, 11)
  // A nine-room labyrinth directly south of the old gate.
  column(-2, 7, [138, 139])
  row(9, -3, [147, 140, 141])
  row(10, -3, [146, 148, 142])
  row(11, -3, [145, 144, 143])
  // The long twisting galleries in the east and the talking orb.
  row(-1, 8, [151, 152, 157, 158, 163, 164, 169, 170, 175, 176, 201, 200, 198, 199, 203])
  row(0, 8, [150, 153, 156, 159, 162, 165, 168, 171, 174, 177, 202, 196, 197])
  row(2, 8, [149, 154, 155, 160, 161, 166, 167, 172, 173, 178, 194, 195])
  column(17, 3, [179, 180, 181, 182])
  column(18, 6, [183, 184, 185, 193, 189])
  column(19, 8, [186, 187, 188])
  column(17, 8, [192, 191, 190])
  row(-2, 14, [246, 249])
  column(22, -3, [205, 204])
  put(250, 19, -3)
  row(-3, 14, [206, 245, 251])
  row(-4, 15, [207, 253])
  row(-5, 15, [248, 247])
  row(-6, 15, [252, 244])
  put(208, 16, -7)
  // The vine-covered maze wraps on both axes.
  row(-8, 13, [240, 237, 230, 209, 210, 211, 212])
  row(-9, 13, [241, 236, 231, 228, 221, 214, 213])
  row(-10, 13, [242, 235, 232, 227, 222, 220, 215])
  row(-11, 13, [243, 234, 233, 226, 223, 219, 216])
  row(-12, 13, [239, 238, 229, 225, 224, 218, 217])
  // The ridge ascends via an elbow and doubles back into the storm.
  row(-9, -3, [256, 254])
  row(-10, -3, [258, 257])
  row(-11, -8, [262, 260, 259, 255, null, 261])
  row(-12, -9, [275, 276])
  put(274, -9, -13)
  row(-14, -9, [273, 272, 271, 270, 269, 268])
  column(-4, -17, [265, 266, 267])
  row(-17, -8, [280, 284, 263, 264])
  row(-16, -8, [279, 278, 277])
  row(-18, -8, [281, 282, 283])
  return at
}
const point = (x, z, level) => ({ x: x * block, z: z * block, level })
export function survey(rooms, physical = false) {
  const occupied = new Map()
  const landscape = outerSurvey()
  if (physical) physicalTrails(rooms, landscape)
  function place(id, center) {
    const r = rooms[id],
      slot = [center.level, center.x, center.z].join()
    if (r.center) {
      if (r.center.x !== center.x || r.center.z !== center.z || r.center.level !== center.level)
        throw Error('Inconsistent distance to ' + id)
      return false
    }
    if (occupied.has(slot)) throw Error('Overlap at ' + id + ' and ' + occupied.get(slot))
    r.center = center
    occupied.set(slot, id)
    return true
  }
  for (const r of rooms) {
    if (r.id > 312) continue
    const [x, z] = town[r.id] ?? landscape[r.id]
    place(r.id, town[r.id] ? point(x - 2, z + 4, 'surface') : point(x, z, 'surface'))
  }
  for (const [start, level] of [
    [316, 'tower'],
    [330, 'lab'],
    [340, 'works'],
    [351, 'capsule'],
    [334, 'limbo'],
    [352, 'return'],
  ]) {
    const queue = [[start, 0, 0]]
    for (const [id, x, z] of queue) {
      if (!place(id, point(x, z, level)) || id === 351 || id === 334) continue
      for (const [d, n] of Object.entries(rooms[id].exits)) {
        if (n === 351) continue
        const c = cardinal[d]
        const stride = (id === 341 && n === 346) || (id === 346 && n === 341) ? 2 : 1
        queue.push([n, x + c.x * stride, z + c.z * stride])
      }
    }
  }
  let nextArc = 0
  const corridors = new Map()
  for (const r of rooms) {
    if (!r.center) throw Error('Unplaced station ' + r.id)
    const { x, z, level } = r.center
    r.roads = {}
    const ports = r.id === 299 ? { ...r.exits, E: 304 } : r.exits
    for (const [d, n] of Object.entries(ports)) {
      const b = rooms[n].center,
        c = cardinal[d]
      if (b.level !== level || (n === r.id && level !== 'surface')) continue
      const dx = b.x - x,
        dz = b.z - z,
        length = dx * c.x + dz * c.z
      const lateral = dz * c.x - dx * c.z
      // Some exits double back, wrap a maze edge or have no reverse exit.
      // Keep the table authoritative. Use a continuous, independently
      // traversable trail with the requested compass heading at either end.
      const detour =
        (r.id === 263 && n === 280) ||
        (r.id === 280 && n === 263) ||
        (r.id === 206 && n === 251) ||
        (r.id === 251 && n === 206)
      const inverse = rooms[n].exits[c.back] === r.id || (r.id === 304 && n === 299)
      if (level === 'surface' && (lateral !== 0 || length < block || !inverse || detour)) {
        const turn = (r.id * 43 + n * 117 + (d === 'N' || d === 'W' ? 1 : 0)) % 2 ? 1 : -1
        r.roads[d] = { ...arcRoad(n, length, lateral, turn, inverse), arc: nextArc++ }
        continue
      }
      if (dx * c.z !== dz * c.x || length < block)
        throw Error('Misaligned street from ' + r.id + ' ' + d + ' to ' + n)
      const pair = [r.id, n].sort((a, b) => a - b).join('-')
      for (let i = block; i < length; i += block) {
        const sq = [level, x + c.x * i, z + c.z * i].join()
        if (occupied.has(sq) || (corridors.has(sq) && corridors.get(sq) !== pair))
          throw Error('Street ' + pair + ' passes through ' + (occupied.get(sq) ?? corridors.get(sq)))
        corridors.set(sq, pair)
      }
      // A bend is measured to the walker's right. Both directions of the
      // same path describe the same physical curve and the same verge.
      const wild = level === 'surface' && r.id < 285 && n < 285
      const first = Math.min(r.id, n),
        last = Math.max(r.id, n)
      const hash = Math.imul(first + 7383, 17539) ^ Math.imul(last + 43, 79247)
      const deflection =
        wild && (first > 11 || last > 40)
          ? ((hash % 103) / 51 - 1) * Math.min(physical ? 3.26 : 5.7, length * 0.098)
          : 0
      const bend = r.id === first ? deflection : -deflection
      const width = wild
        ? 5.4 + (hash % 18) * 0.096
        : pair === '1-286'
          ? 2.75
          : level === 'surface'
            ? 3.4
            : 2.7
      r.roads[d] = { id: n, length, width, ...(wild ? { bend } : {}) }
    }
  }
}
export function openRoads(r, exits) {
  return Object.fromEntries(Object.entries(r.roads).filter(([d, road]) => exits[d] === road.id))
}
