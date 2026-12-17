import * as T from './three.js'
import { group, mesh, rod, tau } from './forms.js'

// Bake immobile districts in spatial batches, leaving interactive objects,
// labels, moving parts and the player free to update independently.
const stone = new T.MeshLambertMaterial({ vertexColors: true })
const lamps = new T.MeshBasicMaterial({ vertexColors: true })
const cache = new Map()
function simple(shape) {
  const kind = shape.type
  if (kind === 'SphereGeometry') {
    if (!cache.has(kind)) cache.set(kind, new T.SphereGeometry(1, 11, 7))
    return cache.get(kind)
  }
  if (kind === 'TorusGeometry') {
    const { tube } = shape.parameters
    const key = 'T' + tube
    if (!cache.has(key)) cache.set(key, new T.TorusGeometry(1, tube, 5, 24))
    return cache.get(key)
  }
  return shape
}
export function masonry(root, span = 40) {
  const inv = new T.Matrix4(),
    work = new T.Matrix4(),
    normal = new T.Matrix3(),
    v = new T.Vector3()
  root.updateWorldMatrix(true, true)
  inv.copy(root.matrixWorld).invert()
  const lots = new Map()
  root.traverse((child) => {
    if (!child.isMesh || child.material.map || child.isInstancedMesh) return
    const luminous = child.material.isMeshBasicMaterial
    work.multiplyMatrices(inv, child.matrixWorld)
    const id = [Math.round(work.elements[12] / span), Math.round(work.elements[14] / span), luminous].join(
      ',',
    )
    if (!lots.has(id)) lots.set(id, { luminous, pieces: [], vc: 0, ic: 0 })
    const bin = lots.get(id)
    const geo = simple(child.geometry)
    bin.vc += geo.attributes.position.count
    bin.ic += geo.index?.count || geo.attributes.position.count
    bin.pieces.push([child, geo, work.clone()])
  })
  for (const { luminous, pieces, vc, ic } of lots.values()) {
    const vertices = new Float32Array(vc * 3),
      normals = new Int8Array(vc * 3),
      colors = new Uint8Array(vc * 3)
    const faces = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic)
    let k = 0,
      l = 0
    for (const [child, g, m] of pieces) {
      const { position: p, normal: n } = g.attributes
      const offset = k / 3,
        c = child.material.color
      normal.getNormalMatrix(m)
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(vertices, k)
        v.fromBufferAttribute(n, i).applyNormalMatrix(normal)
        normals[k] = v.x * 127
        normals[k + 1] = v.y * 127
        normals[k + 2] = v.z * 127
        colors[k] = Math.round(c.r * 255)
        colors[k + 1] = Math.round(c.g * 255)
        colors[k + 2] = Math.round(c.b * 255)
        k += 3
      }
      if (g.index) for (const j of g.index.array) faces[l++] = j + offset
      else for (let j = 0; j < p.count; j++) faces[l++] = j + offset
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(vertices, 3))
    geo.setAttribute('normal', new T.BufferAttribute(normals, 3, true))
    geo.setAttribute('color', new T.BufferAttribute(colors, 3, true))
    geo.setIndex(new T.BufferAttribute(faces, 1))
    geo.computeBoundingSphere()
    const o = new T.Mesh(geo, luminous ? lamps : stone)
    o.castShadow = o.receiveShadow = !luminous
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
