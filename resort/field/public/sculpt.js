import { receiveSun } from './shadows.js'
import * as T from './three.js'
import { coloredGeometry, group, mesh, rod, tau } from './forms.js'

// Bake immobile districts in spatial batches, leaving interactive objects,
// labels, moving parts and the player free to update independently.
const stone = new T.MeshLambertMaterial({ vertexColors: true })
const lamps = new T.MeshBasicMaterial({ vertexColors: true })
const cache = new Map()
function simple(shape, radius) {
  const kind = shape.type
  if (kind === 'SphereGeometry') {
    if (radius < 0.45) {
      if (!cache.has('pearl')) cache.set('pearl', new T.SphereGeometry(1, 8, 6))
      return cache.get('pearl')
    }
    if (!cache.has(kind)) cache.set(kind, new T.SphereGeometry(1, 11, 7))
    return cache.get(kind)
  }
  if (kind === 'TorusGeometry') {
    const { tube } = shape.parameters
    const small = radius < 1.25
    const key = (small ? 't' : 'T') + tube
    if (!cache.has(key)) cache.set(key, new T.TorusGeometry(1, tube, small ? 4 : 5, small ? 16 : 24))
    return cache.get(key)
  }
  return shape
}
export function masonry(root, span = 40, details = false) {
  const inv = new T.Matrix4(),
    work = new T.Matrix4()
  root.updateWorldMatrix(true, true)
  inv.copy(root.matrixWorld).invert()
  const lots = new Map()
  root.traverse((child) => {
    if (!child.isMesh || child.material.map || child.isInstancedMesh || child.userData.moving) return
    const luminous = child.material.isMeshBasicMaterial
    work.multiplyMatrices(inv, child.matrixWorld)
    const id = [Math.round(work.elements[12] / span), Math.round(work.elements[14] / span), luminous].join(
      ',',
    )
    if (!lots.has(id)) lots.set(id, { luminous, pieces: [] })
    const bin = lots.get(id)
    const geo = simple(child.geometry, details ? work.getMaxScaleOnAxis() : Infinity)
    bin.pieces.push([child, geo, work.clone()])
  })
  for (const { luminous, pieces } of lots.values()) {
    const geo = coloredGeometry(pieces)
    const o = new T.Mesh(geo, luminous ? lamps : stone)
    o.castShadow = !luminous
    if (o.castShadow) receiveSun(o)
    o.userData.fixed = true
    root.add(o)
    for (const [m] of pieces) m.removeFromParent()
  }
  const clean = (p) => {
    for (const c of [...p.children])
      if (c.isGroup) {
        clean(c)
        if (!c.children.length) c.removeFromParent()
      }
  }
  clean(root)
  return root
}
// Local brasswork, lanterns and signs leave the cache with their room.
export function fittings(root, indoor = false) {
  masonry(root, 48, true)
  for (const m of root.children) {
    if (!m.userData.fixed) continue
    m.userData.release = () => m.geometry.dispose()
    if (indoor) m.castShadow = false
  }
  return root
}

// Thick curved ribs with a rectangular section. X is the span and Z the depth.
// A single silhouette avoids dozens of joints on carved arches and hulls.
export function rib(p, c, x, y, z, rx, ry, w, depth, a = 0, b = Math.PI, n = 22) {
  const points = [],
    idx = []
  for (let k = 0; k <= n; k++) {
    const t = a + ((b - a) * k) / n
    for (const [m, s] of [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ])
      points.push(Math.cos(t) * (rx + w * 0.5 * m), Math.sin(t) * (ry + w * 0.5 * m), s * depth * 0.5)
    if (!k) continue
    const o = (k - 1) * 4
    for (let j = 0; j < 4; j++) {
      const u = o + j,
        v = o + ((j + 1) % 4)
      idx.push(u, u + 4, v, v, u + 4, v + 4)
    }
  }
  const j = n * 4
  idx.push(0, 1, 2, 0, 2, 3, j + 2, j + 1, j, j + 3, j + 2, j)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setIndex(idx)
  const geo = g.toNonIndexed()
  geo.computeVertexNormals()
  return mesh(p, geo, c, x, y, z)
}
export function drape(p, c, x, y, z, width, length, drop = 1.6, wave = 0.34) {
  const geo = new T.PlaneGeometry(width, length, 4, 10)
  const pos = geo.attributes.position
  for (let k = 0; k < pos.count; k++) {
    const u = pos.getX(k) / width,
      t = pos.getY(k) / length + 0.5
    pos.setZ(k, -Math.sin(t * Math.PI) * drop + Math.cos(u * tau) * wave)
  }
  geo.computeVertexNormals()
  const s = mesh(p, geo, c, x, y, z)
  s.rotation.x = -Math.PI / 2
  const reverse = geo.clone()
  const ids = reverse.index.array
  for (let i = 0; i < ids.length; i += 3) {
    const v = ids[i]
    ids[i] = ids[i + 1]
    ids[i + 1] = v
  }
  reverse.computeVertexNormals()
  const under = mesh(p, reverse, c, x, y - 0.021, z)
  under.rotation.x = -Math.PI / 2
  return s
}
export function cable(p, c, a, b, r, drop, n = 11) {
  let start = a
  for (let i = 1; i <= n; i++) {
    const t = i / n,
      next = a.map((u, j) => u + (b[j] - u) * t - (j === 1 ? Math.sin(t * Math.PI) * drop : 0))
    rod(p, c, start, next, r, r, 5)
    start = next
  }
}
