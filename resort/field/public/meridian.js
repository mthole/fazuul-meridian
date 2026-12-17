import { visibility } from './stream.js'
import * as T from './three.js'
import {
  box,
  rod,
  orb,
  gem,
  jewel,
  cyl,
  ring,
  group,
  mesh,
  PI,
  tau,
  polar,
  seeded,
  ivory,
  bone,
  ink,
  steel,
  flame,
  brass,
  light,
  ion,
  mint,
} from './forms.js'
import { masonry, rib, drape, cable } from './sculpt.js'
import { plant, pennant, textPlate } from './land.js'
import { sea } from './terrain.js'
import { ground } from './island.js'

const jade = 0x227e74,
  brick = 0xc36237,
  terra = 0xa15338,
  sand = 0xe9b984,
  blue = 0x3b7086,
  dark = 0x163f49,
  honey = 0xef9a36
const trellis = 0x816040
function shaft(p, x, z, h, r = 0.49, color = bone) {
  cyl(p, color, x, h * 0.5 - 0.25, z, r, h + 0.5, r * 0.74, 8)
  cyl(p, ink, x, 0.367, z, r * 1.46, 0.77, r * 1.41, 8)
  cyl(p, brass, x, 0.77, z, r * 1.51, 0.144, r * 1.43, 8)
  cyl(p, brass, x, h - 0.43, z, r * 1.09, 0.23, r * 1.14, 8)
  cyl(p, dark, x, h - 0.12, z, r * 0.93, 0.37, r * 1.64, 8)
}
function flowerBed(p, rand, x, z, h, wide = 1.7) {
  const s = group(p, x, ground(x, z), z)
  cyl(s, terra, 0, 0.34, 0, wide * 0.79, 1.06, wide, 8)
  cyl(s, brass, 0, 0.77, 0, wide * 1.03, 0.19, wide, 8)
  cyl(s, ink, 0, 0.846, 0, wide * 0.956, 0.096, wide * 0.95, 8)
  const a = group(s, 0, 0.83, 0)
  if (h > 3) plant(a, rand, 0, 0, h, true)
  for (let i = 0; i < 3; i++) {
    plant(a, rand, Math.cos(i * 2.1) * 0.65, Math.sin(i * 2.1) * 0.65, 1 + rand() * 0.76)
    for (let j = 0; j < 3; j++)
      gem(
        a,
        j === 0 ? honey : flame,
        Math.cos(i * 2.1 + j * 0.25),
        0.39 + rand() * 0.39,
        Math.sin(i * 2.1 + j * 0.25),
        0.15,
        0.25,
        0.16,
      )
  }
}

function lamp(p, x, z, h = 3.65) {
  const r = group(p, x, 0, z)
  cyl(r, ink, 0, h * 0.5, 0, 0.109, h, 0.08, 7)
  cyl(r, steel, 0, 0.376, 0, 0.296, 0.79, 0.201, 8)
  for (const y of [0.31, 0.762, h - 0.36]) cyl(r, brass, 0, y, 0, y < 1 ? 0.272 : 0.215, 0.13)
  cyl(r, brass, 0, h - 0.21, 0, 0.17, 0.181, 0.38, 7)
  cyl(r, light, 0, h + 0.276, 0, 0.31, 0.87, 0.268, 7)
  cyl(r, jade, 0, h + 0.799, 0, 0.45, 0.28, 0.095, 7)
}
function arcade(p, x, z, angle, n, span, h, accent = jade) {
  const q = group(p, x, 0, z)
  q.rotation.y = angle
  const half = n * span * 0.5
  for (let k = 0; k <= n; k++) {
    const a = k * span - half
    shaft(q, a, 0, h + 1.27, 0.65, sand)
    if (k === n) break
    rib(q, ivory, a + span * 0.5, h, 0, span * 0.5, 2.86, 0.52, 1.1)
    rib(q, brass, a + span * 0.5, h, 0.56, span * 0.5, 2.85, 0.11, 0.138, 0, PI, 16)
    jewel(q, k % 2 ? ion : light, a + span * 0.5, h + 1.27, 0, 0.27, 0.653, 0.251)
    cyl(q, brass, a + span * 0.5, h + 2.06, 0, 0.039, 1.29, 0.039, 6)
  }
  for (const [v, w, c] of [
    [2.94, 0.31, accent],
    [3.42, 0.69, bone],
    [3.78, 0.098, brass],
    [3.98, 0.32, accent],
  ])
    box(q, c, 0, h + v, 0, n * span + 1.71, w, 2.3)
  for (let k = 0; k <= n * 4; k++)
    box(q, k % 4 === 0 ? brass : ivory, (k * span) / 4 - half, h + 4.43, 0, 0.307, 0.83, 0.96)
  box(q, bone, 0, h + 4.829, 0, n * span + 1.81, 0.28, 1.422)
}
function observatory(p, site, x, z) {
  const rotunda = group(p, x, 0, z)
  // The four principal axes pass under the openwork roof.
  polar(
    rotunda,
    12,
    (s, i) => {
      if (i % 3 === 0) return
      shaft(s, 0, 8.61, 8.75, 0.48, ivory)
      const g = group(s, 0, 7.21, 8.61)
      box(g, jade, 0, 0, 0, 1.41, 1.69, 1.38)
      box(g, brass, 0, 0.66, 0, 1.556, 0.197, 1.526)
      box(g, ion, 0, -0.48, -0.713, 0.81, 0.089, 0.12)
    },
    0,
  )
  for (const [r, w, y, c] of [
    [8.64, 0.46, 8.72, jade],
    [8.68, 0.18, 8.27, brass],
    [8.51, 0.073, 8.04, ion],
    [5.06, 0.17, 17.32, brass],
    [2.01, 0.21, 19.48, brass],
  ]) {
    ring(rotunda, c, 0, y, 0, r, w, true)
  }
  for (let j = 0; j < 6; j++) {
    const b = group(rotunda)
    b.rotation.y = (j * PI) / 6
    rib(b, j % 2 ? jade : brass, 0, 8.75, 0, 8.65, 11.06, 0.209, 0.275)
  }
  jewel(rotunda, light, 0, 20.6, 0, 0.55, 1.866, 0.55)
  const globes = group(site, x, 11.14, z)
  // The original calls for a pearly 50-foot orb. The survey road passes
  // through the atrium, so the bottom clears even a tall pilot.
  const pearl = new T.MeshStandardMaterial({
    color: 0xfffce6,
    emissive: 0x888158,
    roughness: 0.24,
    metalness: 0.18,
  })
  const sun = orb(globes, pearl, 0, 0, 0, 7.62)
  sun.castShadow = false
  for (const y of [-6.9, -6.71, -4.1, 0, 4.1, 6.71, 6.9])
    ring(globes, y === 0 ? brass : light, 0, y, 0, Math.sqrt(7.62 ** 2 - y * y), 0.026, true)
  for (let n = 0; n < 3; n++) {
    const a = group(globes)
    a.rotation.set(0.06 + n * 0.315, n * 1.1, 0.19 + n * 0.22)
    ring(a, n === 0 ? '#eddfcc' : brass, 0, 0, 0, 7.683, 0.042, true)
    orb(a, [flame, mint, honey][n], 0, 0, 7.75, 0.164 + n * 0.08)
  }
  return globes
}
function kiosk(p, x, z, angle, accent, rand) {
  const b = group(p, x, 0, z)
  b.rotation.y = angle
  box(b, dark, 0, 0.55, 0, 5.2, 1.16, 1.44)
  box(b, sand, 0, 1.23, 0, 5.65, 0.187, 1.83)
  for (const s of [-1, 1]) {
    cyl(b, trellis, s * 2.43, 2.08, 0, 0.085, 4.25, 0.073, 7)
    orb(b, brass, s * 2.43, 4.24, 0, 0.174)
  }
  rod(b, ink, [-2.65, 4.12, 0], [2.65, 4.12, 0], 0.115)
  const arch = group(b, 0, 3.84, 0)
  for (let i = 0; i < 7; i++) {
    const t = group(arch, (i - 3) * 0.766, 0, 0)
    t.rotation.z = (i - 3) * -0.037
    const c = i % 2 ? ivory : accent
    for (let side of [-1, 1]) {
      const awning = group(t, 0, 0, side * 1.03)
      awning.rotation.x = side * 0.326
      box(awning, c, 0, 0, 0, 0.782, 0.158, 2.192)
      box(t, c, 0, -0.55, side * 2.02, 0.78, 0.409, 0.11)
      gem(t, c, 0, -0.759, side * 2.024, 0.388, 0.268, 0.061)
    }
    cyl(
      b,
      [honey, jade, brick, blue, ivory][i % 5],
      (i - 3) * 0.541,
      1.63,
      rand() * 0.68 - 0.4,
      0.224,
      0.56 + rand() * 0.51,
      0.181,
      7,
    )
    orb(b, i % 2 ? flame : mint, (i - 3) * 0.541, 2.12, 0.105, 0.171)
  }
}
function portCity(p, stage, rand) {
  const globe = observatory(p, stage, -26, 0)
  for (const side of [-1, 1]) {
    const tower = group(p, 7.94, 0, side * 8.83)
    for (let j = -2; j <= 2; j++) {
      const h = 14 - Math.abs(j) * 2.61
      const x = 1.28 * j
      cyl(tower, j % 2 ? blue : jade, x, h * 0.5, 0, 0.9, h, 0.668, 6)
      cyl(tower, ion, x, h + 0.03, 0, 0.676, 0.29, 0.67, 6)
      jewel(tower, j % 2 ? 0x318aa4 : 0x70ece4, x, h + 1.97, 0, 0.8, 2.72, 0.86)
      for (let k = 0; k < 4; k++) cyl(tower, brass, x, 1.07 + k * 1.545, 0, 0.996, 0.167, 0.979, 6)
    }
  }
  // Open colonnade on the city axis, with canvas strung across the gold walk.
  arcade(p, -49.96, 10, PI, 7, 7.6, 3.93)
  arcade(p, -3, -10.9, 0, 4, 6.5, 4.23, brick)
  arcade(p, -87, -6, PI / 2, 4, 6.9, 5.21)
  arcade(p, -38, -57.4, PI / 2, 5, 7.54, 4.32)
  for (const [x, z, h] of [
    [6, -7.1, 6.51],
    [-8.1, 7.33, 7.6],
    [-8, -7.3, 5.8],
    [-15.7, -7, 0],
    [-17, 7.5, 5.4],
    [-34, 7.3, 5.9],
    [-42.8, 7.53, 1.2],
    [-59.6, -7.61, 6.52],
    [-70, 7.5, 7.4],
    [-83, 6.5, 6.6],
    [-84, -20, 6.15],
    [-70.3, -19, 5.9],
    [-8.41, 15.83, 1.25],
    [-8, -18, 5.7],
  ])
    flowerBed(p, rand, x, z, h)
  for (let i = 0; i < 5; i++) {
    const a = -42 - i * 6
    drape(p, [brick, ivory, jade, honey, ivory][i], a, 7.53, 0, 5.41, 17.54, 1.95, 0.154)
    cable(p, ink, [a - 2.71, 7.5, -8.8], [a - 2.71, 7.5, 8.8], 0.038, 1.94)
    for (const s of [-1, 1]) {
      shaft(p, a - 2.69, s * 8.72, 7.55, 0.208, steel)
      lamp(p, a, 5.04 * s, 2.81)
    }
  }
  kiosk(p, -17.2, 11.2, PI, brick, rand)
  kiosk(p, -26, 12.9, PI, jade, rand)
  kiosk(p, -39.7, -6.94, 0, brick, rand)
  kiosk(p, -65, 6.3, PI, jade, rand)
  kiosk(p, -64, -6.4, 0, honey, rand)
  for (let j = 0; j < 4; j++) {
    const x = -7 + j * 4.95
    lamp(p, x, -5.65, 2.24 + (j % 2) * 0.53)
  }
  for (const z of [6.6, 17, 34, 45, 53, 67]) {
    for (const x of [-6.51, 6.51]) {
      if (z === 6.6 && x < 0) continue
      lamp(p, x, z, 3.45)
    }
  }
  return globe
}
// Harbor sails are curved cloth panels carried by a spar and a boom.
function lateen(p, c, x, y, z, w, h, side) {
  const v = [],
    faces = [],
    n = 9
  for (let j = 0; j < n; j++) {
    const t = j / (n - 1),
      sx = side * w * (1 - t),
      rise = y + t * h
    for (const u of [0, 0.5, 1])
      v.push(x + u * sx, rise + u * (1 - t) * 0.79, z + w * 0.22 * Math.sin(PI * u) * (1 - t))
    if (j) {
      const i = (j - 1) * 3
      for (let q = i; q < i + 2; q++)
        faces.push(q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 3, q + 1, q, q + 3, q + 4, q + 1)
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  g.setIndex(faces)
  const geo = g.toNonIndexed()
  geo.computeVertexNormals()
  mesh(p, geo, c, 0, 0, 0)
}
function skiff(stage, accent, r) {
  const s = group(stage)
  orb(s, ink, 0, 0.12, 0, 4.26, 1.124, 1.04)
  orb(s, accent, 0, 0.48, 0, 4.38, 0.783, 1.11)
  box(s, brass, 0, 0.93, 0, 7.11, 0.146, 1.97)
  for (const a of [-1, 1]) {
    orb(s, bone, -0.37, 0.32, a * 1.83, 3.3, 0.37, 0.33)
    for (let k = -2; k <= 2; k += 2) rod(s, trellis, [k, 0.62, a * 0.22], [k, 0.58, a * 1.87], 0.09)
    rod(s, brass, [0, 0.46, a * 0.95], [3.97, 0.62, 0], 0.116)
  }
  cyl(s, ink, -0.6, 4.15, 0, 0.081, 8.41, 0.064, 7)
  lateen(s, ivory, -0.49, 1.14, 0, 4.5, 6.69, 1)
  lateen(s, accent, -0.73, 1.89, 0, 3.58, 5.76, -1)
  lateen(s, honey, -0.67, 8.18, 0, 1.52, 0.77, -1)
  s.scale.setScalar(r)
  return masonry(s)
}
function quay(p, stage) {
  // The slip runs into Tideglass Bay. The broken arc can be seen from both shores.
  const h = group(p, 80, sea, 35)
  h.rotation.set(-0.16, -1.935, -0.24)
  for (const [r, w, c] of [
    [21.2, 2.73, dark],
    [20.4, 0.61, brass],
    [22.3, 0.64, bone],
    [19.24, 0.085, ion],
    [18.46, 0.38, jade],
  ]) {
    rib(h, c, 0, 0, 0, r, r, w, c === dark ? 2.66 : 3.34, -0.62, 1.86, 41)
    rib(h, c, 0, 0, 0, r, r, w, c === dark ? 2.66 : 3.34, 2.22, 3.82, 26)
  }
  for (let j = 0; j <= 22; j++) {
    const b = group(h)
    b.rotation.z = j * 0.145
    if (j === 13 || j === 14 || j === 15) continue
    box(b, j % 4 ? brass : ivory, 21.25, 0, 0, 3.18, j % 4 ? 0.27 : 1.47, 3.56)
    if (j % 4 === 0) box(b, ion, 21.25, 0, 0, 2.38, 0.378, 3.61)
  }
  jewel(h, light, -8.443, 18.62, 0, 0.864, 2.07, 0.865)
  // Weathered pilings and the walk across the south canal.
  for (let i = 0; i < 9; i++) {
    const z = 11.5 + i * 7.8
    const x = 13.1 + 0.71 * Math.sin(z * 0.17)
    if (i !== 2) {
      cyl(p, trellis, x, -1.51, z, 0.41, 5.81, 0.38, 8)
      cyl(p, brass, x, 1.16, z, 0.449, 0.22, 0.43, 8)
      if (i % 2 === 0) orb(p, light, x, 1.59, z, 0.283, 0.33, 0.283)
    }
  }
  for (let j = 0; j < 27; j++) {
    const x = 12.26 + j * 0.91
    box(p, j % 2 ? 0x9a6039 : 0xb27c4e, x, -0.16, 46, 0.897, 0.31, 4.42)
    if (j % 5 === 0)
      for (const s of [-1, 1]) {
        cyl(p, ink, x, -2.04, 46 + s * 2.11, 0.29, 6.39, 0.281, 7)
        cyl(p, brass, x, 0.897, 46 + s * 2.11, 0.32, 0.177, 0.34, 7)
      }
  }
  for (const side of [-1, 1]) box(p, trellis, 23.75, -0.482, 46 + side * 1.91, 24.7, 0.4, 0.48)
  const boats = [skiff(stage, flame, 1.12), skiff(stage, jade, 0.77), skiff(stage, brick, 1.38)]
  return (t) =>
    boats.forEach((boat, i) => {
      const a = t * 0.043 + i * 2.13
      boat.position.set(
        61 + Math.cos(a) * 21 + i * 6,
        sea + 0.027 + Math.sin(t * 0.94 + i) * 0.105,
        44 + Math.sin(a) * 13 + i * 4,
      )
      boat.rotation.set(
        0.043 * Math.sin(t * 0.774 + i),
        Math.atan2(-Math.cos(a) * 13, -Math.sin(a) * 21),
        0.016 * Math.cos(t * 0.774 + i),
      )
    })
}
function facades(p, rand) {
  // The clockmakers' terrace and blue post office form the back of the port.
  for (const [x, z, r, h, c] of [
    [-25, 18, 5.72, 9.8, jade],
    [-41, 21, 4.72, 14.6, brick],
    [-64, 19, 4.6, 8.3, honey],
    [-92, -11, 6.7, 15.8, jade],
    [-97, 8, 7.6, 18, brick],
    [-37, -40, 4.7, 9.47, jade],
    [-72, -41, 7.4, 12.6, blue],
    [-9, -39, 6.23, 12, sand],
    [-65, -64, 9.11, 16, brick],
    [-104, -42, 5.53, 10.31, jade],
    [2, -14, 3.18, 13, jade],
    [-16, -15, 3.4, 10, brick],
  ]) {
    const b = group(p, x, 0, z)
    cyl(b, sand, 0, h / 2 - 1, 0, r, h + 2, r, 12)
    for (const y of [1, h * 0.4, h * 0.81, h])
      cyl(b, y === h ? c : brass, 0, y, 0, r + 0.34, y === h ? 0.631 : 0.23, r + 0.3, 12)
    polar(
      b,
      12,
      (s, i) => {
        box(s, dark, 0, h * 0.61, r * 0.976, r * 0.241, h * 0.274, 0.19)
        box(s, i % 4 ? jade : light, 0, h * 0.62, r * 0.986 + 0.101, r * 0.178, h * 0.176, 0.125)
        box(s, bone, 0, h * 0.77, r * 0.986, r * 0.309, 0.24, 0.44)
        if (i % 3 === 0) box(s, ivory, 0, h * 0.5, r * 0.962 + 1.11, r * 0.083, h * 0.93, 0.32)
      },
      PI / 12,
    )
    orb(b, c, 0, h, 0, r * 1.016, r * 0.737, r * 1.016)
    cyl(b, brass, 0, h + 0.31, 0, r * 1.07, 0.15, r * 1.071, 16)
    rod(b, brass, [0, h, 0], [0, h + r * 0.76 + 1.94, 0], 0.165, 0.055)
    orb(b, light, 0, h + r * 0.76 + 1.94, 0, 0.293)
  }
  // Green and vermilion entry pylons define the public gate looking north.
  for (const s of [-1, 1]) {
    const tower = group(p, -26 + s * 8.6, 0, -136.4)
    shaft(tower, 0, 0, 11.26, 1.91, ivory)
    cyl(tower, dark, 0, 11.13, 0, 2.21, 2.7, 2, 8)
    orb(tower, jade, 0, 13.12, 0, 2.12, 1.88, 2.12)
    pennant(tower, 0, 10.3, 1.95, 6.33, s < 0 ? flame : jade)
  }
  rib(p, bone, -26, 5.2, -136.4, 8.49, 5.3, 1.72, 3.3)
  rib(p, brass, -26, 5.2, -136.4, 8.01, 4.8, 0.244, 3.62)
  for (const [x, z, a] of [
    [-123, -26, PI / 2],
    [-52, 87, 0],
    [-26, -141, 0],
  ]) {
    const gate = group(p, x, ground(x, z), z)
    gate.rotation.y = a
    for (const s of [-1, 1]) {
      shaft(gate, 6.91 * s, 0, 7.85, 1.04, bone)
      // Gilded scrolls climb both faces of each gate pier.
      for (const sign of [-1, 1]) {
        const face = group(gate, 6.91 * s, 0, 1.033 * sign)
        face.rotation.y = sign === 1 ? 0 : PI
        box(face, 0x275a5e, 0, 3.869, 0, 1.146, 6.017, 0.209)
        for (const hand of [-1, 1]) box(face, brass, hand * 0.571, 3.869, 0.107, 0.09, 6.08, 0.078)
        for (let j = 0; j < 5; j++) {
          const mid = 1.57 + j * 1.14
          const hand = j % 2 === 1 ? 1 : -1
          let x = 0,
            y = 0
          for (let k = 0; k <= 14; k++) {
            const a = k * 0.51,
              r = 0.45 - k * 0.029
            const u = hand * Math.cos(a) * r,
              v = mid + Math.sin(a) * r
            if (k) rod(face, brass, [x, y, 0.134], [u, v, 0.134], 0.039)
            x = u
            y = v
          }
          jewel(face, light, 0, mid, 0.138, 0.087, 0.149, 0.061)
        }
      }
      jewel(gate, ion, 6.91 * s, 9.02, 0, 0.496, 1.6, 0.496)
    }
    if (a) rib(gate, jade, 0, 5.2, 0, 6.9, 3.2, 0.933, 1.61)
  }
  for (let i = 0; i < 4; i++) {
    const b = group(p, -111 + 36 * i, 0, 53 + i * 4)
    b.rotation.y = PI / 6 - i * 0.25
    const h = 4.5 + i * 1.33
    shaft(b, 0, 0, h, 0.86, jade)
    orb(b, brick, 0, h + 0.172, 0, 1.44, 1.47, 1.44)
    pennant(b, 0, h, 0.94, 3.38, i % 2 ? jade : flame)
  }
}
function rotundas(p) {
  // Supports and clerestories of the music hall, the dome, and the ball court.
  for (const [x, z, c] of [
    [0, 26, brick],
    [-52, -26, jade],
    [-78, -130, blue],
    [-78, -104, jade],
  ]) {
    const t = group(p, x, 0, z)
    polar(
      t,
      8,
      (u, i) => {
        shaft(u, 0, 10.6, 9.38, 0.447, i % 2 ? brass : sand)
        box(u, c, 0, 7.85, 10.61, 1.26, 1.44, 1.12)
        box(u, brass, 0, 8.44, 10.61, 1.32, 0.186, 1.169)
      },
      PI / 8,
    )
    cyl(t, c, 0, 9.34, 0, 11.95, 0.64, 11.94, 16)
    cyl(t, brass, 0, 8.99, 0, 12.08, 0.153, 12.09, 16)
    if (z === -104) continue
    cyl(t, bone, 0, 10.13, 0, 11.47, 1.124, 10.66, 16)
    cyl(t, c, 0, 11.73, 0, 10.98, 2.47, 1.49, 16)
    cyl(t, brass, 0, 12.97, 0, 1.85, 0.233, 1.69, 16)
    jewel(t, light, 0, 13.69, 0, 0.68, 1.23, 0.68)
  }
}
function tramline(p, stage) {
  const platforms = [
    [-94, -12],
    [-57, 20],
    [-10, 38],
    [22, 39],
    [74, 5],
    [135, -12],
  ]
  for (let i = 0; i < platforms.length; i++) {
    const [x, z] = platforms[i]
    shaft(p, x, z, 16.76, 0.386, dark)
    cyl(p, dark, x, -3.7, z, 0.78, 8, 0.491, 8)
    cyl(p, brass, x, 16.94, z, 0.892, 0.43, 0.633, 8)
    if (!i) continue
    const [a, b] = platforms[i - 1]
    cable(p, ink, [a, 17, b], [x, 17, z], 0.054, 0.79, 14)
  }
  const cabins = [0, 1, 2].map((i) => {
    const b = group(stage)
    box(b, ink, 0, -1.99, 0, 3.82, 1.464, 1.84)
    box(b, ivory, 0, -1.28, 0, 4.12, 0.283, 2.18)
    box(b, i === 1 ? jade : flame, 0, -2.79, 0, 4.06, 0.56, 2.035)
    for (const s of [-1, 1])
      for (let j = -1; j <= 1; j++) box(b, ion, j * 1.16, -1.92, s * 0.935, 0.94, 0.772, 0.066)
    rod(b, steel, [0, 0, 0], [0, -1.39, 0], 0.099)
    return masonry(b)
  })
  return (t) =>
    cabins.forEach((b, i) => {
      const f = (0.5 - 0.49999 * Math.cos(t * 0.068 + (i * tau) / 3)) * (platforms.length - 1)
      const j = Math.floor(f),
        u = f - j,
        [x, z] = platforms[j],
        [a, c] = platforms[j + 1]
      b.position.set(x + (a - x) * u, 17 - Math.sin(u * PI) * 0.79, z + (c - z) * u)
      b.rotation.y = Math.atan2(z - c, a - x)
      b.rotation.x = Math.sin(t * 1.73 + i) * 0.046
    })
}
export function meridian(scene) {
  const area = group(scene),
    structures = group(area),
    rand = seeded(1541)
  const planets = portCity(structures, area, rand)
  const sails = quay(structures, area)
  facades(structures, rand)
  rotundas(structures)
  const cars = tramline(structures, area)
  masonry(structures, 35)
  return (t, level, x, z) => {
    area.visible = level === 'surface' && Math.abs(x) < 365 && Math.abs(z + 30) < 339
    if (!area.visible) return
    planets.rotation.set(-0.35 + Math.sin(t * 0.13) * 0.19, t * 0.163, 0.07)
    sails(t)
    cars(t)
    for (const mesh of structures.children) {
      if (!mesh.geometry?.boundingSphere) continue
      const { center: c, radius } = mesh.geometry.boundingSphere
      const distance = Math.hypot(x - c.x, z - c.z) - radius
      mesh.visible = distance < visibility.landmark
      mesh.castShadow = mesh.receiveShadow && distance < 24
    }
  }
}
