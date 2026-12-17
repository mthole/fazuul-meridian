import { cardinal } from './public/layout.js'

// An alternative to the MajorBBS compass rules. Keep the wall, the sights,
// all item locations and every encounter in place. Only featureless, empty
// clearings move. Coordinates are in survey blocks, east and south positive.
const relocated = {
  // Real alternatives around the two sides of the derelict.
  271: [-9, -11],
  259: [-8, -9],
  269: [-7, -9],
  // A return around the north headland, a split in the ravine and a
  // longer way back from the western statues.
  88: [1, -9],
  91: [-1, -9],
  94: [-9, 6],
  96: [-9, 10],
  124: [-12, 13],
  // The wall paths converge at the eastern entrance to the force field.
  199: [5, 0],
}

// Long uninterrupted rows in the galleries and the square vine garden
// offered no navigation choices. Leave pockets of woodland across them.
// Each entry closes the trail at BOTH ends.
const breaks = [
  [154, 155],
  [166, 167],
  [172, 173],
  [156, 159],
  [165, 168],
  [174, 177],
  [158, 163],
  [169, 170],
  [176, 201],
  [242, 235],
  [236, 231],
  [234, 235],
  [227, 222],
  [211, 214],
  [221, 222],
  [218, 219],
  [215, 220],
]

// Every step here is reciprocal. These are specific trails, not inferred
// adjacency between rooms that happen to be near each other on the map.
const walks = [
  // Eastern city wall, and the long route around the coral promontory.
  [13, 199, 14],
  [45, 199],
  [198, 203],
  [200, 250],
  // Twin loops at the wreck. From the hull the north and west paths
  // rejoin above it, while south winds back to the eastern approach.
  [260, 255],
  [268, 270, 272],
  [262, 271, 275],
  [262, 276],
  [262, 259, 269, 260],
  [278, 284],
  // The exposed headland and original tree line to the west.
  [81, 88, 91, 82],
  [91, 254],
  [61, 87, 89],
  [90, 66],
  // The forks meet again below the ridge before the statue country.
  [93, 95, 97],
  [93, 94, 96, 97],
  [99, 104],
  [123, 125],
  [123, 124, 118],
  [134, 136],
  [131, 137],
  // A second approach to the orb. Alternating forks around the two
  // thunderheads open the inner grove and the hanging vines.
  [182, 192],
  [169, 246],
  [170, 249],
  [206, 245],
  [248, 247, 244],
  [230, 209],
  [232, 227],
  [225, 229, 233],
  [238, 234],
  [239, 243],
]
export function physicalTrails(rooms, sites) {
  const wild = rooms.filter((r) => sites[r.id])
  const graph = new Map(wild.map((r) => [r.id, {}]))
  function link(a, b) {
    const [x, z] = sites[a],
      [u, v] = sites[b]
    const d = Object.keys(cardinal).find((d) => {
      const c = cardinal[d]
      return (u - x) * c.x + (v - z) * c.z > 0 && (u - x) * c.z === (v - z) * c.x
    })
    if (!d) throw Error('Misaligned forest trail ' + a + ' to ' + b)
    const back = cardinal[d].back
    for (const [from, k, to] of [
      [a, d, b],
      [b, back, a],
    ]) {
      const ports = graph.get(from)
      if (ports[k] != null && ports[k] !== to) throw Error('Overlapping forest trail ' + from + ' ' + k)
      ports[k] = to
    }
  }
  // Retain every usable two-way compass trail except the named breaks,
  // the two historic detours through occupied cells, and moved mouths.
  for (const r of wild) {
    const a = r.id,
      [x, z] = sites[a]
    for (const [d, b] of Object.entries(r.exits)) {
      if (!sites[b]) {
        if (b !== 1) graph.get(a)[d] = b
        continue
      }
      if (a >= b || relocated[a] || relocated[b]) continue
      if (breaks.some(([i, j]) => i === a && j === b)) continue
      const c = cardinal[d],
        [u, v] = sites[b]
      if (
        rooms[b].exits[c.back] !== a ||
        (u - x) * c.x + (v - z) * c.z <= 0 ||
        (u - x) * c.z !== (v - z) * c.x
      )
        continue
      if ((a === 206 && b === 251) || (a === 263 && b === 280)) continue
      link(a, b)
    }
  }
  for (const [id, coords] of Object.entries(relocated)) {
    const r = rooms[id]
    if (r.message !== 'FAZ120' || r.props.length || r.site) throw Error('Landmark must stay in place: ' + id)
    sites[id] = coords
  }
  for (const walk of walks) for (let i = 1; i < walk.length; i++) link(walk[i - 1], walk[i])
  // The tarmac's force field lets pilots enter but never leave. All
  // three historical approaches now meet at the same visible opening.
  graph.get(199).W = 1
  for (const r of wild) {
    r.archivedExits = r.exits
    r.exits = graph.get(r.id)
  }
}
