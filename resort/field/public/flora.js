import { softenSun } from './shadows.js'
import { visibility, landscapeCache } from './stream.js'
import * as T from './three.js'
import { group, seeded, tau } from './forms.js'
import { island } from './island.js'
import { noise, clamp, ramp, sea, regionAt, regions } from './terrain.js'

// Each stand is a single locally culled mesh. Vertex colours pick up the
// lighter sunlit tips, darker leaf ribs and a little shade near the roots.
const wind = { value: 0 }
const foliage = new T.MeshLambertMaterial({ side: T.DoubleSide, vertexColors: true })
foliage.onBeforeCompile = (shader) => {
  softenSun(shader)
  // At a subpixel leaf edge MSAA may extrapolate the vertex colour
  // outside its range. Clamp before lighting so fog stays free of specks.
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <color_fragment>',
    `#include <color_fragment>
    diffuseColor.rgb=clamp(diffuseColor.rgb,0.,1.);`,
  )
  shader.uniforms.breeze = wind
  shader.vertexShader =
    'attribute float sway;uniform float breeze;\n' +
    shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
 float air=.55*sin(position.x*.36+position.z*.25+1.27*breeze)+.45*cos(position.x*.21+position.y*.93+breeze*.87);
 transformed.xz+=vec2(1.,.431)*sway*(air+.13*sin(position.z*2.721+breeze*2.113));`,
    )
}
export const palette = {
  wall: [0x165b50, 0x247b4c, 0x50a24d, 0xa9c854, 0xff953b, 0x624432],
  rust: [0x335d45, 0x749337, 0xb35726, 0xf8bb4e, 0xff742e, 0x693729],
  crown: [0x123c3f, 0x126b5c, 0x389664, 0x89cd4e, 0x6cfee0, 0x463c2b],
  port: [0x246657, 0x268473, 0x549e57, 0xcacd5a, 0xf36635, 0x785037],
  high: [0x293a52, 0x385971, 0x44857e, 0x92c7c6, 0xfac453, 0x46435b],
  dawn: [0x5c3529, 0xa13a2f, 0xe76631, 0xf59a48, 0xffd373, 0x673839],
  glass: [0x16616b, 0x147e74, 0x31ba9b, 0x90ecc7, 0xff8378, 0x715336],
  coast: [0x216059, 0x2c8b6b, 0x969f4b, 0xd8c45e, 0xff7734, 0x865134],
  salt: [0x684052, 0xb24a65, 0xe77173, 0xffcf97, 0x85ebdb, 0x894550],
  veil: [0x222744, 0x494577, 0x7864ac, 0xb89be8, 0x63ddfa, 0x463850],
}
const colorCache = new Map()
function rgb(c) {
  if (!colorCache.has(c)) {
    const t = new T.Color(c)
    colorCache.set(c, [t.r * 255, t.g * 255, t.b * 255])
  }
  return colorCache.get(c)
}
export class Stand {
  p = []
  c = []
  faces = []
  sway = []
  sprigs = []
  vertex(x, y, z, color, level = 1, weight = 0) {
    this.p.push(x, y, z)
    const col = rgb(color)
    this.c.push(Math.min(255, level * col[0]), Math.min(255, level * col[1]), Math.min(255, level * col[2]))
    this.sway.push(weight)
  }
  // Independently rotated rings make branching trunks and basalt spires.
  stem(from, to, base, tip, c, top = c, n = 5, flex = 0) {
    const [x, y, z] = from,
      [a, b, d] = to
    const delta = Math.hypot(a - x, b - y, d - z)
    if (!delta) return
    const dx = (a - x) / delta,
      dz = (d - z) / delta,
      dy = (b - y) / delta
    const len = Math.sqrt(dx * dx + dz * dz) || 1
    const sx = len === 1 && dx === 0 ? 1 : dz / len,
      sz = -dx / len
    const tx = sz * dy,
      tz = -sx * dy,
      ty = dz * sx - dx * sz
    const k = this.p.length / 3
    for (let j = 0; j < n; j++) {
      const a1 = (j * tau) / n
      const u = Math.cos(a1),
        v = Math.sin(a1)
      const X = u * sx + v * tx,
        Y = v * ty,
        Z = u * sz + v * tz
      this.vertex(x + X * base, y + Y * base, z + Z * base, c, 0.66)
      this.vertex(a + X * tip, b + Y * tip, d + Z * tip, top, 1, flex)
      const m = k + 2 * j,
        l = k + 2 * ((j + 1) % n)
      this.faces.push(m, m + 1, l, l, m + 1, l + 1)
    }
    for (let j = 1; j < n - 1; j++) this.faces.push(k + 1, k + j * 2 + 1, k + j * 2 + 3)
  }
  // Faceted seed pods, canopies, exposed roots and stacked rock.
  pod(x, y, z, w, h, d, c, tip = c, n = 6, weight = 0) {
    const start = this.p.length / 3
    this.vertex(x, y - h, z, c, 0.49)
    this.vertex(x + 0.16 * w, y + h, z - 0.04 * d, tip, 1.05, weight)
    const k = start + 2
    for (let j = 0; j < n; j++) {
      const a = (j * tau) / n,
        r = j % 2 ? 0.91 : 1.07
      this.vertex(
        x + Math.sin(a) * w * r,
        y + h * (j % 2 ? 0.18 : -0.14),
        z + Math.cos(a) * d * r,
        c,
        0.8 + (j % 3) * 0.1,
        weight * 0.52,
      )
      const b = k + j,
        e = k + ((j + 1) % n)
      this.faces.push(start, e, b, start + 1, b, e)
    }
  }
  leaf(x, y, z, theta, len, wide, rise, c, tip, fold = 0.25, fall = 0) {
    const v = Math.sin(theta),
      u = Math.cos(theta),
      k = this.p.length / 3
    const bend = 0.024 + len * 0.031
    this.vertex(x, y, z, c, 0.6)
    const bx = x + v * len * 0.47,
      by = y + rise * 0.63 + fold * len,
      bz = z + u * len * 0.47
    this.vertex(bx - u * wide, by, bz + v * wide, c, 0.89, bend * 0.4)
    this.vertex(bx, by + wide * 0.31, bz, tip, 0.78, bend * 0.41)
    this.vertex(bx + u * wide, by, bz - v * wide, c, 1.04, bend * 0.4)
    this.vertex(x + v * len, y + rise - fall, z + u * len, tip, 1.12, bend)
    this.faces.push(k, k + 1, k + 2, k + 1, k + 4, k + 2, k, k + 2, k + 3, k + 2, k + 4, k + 3)
  }
  cluster(x, y, z, r, p, seed, n = 8) {
    for (let i = 0; i < n; i++) {
      const a = seed + i * 2.399,
        s = r * (0.66 + 0.29 * Math.sin(a * 1.27))
      this.leaf(x, y, z, a, s, s * 0.231, r * (0.18 + (0.69 * (i % 5)) / 4), p[i % 2], p[(i % 3) + 1], 0.247)
    }
  }
  finish() {
    if (!this.p.length) return null
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3))
    g.setAttribute('color', new T.Uint8BufferAttribute(this.c, 3, true))
    g.setAttribute('sway', new T.Float32BufferAttribute(this.sway, 1))
    g.setIndex(this.faces)
    g.computeVertexNormals()
    g.computeBoundingSphere()
    const m = new T.Mesh(g, foliage)
    if (this.sprigs.length) {
      m.sprigs = this.sprigs
      g.attributes.position.setUsage(T.DynamicDrawUsage)
      g.boundingSphere.radius += 1
    }
    m.receiveShadow = true
    return m
  }
}
function palm(s, p, x, y, z, h, rng, rich) {
  const theta = rng() * tau,
    l = h * 0.127,
    tx = Math.sin(theta) * l,
    tz = Math.cos(theta) * l
  const root = [x, y - 0.6, z],
    mid = [x + tx * 0.78, y + h * 0.53, z + tz * 0.5],
    top = [x + tx, y + h, z + tz]
  s.stem(root, mid, 0.063 * h, 0.039 * h, p[5], p[5])
  s.stem(mid, top, 0.043 * h, 0.029 * h, p[5], 0xa37244)
  const [X, Y, Z] = top
  const count = rich ? 18 : 14
  for (let i = 0; i < count; i++) {
    const a = theta + i * 2.4,
      r = h * (0.261 + rng() * 0.173)
    const lift = (i % 5) * 0.067 * h
    s.leaf(
      X,
      Y - 0.051 * h,
      Z,
      a,
      r,
      r * (0.108 + rng() * 0.087),
      lift,
      p[i % 3],
      p[(i % 2) + 2],
      0.398,
      h * 0.164,
    )
  }
  if (rich) {
    for (let i = 0; i < 5; i++) {
      const a = i * 2.23
      s.pod(
        X + Math.sin(a) * 0.42,
        Y - 0.6 - rng() * 0.23,
        Z + Math.cos(a) * 0.42,
        0.268,
        0.5,
        0.29,
        p[4],
        p[3],
        5,
      )
    }
  }
}
function canopy(s, p, x, y, z, h, rng, rich) {
  const trunk = h * 0.069,
    t = rng() * tau,
    top = [x + Math.sin(t), y + h * 0.61, z + Math.cos(t)]
  s.stem([x, y - 1.17, z], top, trunk * 1.34, trunk * 0.68, p[5], p[5], 7)
  const n = 6
  for (let i = 0; i < n; i++) {
    const a = t + i * 2.323,
      r = h * (0.16 + rng() * 0.121),
      u = Math.sin(a),
      v = Math.cos(a)
    const X = x + u * r,
      Y = y + h * (0.67 + rng() * 0.25),
      Z = z + v * r
    s.stem(top, [X, Y, Z], trunk * 0.53, trunk * 0.184, p[5], p[0])
    const w = h * (0.189 + rng() * 0.127)
    s.pod(X, Y, Z, w, w * 0.541, w * 0.819, p[i % 2], p[(i % 2) + 1], 7, 0.142)
    s.pod(
      X + w * 0.18,
      Y + w * 0.334,
      Z - w * 0.24,
      w * 0.83,
      w * 0.41,
      w * 0.664,
      p[(i % 2) + 1],
      p[(i % 2) + 2],
      6,
      0.131,
    )
    if (!rich) {
      if (i % 2) {
        rng()
        rng()
        rng()
      }
      continue
    }
    s.stem(
      [x + u * h * 0.197, y - 0.823, z + v * h * 0.197],
      [x, y + h * 0.289, z],
      trunk * 0.65,
      trunk * 0.32,
      p[0],
      p[5],
    )
    if (i % 2) {
      for (const off of [-0.39, 0, 0.436]) {
        const ht = 1.93 + rng() * h * 0.29
        s.stem([X + off, Y - 0.215, Z], [X + off - 0.26, Y - ht, Z + 0.13], 0.06, 0.045, p[1], p[2], 3, 0.32)
        s.pod(X + off - 0.26, Y - ht, Z + 0.17, 0.15, 0.362, 0.15, p[2], p[4], 4, 0.25)
      }
    }
  }
}
function fungus(s, p, x, y, z, h, rng, rich) {
  const tilt = rng() - 0.5,
    r = h * 0.46,
    top = [x + tilt * h * 0.39, y + h * 0.8, z + tilt]
  s.stem([x, y - 0.61, z], top, h * 0.089, h * 0.064, 0xb68354, 0xffd59e, 6)
  const [X, Y, Z] = top
  const cap = (a, b, d, w) => {
    s.stem([a, b - w * 0.31, d], [a, b, d], w * 0.1, w, 0xad4c29, 0xffca69, 9)
    s.stem([a, b - 0.06, d], [a + tilt * 0.61, b + w * 0.31, d], w * 1.032, w * 0.634, p[1], p[2], 10, 0.107)
    s.pod(a + tilt * 0.61, b + w * 0.28, d, w * 0.749, w * 0.217, w * 0.678, p[2], p[3], 9, 0.095)
  }
  cap(X, Y, Z, r)
  if (rich) {
    for (let i = 0; i < 7; i++) {
      const theta = i * 2.4
      s.pod(
        X + r * 0.79 * Math.cos(theta),
        Y + r * 0.185,
        Z + r * 0.818 * Math.sin(theta),
        0.259,
        0.118,
        0.339,
        0xffc972,
        0xffedb3,
        5,
      )
    }
    for (let j = 0; j < 3; j++) {
      const a = 0.35 + j * 0.18
      cap(
        x + (X - x) * a + Math.sin(j * 2.49) * 0.582,
        y + h * a * 0.8,
        z + Math.cos(j * 2.49) * 0.68,
        h * (0.088 + rng() * 0.051),
      )
    }
  }
}
function mineral(s, p, x, y, z, h, rng, rich) {
  const a = rng() * tau
  for (let n = 0; n < 6; n++) {
    const u = Math.sin(n * 2.4 + a),
      v = Math.cos(n * 2.4 + a)
    const ht = n ? h * (0.27 + rng() * 0.53) : h
    const R = ht * (0.072 + rng() * 0.046)
    const b = [x + u * 1.14, y - 0.5, z + v * 0.91],
      top = [x + u * (1.1 + ht * 0.22), y + ht * 0.824, z + v * (1 + ht * 0.19)]
    s.stem(b, top, R, R * 0.772, p[0], p[(n % 2) + 1], 5)
    s.stem(
      top,
      [top[0] + u * R, top[1] + ht * 0.23, top[2] + v * R],
      R * 0.77,
      0.017,
      p[(n % 2) + 2],
      p[3],
      5,
    )
  }
}
function coral(s, p, x, y, z, h, rng, rich) {
  const theta = rng() * tau
  const top = [x, y + h * 0.54, z]
  s.stem([x, y - 0.51, z], top, h * 0.11, h * 0.067, p[5], p[1], 6)
  for (let i = 0; i < 7; i++) {
    const a = theta + i * 2.4,
      r = h * 0.34
    const u = Math.sin(a),
      v = Math.cos(a)
    const fork = [x + r * u, y + h * (0.42 + rng() * 0.34), z + r * v]
    const bud = [x + r * u * 1.27, fork[1] + h * 0.262, z + r * v * 1.27]
    s.stem(top, fork, h * 0.066, h * 0.048, p[1], p[2], 5)
    s.stem(fork, bud, h * 0.052, h * 0.032, p[2], p[3], 5)
    s.pod(...bud, r * 0.491, r * 0.413, r * 0.47, p[2], p[3], 6, 0.113)
    if (rich)
      for (let j = 0; j < 5; j++)
        s.leaf(...bud, a + j * 2.4, h * 0.175, h * 0.051, h * 0.067, p[2], p[3], 0.39)
  }
}
function fern(s, p, x, y, z, h, rng, rich) {
  const angle = rng() * tau
  const n = 4
  for (let i = 0; i < n; i++) {
    const a = angle + i * 2.405,
      ht = h * (0.71 + rng() * 0.28)
    const t = [x + Math.sin(a) * ht * 0.33, y + ht * 0.66, z + Math.cos(a) * ht * 0.33]
    s.stem([x, y - 0.54, z], t, h * 0.071, h * 0.023, p[5], p[1], 6)
    const length = ht * 0.392
    for (let j = -3; j <= 3; j++) {
      const v = j * 0.379,
        u = Math.sin(v)
      s.leaf(
        ...t,
        a + (u < 0 ? Math.PI : 0),
        Math.abs(u) * length + 0.1,
        length * 0.187,
        Math.cos(v) * length,
        p[1],
        j % 2 ? p[2] : p[3],
        0.088,
      )
    }
  }
}
const kinds = {
  rust: [fungus, fungus, canopy, fern],
  wall: [palm, canopy, canopy, palm, fern],
  glass: [mineral, palm, canopy, fern, mineral],
  coast: [palm, palm, canopy, fern],
  crown: [canopy, canopy, fern, palm],
  veil: [mineral, canopy, mineral],
  salt: [coral, palm, coral, fern],
  dawn: [fern, fern, canopy, palm],
  high: [mineral, fern, mineral, palm],
  port: [palm, canopy, palm],
}
// Keep a tapered view between the branches on the six hills. The same
// trees are omitted at every level of detail, even on a reverse approach.
// Grow in the narrow spaces between paths, including on ordinary trails.
// High branches meet over the walkers. Keep their sightline to the ground
// open and respect the clearings reserved for the original directional clues.
function grove(s, p, x, y, z, rng, rich) {
  const t = rng() * tau
  const h = 7.7 + rng() * 5
  const tip = [x + Math.sin(t) * 0.62, y + h, z + Math.cos(t) * 0.62]
  s.stem([x, y - 1.25, z], tip, 0.62, 0.21, p[5], p[0], 6)
  for (let i = 0; i < 4; i++) {
    const a = t + 2.4 * i,
      u = Math.sin(a),
      v = Math.cos(a)
    const x1 = tip[0] + u * 2.17,
      y1 = tip[1] - i * 0.62,
      z1 = tip[2] + v * 2.17
    s.stem([x, y + h * 0.54, z], [x1, y1, z1], 0.32, 0.15, p[5], p[1])
    s.pod(x1, y1, z1, 3.4, 1.37, 2.94, p[i % 2], p[1 + (i % 2)], 6, 0.104)
    if (rich) {
      s.stem([x + u * 1.76, y - 0.39, z + v * 1.76], [x, y + 2.32, z], 0.32, 0.21, p[0], p[5])
      if (i % 2)
        for (let j = 0; j < 3; j++) {
          const b = x1 + 0.48 * j,
            tall = Math.min(1.63 + j * 0.65, y1 - y - 4.4)
          s.stem([b, y1, z1], [b - 0.11, y1 - tall, z1], 0.062, 0.027, p[0], p[2], 3, 0.16)
          s.pod(b - 0.11, y1 - tall, z1, 0.113, 0.27, 0.124, p[2], p[4], 4, 0.15)
        }
    }
  }
  if (rich) s.cluster(x, y - 0.21, z, 2.3, p, t, 10)
}
function breaksInCanopy(x, z) {
  if (Math.abs(x + 104) < 5.92 && ((z > -162 && z < -144) || (z > 92 && z < 112))) return true
  for (const [a, b, u, v, wide] of island.plan.vistas ?? []) {
    const dx = x - a,
      dz = z - b,
      k = dx * u + dz * v
    if (!wide) {
      const ratio = (13 - b) / (-39 - a)
      if (dx < 1 && dx > -188 && Math.abs(dz - dx * ratio) < 8.91 - dx * 0.043) return true
    }
    if (
      k > -11 &&
      k < (wide ? 117 : 151) &&
      Math.abs(dx * v - dz * u) < (wide ? 5.82 + k * 0.092 : 5.17 + k * 0.036)
    )
      return true
  }
  return false
}
export const meters = 32
// Only the low, flexible plants participate. The mesh stays batched, and
// the small section being bent is restored exactly after the recoil.
export function sprig(s, first, x, y, z) {
  let reach = 0
  for (let i = first; i < s.p.length; i += 3) reach = Math.max(reach, Math.hypot(s.p[i] - x, s.p[i + 2] - z))
  if (reach > 0.13) s.sprigs.push({ first, last: s.p.length, x, y, z, r: reach + 0.37 })
}
export function verge(s, x, y, z, p, rng, thick = false) {
  const a = rng() * tau,
    size = thick ? 0.73 + rng() * 0.54 : 0.49 + rng() * 0.48
  for (let i = 0; i < 8; i++) {
    const h = size * (0.59 + rng() * 0.41)
    s.leaf(
      x,
      y - 0.036,
      z,
      a + 2.4 * i,
      h,
      (thick ? 0.176 : 0.127) * h,
      h * (0.38 + 0.51 * (i % 3)),
      p[i % 2],
      p[2 + (i % 2)],
      0.21,
      h * 0.13,
    )
  }
}
export const tileKey = (a, b) => (a + 75) * 1024 + (b + 75) * 3
export function brushwood() {
  const moving = new Set()
  function touch(t, a, tiles, reduced, path) {
    let { x, z } = a.root.position,
      { dx, dz } = a
    if (path) {
      const p = path.local(x, z),
        { c } = path
      x = p.right
      z = -p.along
      const right = c.x * dz - c.z * dx
      dz = -c.x * dx - c.z * dz
      dx = right
    }
    const travel = Math.hypot(dx, dz)
    if (a.ghost || a.obscured || travel < 0.012 || a.run < 0.15) return
    const ux = dx / travel,
      uz = dz / travel
    // Sweep the last step so even a fast guest between two frames can
    // brush a leaf. Include crowns rooted on the other side of a tile seam.
    const radius = 2.6 + travel
    for (let i = Math.floor((x - radius) / meters); i <= Math.floor((x + radius) / meters); i++)
      for (let j = Math.floor((z - radius) / meters); j <= Math.floor((z + radius) / meters); j++) {
        const mesh = tiles.get(tileKey(i, j) + 2)
        if (!mesh?.sprigs) continue
        for (const plant of mesh.sprigs) {
          const rx = plant.x - x,
            rz = plant.z - z,
            reach = plant.r
          if (plant.until > t || Math.abs(rx) > reach + travel || Math.abs(rz) > reach + travel) continue
          const closest = clamp(rx * ux + rz * uz, -travel, 0)
          if ((rx - ux * closest) ** 2 + (rz - uz * closest) ** 2 > reach * reach) continue
          const across = rz * ux - rx * uz,
            sign = Math.sign(across)
          plant.until = t + 0.93
          if (!(a.nextBrush > t)) {
            a.rustle = path
              ? { ...path.flat(-plant.z, plant.x), size: reach }
              : { x: plant.x, z: plant.z, size: reach }
            a.nextBrush = t + 0.32
          }
          if (reduced) continue
          const position = plant.position ?? mesh.geometry.attributes.position
          const rest = position.array.slice(plant.first, plant.last)
          const angle = sign * Math.min(1.26, Math.abs(across) * 1.62)
          const c = Math.cos(angle),
            s = Math.sin(angle)
          moving.add({
            plant,
            position,
            rest,
            start: t,
            u: c * ux - s * uz,
            v: c * uz + s * ux,
            strength: 0.54 + 0.32 * a.run,
          })
        }
      }
  }
  return (t, tiles, players, x, z, reduced, path) => {
    if (players)
      for (const a of players.values()) {
        const p = a.root.position
        if ((p.x - x) ** 2 + (p.z - z) ** 2 < 17 * 17) touch(t, a, tiles, reduced, path)
      }
    for (const pulse of moving) {
      const { plant, position, rest, start, u, v, strength } = pulse
      const age = t - start,
        out = position.array
      if (reduced || !players || age > 0.91) {
        out.set(rest, plant.first)
        moving.delete(pulse)
      } else {
        const angle = strength * 1.78 * Math.exp(-5.6 * age) * Math.sin(12.7 * age)
        const c = Math.cos(angle),
          s = Math.sin(angle)
        for (let k = 0; k < rest.length; k += 3) {
          const h = rest[k + 1] - plant.y
          const along = (rest[k] - plant.x) * u + (rest[k + 2] - plant.z) * v
          const push = along * (c - 1) + h * s
          out[plant.first + k] = rest[k] + push * u
          out[plant.first + k + 1] = plant.y + h * c - along * s
          out[plant.first + k + 2] = rest[k + 2] + push * v
        }
      }
      position.needsUpdate = true
    }
  }
}

export function stand(a, b, kind) {
  const s = new Stand(),
    key = (a + 79) * 7139 + (b + 42) * 75299,
    rand = seeded(key + (kind === 2 ? 923 : 0) + 3517)
  const floor = kind === 2,
    rich = kind === 1
  const limit = floor ? 244 : 57
  const size = meters
  for (let i = 0; i < limit; i++) {
    const x = (a + rand()) * size,
      z = (b + rand()) * size
    const y = island.ground(x, z)
    if (y <= sea - 0.12) continue
    const way = island.sample(island.trail, x, z),
      dist = island.sample(island.nodes, x, z)
    const civic = island.sample(island.civic, x, z)
    if (civic < 7.52 || (civic < 10.9 && dist < 10.6)) continue
    const zone = regionAt(x, z),
      p = palette[zone]
    if (zone === 'port' && (civic < 10.75 || (x >= 10 && x < 42 && Math.abs(z) < 17))) continue
    const shade = island.sample(island.verdure, x, z)
    const rng = seeded(key + i * 175133)
    const bend = island.sample(island.brush, x, z),
      space = (bend - 1.84) * 1.62
    if (floor) {
      if (dist < 5.46 || civic < 7.9) continue
      const edge = Math.min(bend, way),
        first = s.p.length
      if (edge > 0.66 && edge < 1.67 && rng() < 0.58) {
        verge(s, x, y, z, p, rng)
        sprig(s, first, x, y, z)
        continue
      }
      if (space < 0.94 || way < 1.364) continue
      const v = rng(),
        r = (0.12 + rng() * 0.52) * ramp(1.4, 3.74, way)
      if (r < 0.01) continue
      if (v < 0.215) {
        s.pod(
          x,
          y - 0.018,
          z,
          r * 1.14,
          r * 0.491,
          r * 0.883,
          zone === 'high' || zone === 'veil' ? 0x353849 : 0x68544b,
          p[1],
          5,
        )
      } else if (way > 4.81 && space > 2.3 && v < 0.42) {
        s.cluster(x, y - 0.11, z, 0.88 + rng() * 1.162, p, rng() * tau, 6)
      } else {
        const h = r * (0.48 + rng() * 1.41),
          u = rng() * tau
        for (let j = 0; j < 4; j++)
          s.leaf(
            x,
            y - 0.087,
            z,
            u + j * 2.399,
            h * (0.36 + rng() * 0.44),
            0.028 + h * 0.121,
            h * (0.62 + j * 0.15),
            p[0],
            p[(j % 2) + 2],
            0.1,
          )
        if (v < 0.574 || i % 11 === 0) {
          const v = h * 0.411
          s.pod(x, y + h * 0.931, z, v, v * 0.81, v * 0.84, p[4], 0xffefb0, 5, 0.038)
        }
      }
      if (v >= 0.215) sprig(s, first, x, y, z)
      continue
    }
    if (way < 6.72 && dist > 8.47 && civic > 16 && !breaksInCanopy(x, z)) {
      const margin = Math.min(way, bend)
      if (margin > 4.62 && rng() < 0.71) grove(s, p, x, y, z, rng, rich)
      else if (rich && margin > 3.39) {
        s.cluster(x, y - 0.19, z, Math.min(margin - 2.17, 1.85 + rng() * 1.41), p, rng() * tau, 10)
      }
      continue
    }
    if (way < 5.87 || dist < 7.61 || civic < 10.96 || (Math.abs(x) < 111 && Math.abs(z) < 91 && civic < 17.5))
      continue
    if (breaksInCanopy(x, z)) continue
    if (x > 8 && x < 121 && z > 8 && z < 78 && y < 0.18) continue
    if (space < 0.86) continue
    const growth = rng(),
      rock = rng()
    const h = Math.min(
      space,
      (5.8 + Math.pow(growth, 1.21) * 10) *
        (zone === 'crown' ? 1.33 : zone === 'coast' || zone === 'salt' ? 0.71 : 1),
    )
    if (rng() > 0.245 + shade * 1.022 || rock < 0.144 || h < 4.72) {
      if (rock < 0.41) {
        const r = Math.min(3.21, 0.56 + growth * 2.75, space * 0.321)
        const ht = zone === 'high' || zone === 'veil' || zone === 'dawn' ? 2.63 : 0.94
        s.pod(
          x,
          y - r * 0.15,
          z,
          r * 1.13,
          r * ht,
          r,
          zone === 'high' || zone === 'veil' ? 0x404459 : zone === 'dawn' ? 0x843e31 : 0x695742,
          zone === 'high' ? 0xbad0d3 : p[1],
          7,
        )
      } else if (rich) s.cluster(x, y - 0.24, z, Math.min(space, 1.52 + growth * 1.66), p, rng() * tau, 8)
      continue
    }
    if (way < 6.72 || dist < 8.8) {
      // A waist-high band under the tall crowns. Leave a visible verge so
      // the camera can round a corner without passing through a trunk.
      if (rich && space > 3.62) s.cluster(x, y - 0.21, z, 1.87 + 1.69 * growth, p, rng() * tau, 9)
      continue
    }
    const choices = kinds[zone],
      fn = choices[Math.floor(rng() * choices.length)]
    fn(s, p, x, y, z, h, rng, rich)
    if (rich) s.cluster(x, y - 0.08, z, 2.96, p, rng() * tau, 7)
  }
  // Let walkers read the outside of a tight bend before they get to it.
  // Keep gaps at ordinary paths and clearings, including crossing trails.
  if (floor) {
    const rng = seeded(key + 72757)
    for (let i = 0; i < 525; i++) {
      const x = (a + rng()) * size,
        z = (b + rng()) * size
      const bend = island.sample(island.brush, x, z)
      if (
        bend < 1.92 ||
        bend > 2.97 ||
        island.sample(island.trail, x, z) < 2.36 ||
        island.sample(island.nodes, x, z) < 7.35 ||
        island.sample(island.civic, x, z) < 8.5
      )
        continue
      const first = s.p.length,
        y = island.ground(x, z)
      if (y < sea + 0.26) continue
      verge(s, x, y, z, palette[regionAt(x, z)], rng, true)
      sprig(s, first, x, y, z)
    }
  }
  const mesh = s.finish()
  // The coarse silhouettes are only for the horizon. Test the detailed
  // trees and ground cover against the actual light frustum every frame.
  if (mesh) mesh.castShadow = kind !== 0
  return mesh
}
// Trunks and crowns have the same silhouettes in both meshes. Only pods,
// hanging foliage and small roots change with distance.
export function forest(scene) {
  const root = group(scene),
    load = landscapeCache(root, stand),
    bend = brushwood()
  const { canopy, detail, floor } = visibility
  return (t, level, x, z, players, reduced) => {
    root.visible = level === 'surface'
    if (!root.visible) return bend(t, null, null)
    wind.value = t
    const tiles = load(x, z, (request) => {
      const east = Math.floor(x / meters),
        south = Math.floor(z / meters)
      const count = Math.ceil((canopy + 60) / meters)
      for (let a = east - count; a <= east + count; a++)
        for (let b = south - count; b <= south + count; b++) {
          const d = Math.hypot((a + 0.5) * meters - x, (b + 0.5) * meters - z)
          if (d > canopy + 60) continue
          const tile = tileKey(a, b)
          request(tile, d, canopy, detail + 5, [a, b, 0])
          request(tile + 1, d, detail, 0, [a, b, 1])
          request(tile + 2, d, floor, 0, [a, b, 2])
        }
    })
    bend(t, tiles, players, x, z, reduced)
  }
}
