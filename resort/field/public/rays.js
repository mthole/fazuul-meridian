import { receiveSun } from './shadows.js'
import * as T from './three.js'
import { add, group, orb, rod, jewel, ring, PI } from './forms.js'
import { ground } from './island.js'
import { masonry } from './sculpt.js'
import { regionAt, ramp } from './terrain.js'
import { habitat, hatch, fly } from './creatures.js'
import { pool } from './atelier.js'
import { portable } from './stream.js'

const deep = 0x152449,
  coral = 0xe8482e,
  gold = 0xffaf31,
  teal = 0x1f9f99,
  sky = '#a0fff1',
  pearl = 0xffedbd
const fins = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, emissive: 0x131422 })
const span = 18,
  ribs = 13,
  tip = 16

// Both pectoral fins grow out of the same keel. Bend each successive
// section about the last, so wingbeats don't change the length of a ray.
// The two trailing filaments lag behind the bank and finish in a light.
function wings(parent) {
  const geo = new T.BufferGeometry(),
    triangles = [],
    vertices = [],
    colors = []
  let n = 0
  const ids = []
  function strip(rows, cols, side) {
    const base = n
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        vertices.push(0, 0, 0)
        colors.push(1, 1, 1)
        if (i && j) {
          const a = n - cols - 2,
            b = a + 1,
            c = n - 1
          if (side > 0) triangles.push(a, b, c, c, b, n)
          else triangles.push(a, c, b, c, n, b)
        }
        n++
      }
    return base
  }
  for (const side of [-1, 1])
    ids.push({
      side,
      wing: strip(span, ribs, side),
      streamer: strip(tip, 2, side),
      lure: orb(parent, sky, 0, 0, 0, 0.046, 0.047, 0.093),
    })
  const positions = new T.Float32BufferAttribute(vertices, 3)
  const tint = new T.Float32BufferAttribute(colors, 3)
  positions.setUsage(T.DynamicDrawUsage)
  geo.setAttribute('position', positions)
  geo.setAttribute('color', tint)
  geo.setIndex(triangles)
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 0, 0.43), 2.27)
  const membrane = add(parent, new T.Mesh(geo, fins))
  membrane.castShadow = true
  receiveSun(membrane)
  let shade
  function enamel(blue) {
    if (shade === blue) return
    shade = blue
    const paint = new T.Color()
    function set(i, c) {
      paint.set(c)
      tint.setXYZ(i, paint.r, paint.g, paint.b)
    }
    for (const { wing, streamer } of ids) {
      for (let i = 0; i <= span; i++)
        for (let j = 0; j <= ribs; j++) {
          const u = i / span,
            v = j / ribs
          const ripple = v + 0.094 * Math.sin(u * 11)
          const eye = Math.hypot((u - 0.606) * 1.52, v - 0.415)
          const dye = blue ? teal : coral,
            hot = blue ? 0x52ffff : gold
          let c = ripple < 0.25 ? dye : ripple < 0.717 ? hot : deep
          if (eye < 0.219) c = eye < 0.067 ? pearl : eye < 0.132 ? deep : eye < 0.193 ? teal : pearl
          if (j === 0 || i === span || j === ribs) c = deep
          else if (j === ribs - 1 || j === 1 || i === span - 1) c = pearl
          else if (j === ribs - 2 && i % 3 === 2) c = hot
          set(wing + i * (ribs + 1) + j, c)
        }
      for (let i = 0; i <= tip; i++)
        for (let j = 0; j < 3; j++) set(streamer + i * 3 + j, j === 1 ? pearl : i > tip - 3 ? teal : deep)
    }
    tint.needsUpdate = true
  }
  return (a, blue) => {
    enamel(blue)
    for (const { wing, side, streamer, lure } of ids) {
      let dx = 0.058,
        dy = 0.007
      for (let i = 0; i <= span; i++) {
        const u = i / span
        const angle =
          0.19 + Math.sin(a.beat - u * 1.927) * (0.45 + 0.25 * a.startled + 0.27 * u) + a.bank * side * 0.42
        if (i) {
          dx += (1.36 / span) * Math.cos(angle)
          dy += (1.36 / span) * Math.sin(angle)
        }
        const lead = -0.529 + 0.84 * u ** 1.83
        const chord =
          (0.15 + 0.945 * (1 - u ** 1.67)) * (0.95 + 0.22 * Math.sin(u * 4)) +
          0.156 * Math.cos(u * 11.87) ** 2 * (1 - u)
        for (let j = 0; j <= ribs; j++) {
          const v = j / ribs
          const flex =
            (0.129 * Math.sin(v * PI) - 0.122 * v * v) * chord + 0.11 * u * v * Math.cos(a.beat - u * 2.59)
          positions.setXYZ(wing + i * (ribs + 1) + j, side * dx, dy + flex, lead + chord * v)
        }
      }
      for (let i = 0; i <= tip; i++) {
        const u = i / tip
        const x = side * (0.064 + 0.237 * u + 0.12 * u * Math.sin(a.beat - u * 5.6)) + u * u * a.bank * 0.69
        const y = -0.036 - u * 0.247 + u * 0.177 * Math.sin(a.beat - u * 4.17)
        const z = 0.284 + 1.53 * u
        const w = 0.113 * (1 - u) + 0.021
        for (let j = -1; j <= 1; j++)
          positions.setXYZ(streamer + i * 3 + j + 1, x + j * w, y + (j ? 0 : 0.044), z)
        if (i === tip) lure.position.set(x, y, z)
      }
    }
    positions.needsUpdate = true
    geo.computeVertexNormals()
  }
}

function build(scene) {
  const root = group(scene),
    shell = group(root)
  root.name = 'Lantern ray'
  orb(shell, deep, 0, 0.036, 0, 0.246, 0.199, 0.69)
  orb(shell, pearl, 0, -0.048, -0.067, 0.239, 0.158, 0.572)
  orb(shell, teal, 0, 0.093, -0.084, 0.229, 0.164, 0.506)
  for (const s of [-1, 1]) {
    orb(shell, gold, s * 0.174, 0.038, -0.387, 0.119, 0.116, 0.156)
    orb(shell, deep, s * 0.186, 0.047, -0.436, 0.109, 0.107, 0.139)
    orb(shell, '#fff9e2', s * 0.216, 0.103, -0.543, 0.028)
    rod(shell, coral, [0.103 * s, 0.006, -0.534], [0.221 * s, 0.153, -0.813], 0.067, 0.021)
    orb(shell, sky, s * 0.222, 0.15, -0.82, 0.038)
    for (let i = 0; i < 3; i++)
      jewel(shell, pearl, s * 0.199, 0.13, -0.18 + 0.131 * i, 0.062, 0.082, 0.023).rotation.y = s * 0.46
  }
  jewel(shell, coral, 0, 0.234, 0.149, 0.065, 0.159, 0.261).rotation.x = -0.38
  ring(shell, sky, 0, 0.017, -0.019, 0.242, 0.012)
  masonry(shell)
  const shadow = pool(scene, 0, 0, 0, '#321d27', 3.52, 1.75, 0.192, true)
  // pool() shares its material. Each ray needs its own falloff.
  shadow.material = shadow.material.clone()
  return { root, shadow, wing: wings(root) }
}

// Cache only a few rigs. Crossing into the next clearing doesn't remove
// an animal in sight behind us. No pick ray, packet or collision shape.
export function wildlife(scene) {
  const pool = [],
    home = new Map()
  const max = portable ? 3 : 5
  const near = []
  return (dt, clock, r, gx, gz, blocks, players, rain, still, inside) => {
    near.length = 0
    if (r.center.level === 'surface' && !inside) {
      for (const { room } of blocks.values()) {
        if (!habitat(room)) continue
        const dist = Math.hypot(gx - room.center.x, gz - room.center.z)
        if (dist > 32) continue
        let a = home.get(room.id)
        if (!a) {
          a = hatch(room)
          home.set(room.id, a)
        }
        a.dist = dist
        near.push(a)
      }
    }
    near.sort((a, b) => a.dist - b.dist)
    if (near.length > max) near.length = max
    for (const [k, a] of home) if (!near.includes(a)) home.delete(k)
    for (let i = 0; i < near.length; i++) {
      const a = near[i]
      const { root, shadow, wing } = (pool[i] ??= build(scene))
      const blue = ['coast', 'dawn', 'rust', 'salt', 'wall'].includes(regionAt(a.homeX, a.homeZ))
      fly(a, clock, dt, players, rain, ground, still)
      const size = (0.808 + 0.091 * (a.id % 3)) * (1 - ramp(20, 31, a.dist))
      root.visible = size > 0.01
      root.position.set(a.x, a.y, a.z)
      root.rotation.set(a.pitch, a.yaw, a.bank, 'YXZ')
      root.scale.setScalar(size)
      shadow.visible = root.visible
      if (shadow.visible) {
        shadow.material.opacity = 0.192 * (1 - ramp(14, 29, a.dist))
        const y = ground(a.x, a.z),
          scale = (1 - ramp(3, 6, a.y - y)) * size
        shadow.position.set(a.x, y + 0.035, a.z)
        const slopeX = Math.atan2(ground(a.x + 0.34, a.z) - y, 0.34)
        const slopeZ = Math.atan2(ground(a.x, a.z + 0.34) - y, 0.34)
        shadow.rotation.set(-PI / 2 - slopeZ, 0, slopeX, 'ZXY')
        shadow.scale.set(3.81 * scale, 1.91 * scale, 1)
      }
      wing(a, blue)
      a.blue = blue
    }
    for (let i = near.length; i < pool.length; i++) pool[i].root.visible = pool[i].shadow.visible = false
    return near
  }
}
