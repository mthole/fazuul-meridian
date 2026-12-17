import * as T from './three.js'
import { group, box, rod, cyl, jewel, brass, ink, bone, light, ion, seeded, mesh, add } from './forms.js'
import { island } from './island.js'
import { lead } from './paths.js'
import { cardinal } from './layout.js'
import { ramp, regionAt, regions } from './terrain.js'
import { masonry } from './sculpt.js'

// Long exits rise above the trees. Slats unfurl ahead of the walker and
// settle back behind them. No fade, loading screen, or camera-cut at arrival.
const material = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
const edgeMaterial = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
function crossingMesh(arc) {
  const { path, step } = island.profiles[arc]
  const { x, z } = island.plan.arcs[arc]
  const tone = regions[regionAt(x, z)]
  const positions = [],
    colors = [],
    index = [],
    edge = [],
    lit = [],
    seams = []
  const rgb = new T.Color()
  const stripe = (j, left, right, h, c, glow = false, gap = 0) => {
    const a = path[j],
      b = path[j + 1],
      pts = glow ? edge : positions,
      col = glow ? lit : colors,
      faces = glow ? seams : index
    const k = pts.length / 3,
      dx = (b.x - a.x) * gap,
      dz = (b.z - a.z) * gap
    rgb.set(c)
    for (const [p, s] of [
      [a, 1],
      [b, -1],
    ])
      for (const d of [left, right]) {
        pts.push(p.x + d * p.sx + s * dx, p.y + h, p.z + d * p.sz + s * dz)
        col.push(rgb.r, rgb.g, rgb.b)
      }
    faces.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
  }
  const wood = [0x714936, 0x996443, 0xa57552, 0x8a5e45, 0x996a49]
  const rng = seeded(arc * 19421)
  for (let j = 0; j < path.length - 1; j++) {
    const type = j % 7 === 0
    // A woven bronze underside, visible from the forest and from lower
    // bridges. The twin light strips follow the same curve on either face.
    stripe(j, -1.83, 1.83, -0.128, j % 2 ? 0x497779 : 0x42676d)
    stripe(j, -1.38, 1.38, -0.14, type ? 0xe1ba7a : 0x33616b, true, 0.043)
    for (const s of [-1, 1]) {
      stripe(j, s * 1.38, s * 1.45, -0.149, type ? light : 0x6dc8c1, true, 0.088)
      stripe(j, s * 1.761, s * 1.824, -0.153, 0xc58342, true, 0.016)
    }
    stripe(j, -1.79, 1.79, 0.036, wood[Math.floor(rng() * wood.length)], false, 0.033)
    stripe(j, -0.43, 0.43, 0.047, type ? tone.track : tone.leaf)
    for (const s of [-1, 1]) {
      stripe(j, s * 1.56, s * 1.745, 0.066, brass)
      stripe(j, s * 1.42, s * 1.48, 0.078, type ? light : ion, true, 0.044)
    }
    stripe(j, -0.088, 0.088, 0.065, type ? light : 0xc98b52, true, 0.071)
  }
  const root = new T.Group()
  for (const [pts, col, faces, mat] of [
    [positions, colors, index, material],
    [edge, lit, seams, edgeMaterial],
  ]) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    g.setIndex(faces)
    g.computeVertexNormals()
    const m = new T.Mesh(g, mat)
    m.receiveShadow = mat === material
    m.userData.stride = faces.length / (path.length - 1)
    root.add(m)
  }
  return { root, step, path, visible: 0 }
}
function markers(p) {
  for (const road of island.plan.arcs) {
    const c = cardinal[road.d],
      r = group(p, road.x, 0, road.z)
    r.rotation.y = -c.angle
    for (const side of [-1, 1]) {
      const x = road.x + c.x * 7.75 - c.z * 2.11 * side,
        z = road.z + c.z * 7.75 + c.x * 2.11 * side
      const q = group(r, 2.11 * side, island.ground(x, z), -7.75)
      cyl(q, ink, 0, 0.172, 0, 0.19, 1.22, 0.145, 6)
      cyl(q, brass, 0, 0.69, 0, 0.19, 0.099, 0.19, 6)
      jewel(q, ion, 0, 0.89, 0, 0.136, 0.286, 0.136)
    }
  }
  masonry(p, 55)
}
export function crossings(scene) {
  const root = group(scene),
    posts = group(root),
    track = new Map()
  markers(posts)
  return (dt, level, room, pilot, walkers) => {
    root.visible = level === 'surface'
    if (!root.visible) return
    for (const m of posts.children) {
      const { center, radius } = m.geometry.boundingSphere
      const dist = Math.hypot(pilot.x - center.x, pilot.z - center.z) - radius
      m.visible = dist < 148
      m.castShadow = false
    }
    const current = new Map()
    for (const [d, lane] of Object.entries(room.roads))
      if (lane.arc != null) {
        // Grow the near end well before stepping onto it. Distant tangled
        // passages remain dormant until someone commits to a direction.
        const c = cardinal[d],
          dx = pilot.x - room.center.x,
          dz = pilot.z - room.center.z
        const along = dx * c.x + dz * c.z,
          across = Math.abs(dx * c.z - dz * c.x)
        const approach = ramp(1, 6, along) * (1 - ramp(1.75, 4, across))
        current.set(lane.arc, Math.min(lane.length, 32 + 93 * approach))
      }
    for (const w of [pilot, ...walkers]) {
      if (w.arc == null) continue
      current.set(w.arc, Math.max(w.along - lead + 108, current.get(w.arc) || 0))
    }
    for (const [arc] of current)
      if (!track.has(arc)) {
        const b = crossingMesh(arc)
        root.add(b.root)
        track.set(arc, b)
      }
    for (const [arc, b] of track) {
      const end = !!current.get(arc)
      const target = current.get(arc) || 0
      if (!end && b.retract == null) b.retract = 3.4
      if (end) b.retract = null
      if (!end && (b.retract -= dt) > 0) continue
      const n = b.path.length - 1
      const goal = Math.min(n, target / b.step)
      const next =
        goal < b.visible ? Math.max(goal, b.visible - 126 * dt) : Math.min(goal, b.visible + 310 * dt)
      b.visible = Math.max(next, pilot.arc === arc ? (pilot.along - lead + 36) / b.step : 0)
      if (!end && b.visible <= 0) {
        root.remove(b.root)
        for (const part of b.root.children) part.geometry.dispose()
        track.delete(arc)
      } else
        for (const m of b.root.children)
          m.geometry.setDrawRange(0, Math.min(n, Math.ceil(b.visible)) * m.userData.stride)
    }
  }
}
