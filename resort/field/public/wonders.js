import { visibility } from './stream.js'
import * as T from './three.js'
import {
  box,
  cyl,
  rod,
  ring,
  orb,
  jewel,
  gem,
  polar,
  group,
  tau,
  PI,
  brass,
  ink,
  steel,
  ivory,
  bone,
  ion,
  light,
  flame,
  mint,
  seeded,
  add,
  batch,
} from './forms.js'
import { masonry, rib, cable } from './sculpt.js'
import { ground, altitude } from './island.js'
import { block } from './layout.js'

const green = 0x397949,
  deep = 0x1d4a3d,
  leaf = 0x87bc4e,
  rust = 0x944630,
  jade = 0x31796a,
  rock = 0x56635c
const ochre = 0xe5a33d
export function vine(p, x, y, z, length, rng) {
  const n = Math.ceil(length / 0.97)
  let from = [x, y, z]
  for (let i = 1; i <= n; i++) {
    const a = i * 1.11,
      w = 0.42 - i * 0.093
    const to = [x + Math.sin(a) * 0.274, y - (length * i) / n, z + Math.sin(a * 0.63) * 0.23]
    rod(p, deep, from, to, 0.061, 0.045, 4)
    const side = i % 2 ? 1 : -1
    gem(p, i % 3 ? green : leaf, to[0] + 0.219 * side, to[1] + 0.016, to[2], 0.167, 0.454, 0.085).rotation.z =
      -side * (0.41 + rng() * 0.52)
    from = to
  }
  if (rng() > 0.55) jewel(p, 0xf8bd4e, from[0], from[1] - 0.24, from[2], 0.153, 0.251, 0.147)
}
// This is one city envelope. It belongs to the geography and is never
// regenerated when the active room crosses one of the jungle footpaths.
export function ramparts(p, rng) {
  function course(x, z, angle, start, end, h) {
    const wall = group(p, x, 0, z)
    wall.rotation.y = angle
    const wide = end - start,
      mid = start + wide * 0.5
    box(wall, 0x996445, mid, h * 0.5 - 4, 0, wide, h + 8, 1.52)
    for (const [y, d, c] of [
      [0.65, 1.36, steel],
      [h * 0.7, 0.183, brass],
      [h - 0.61, 0.763, jade],
      [h - 0.16, 0.106, brass],
      [h + 0.184, 0.491, bone],
    ])
      box(wall, c, mid, y, 0, wide + 0.14, d, 2.21)
    const n = Math.round(wide / 5.1),
      step = wide / n
    for (let j = 0; j < n; j++) {
      const u = start + (j + 0.5) * step
      box(wall, j % 4 === 1 ? 0xd5b288 : 0xc69f74, u, h * 0.5 - 1, 0.71, step - 0.1, h + 1.637, 0.48)
      box(wall, ivory, u - step * 0.5, h * 0.44 - 1, 0.82, 0.432, h + 1.99, 0.87)
      if (j % 3 === 0) {
        const tower = group(wall, u, h - 0.28, 0)
        cyl(tower, bone, 0, 0.849, 0, 1.52, 2.13, 1.35, 8)
        cyl(tower, jade, 0, 1.846, 0, 1.69, 0.536, 1.5, 8)
        jewel(tower, brass, 0, 2.56, 0, 0.81, 1.16, 0.81)
        box(tower, ink, 0, 1.2, 1.424, 0.37, 0.802, 0.133)
      }
      if (rng() < 0.76) {
        gem(wall, deep, u, h + 0.42, 0.4, 2.9, 0.685, 1.08)
        gem(wall, green, u + 0.79, h + 0.72, 0.94, 1.66, 0.733, 1.184)
        for (let i = 0; i < 3; i++)
          vine(wall, u - 1.75 + rng() * 3.51, h + 0.41, 1.52, rng() * 3.94 + 1.039, rng)
      }
    }
  }
  course(0, 93.35, 0, -120, -58.5, 8.46)
  course(0, 93.35, 0, -45.5, 120, 8.46)
  course(0, -145, PI, -120, 19.4, 7.62)
  course(0, -145, PI, 32.6, 120, 7.62)
  course(-119, 0, -PI / 2, -145, -32.5, 7.58)
  course(-119, 0, -PI / 2, -19.5, 93.65, 7.58)
  course(119, 0, PI / 2, -93.65, -32, 6.9)
  course(119, 0, PI / 2, -20, -10.6, 6.9)
  course(119, 0, PI / 2, 18.37, 145, 6.9)
  for (const [x, z] of [
    [-118, -144],
    [118, -144],
    [-118, 92],
    [118, 92],
  ]) {
    const b = group(p, x, 0, z)
    cyl(b, 0xc39463, 0, 2.54, 0, 3.41, 19.04, 3.1, 8)
    for (let i = 0; i < 4; i++)
      cyl(b, [brass, jade, ivory, brass][i], 0, 9.11 + i * 0.881, 0, 3.61, 0.52, 3.71, 8)
    cyl(b, ink, 0, 13.36, 0, 2.72, 2.94, 1.884, 8)
    orb(b, jade, 0, 15, 0, 2.18, 1.47, 2.17)
    rod(b, brass, [0, 16, 0], [0, 20, 0], 0.127, 0.054)
    jewel(b, ion, 0, 20, 0, 0.386, 0.723, 0.386)
  }
  const marks = group(p, -104, 4.03, 94.68)
  box(marks, brass, 0, 0, 0, 9.02, 2.98, 0.24)
  box(marks, ink, 0, 0, 0.11, 8.72, 2.69, 0.221)
  for (const x of [-2.91, 0, 2.91]) ring(marks, x ? brass : ion, x, 0, 0.24, 1.01, 0.061)
  for (const s of [-1, 1]) {
    box(marks, ivory, -2.91, s * 0.96, 0.31, 1.48, 0.242, 0.113)
    box(marks, light, -2.917 + s * 0.226, 0.09, 0.33, 0.734, 0.102, 0.093).rotation.z = s * 0.91
  }
  for (let i = 0; i < 4; i++) {
    const a = group(marks)
    a.rotation.z = i * PI * 0.5
    box(a, ivory, 0, 0.636, 0.292, 0.111, 0.463, 0.068)
    jewel(a, light, 0, 0.39, 0.307, 0.166, 0.277, 0.091)
  }
  for (let i = 0; i < 18; i++) {
    const t = i * 2.4,
      r = rng() * 0.86
    orb(marks, light, 2.91 + Math.cos(t) * r, Math.sin(t) * r, 0.321, 0.045)
  }
}
function hulk(p, sign) {
  const q = group(p, sign > 0 ? 20.46 : -13.45, sign > 0 ? -8.1 : -3.48, sign > 0 ? -16.53 : -13.58)
  q.rotation.set(-0.814, sign * 0.384, -sign * 0.321)
  q.scale.setScalar(sign > 0 ? 0.51 : 0.729)
  cyl(q, 0xb2976e, 0, 4.84, 0, 4.22, 15.76, 3.39, 14)
  for (let i = 0; i < 5; i++) {
    cyl(q, i === 1 ? rust : ink, 0, 1.1 + i * 2.91, 0, 4.335 - i * 0.17, 0.435, 4.309 - i * 0.17, 14)
    cyl(q, brass, 0, 1.41 + i * 2.91, 0, 4.33 - i * 0.17, 0.176, 4.315 - i * 0.17, 14)
  }
  for (const side of [-1, 1]) {
    const wing = group(q, side * 3.7, 3.3, 0)
    wing.rotation.z = -side * 0.44
    box(wing, ivory, 4.3 * side, 0, 0, 9.24, 2.92, 0.633)
    box(wing, flame, 7.4 * side, 0.026, 0, 0.61, 2.94, 0.653)
    cyl(wing, steel, side * 3.2, -0.93, 0, 1.32, 5.1, 1.2, 12)
    ring(wing, brass, side * 3.2, 1.52, 0, 1.22, 0.22, true)
    orb(wing, ink, side * 3.2, 1.67, 0, 1.05, 0.165, 1.046)
  }
  orb(q, steel, 0, 12.51, 0, 3.46, 3.57, 3.454)
  for (let i = 0; i < 8; i++) {
    const a = i * PI * 0.25
    const frame = group(q, Math.cos(a) * 3.46, 10.7, Math.sin(a) * 3.46)
    frame.rotation.y = PI / 2 - a
    ring(frame, bone, 0, 0, 0, 0.61, 0.119)
    orb(frame, ink, 0, 0, 0.093, 0.535, 0.536, 0.129)
  }
  const breakage = group(p, sign > 0 ? -5.1 : -sign * 12.88, -0.76, sign > 0 ? 16.214 : 12.878)
  breakage.rotation.y = sign * 1.037
  breakage.scale.setScalar(0.776)
  for (let i = 0; i < 5; i++) {
    const g = group(breakage, 0, 1.253 + i * 0.18, -4 + i * 1.571)
    g.rotation.z = -0.48 + i * 0.084
    rib(g, i === 4 ? flame : bone, 0, 0, 0, 4.13, 4.85, 0.451, 0.72, -0.455, PI * (i === 2 ? 1.22 : 0.91))
  }
  for (let i = 0; i < 5; i++) rod(breakage, rust, [-4, 0, i - 4], [4, 1, i - 3], 0.22)
}
function tree(p, rng) {
  // A single high crown tied into buttresses on both sides of the rescue site.
  const bark = 0x563b2b,
    sap = 0x936039
  const t = group(p, 5.52, 0.87, -40.62)
  const top = [-3, 27, -2]
  rod(t, bark, [0, -17, 0], [-3, 17, -2], 5.89, 3.1, 10)
  rod(t, bark, [-3, 15, -2], top, 3.3, 2.3, 9)
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9,
      u = Math.sin(a),
      v = Math.cos(a)
    const x = -3 + u * (10 + rng() * 9),
      z = -2 + v * (11 + rng() * 9),
      y = 25 + rng() * 10
    const c = [x * 0.54, y - 6.1, z * 0.63]
    rod(t, i % 3 ? bark : sap, [-3, 12, -2], c, 2.17, 1.38)
    rod(t, bark, c, [x, y, z], 1.6, 0.65)
    for (let k = 0; k < 4; k++) {
      const w = 6.22 + rng() * 7.1
      gem(
        t,
        [0x164039, 0x185340, 0x27673e, 0x558741][k],
        x + rng() * 6,
        y + 2 * k,
        z + rng() * 5,
        w,
        4.26,
        w * 0.89,
      )
    }
    for (let k = 0; k < 4; k++) {
      const u = x + rng() * 7 - 3,
        o = z + rng() * 6 - 3,
        h = y - 9 - rng() * 9
      rod(t, deep, [u, y, o], [u + 0.7, h, o - 0.4], 0.13, 0.062)
      for (let j = 0; j < 6; j++)
        gem(t, j % 2 ? green : leaf, u + 0.73 + (j % 2) * 0.32, h + j * 0.73, o - 0.56, 0.469, 0.803, 0.369)
      jewel(t, k % 2 ? ion : light, u + 0.71, h - 0.3, o - 0.433, 0.249, 0.659, 0.25)
    }
  }
  for (const s of [-1, 1]) {
    const root = group(p, 0, -1, s * 7.78)
    root.scale.set(0.743, 1, 0.692)
    rib(root, bark, 0, -0.3, 0, 12.2, 15.2, 2.64, 3.16, -0.24, 3.48)
    rib(root, sap, 0, -0.3, -s * 1.45, 12.76, 15.8, 0.84, 1.062, -0.24, 3.48)
    for (let k = -4; k <= 4; k++) {
      const x = k * 1.99
      vine(root, x, Math.sqrt(1 - (x / 12) ** 2) * 15, -s * 1.67, 2 + rng() * 6, rng)
    }
  }
}
function watermill(p, rng) {
  const c = group(p, -14, 1.84, -33.19)
  for (const s of [-1, 1]) {
    const pier = group(c, s * 5.2, 0, -3.8)
    cyl(pier, steel, 0, 4.76, 0, 1.9, 17.6, 1.413, 8)
    for (let n = 0; n < 5; n++)
      cyl(pier, n % 2 === 0 ? brass : jade, 0, 8.99 + n * 1.123, 0, 1.91, 0.47, 2, 8)
    orb(pier, brass, 0, 13.91, 0, 1.94, 1.8, 1.94)
  }
  box(c, brass, 0, 11.62, -3.75, 13.1, 1.24, 3.36)
  for (let i = -6; i <= 6; i++) {
    const h = 1 + rng()
    cyl(c, i % 3 === 0 ? 0x66b899 : 0x4aa3b1, i * 0.534, 4.74, -3, 0.42, 13.26, 0.39, 6)
    gem(c, 0x93f1e6, i * 0.64, -1, -2.87, h, h * 0.76, h)
  }
  const wheel = group(c, 0, 4.58, 1)
  for (const r of [4.98, 4.54, 1.32]) ring(wheel, r === 4.54 ? ion : brass, 0, 0, 0, r, 0.166)
  polar(wheel, 16, (q, i) => {
    box(q, ink, 0, 2.88, 0, 0.221, 4.07, 0.16)
    box(q, i % 2 ? jade : steel, 0, 4.89, 0, 1.38, 0.528, 1.4)
    box(q, ochre, 0, 4.9, 0.71, 1, 0.245, 0.191)
  })
  orb(wheel, brass, 0, 0, 0, 1.14, 1.11, 0.776)
  ring(wheel, ion, 0, 0, 0.71, 0.714, 0.062)
}
function cloudDeck(p) {
  const lookout = group(p, 11.63, 0, -39)
  for (let i = 0; i < 3; i++) {
    const angle = (i * tau) / 3
    const x = Math.sin(angle),
      z = Math.cos(angle)
    rod(lookout, steel, [x * 3.14, -4, z * 3.14], [x, 13, z], 0.724, 0.42)
  }
  for (const y of [3, 7, 11]) {
    cyl(lookout, brass, 0, y, 0, 2.94, 0.256, 2.81, 12)
    cyl(lookout, jade, 0, y + 0.39, 0, 2.34, 0.619, 2.65, 12)
  }
  cyl(lookout, ink, 0, 13.1, 0, 3.51, 1.56, 5.47, 16)
  cyl(lookout, ion, 0, 13.82, 0, 5.48, 0.19, 5.46, 16)
  polar(lookout, 12, (q, i) => {
    box(q, i % 2 ? ivory : flame, 0, 14.36, -5.06, 2.52, 0.97, 0.179)
  })
  const antenna = group(lookout, 0, 17, 0)
  antenna.rotation.set(-0.923, 0.05, -0.613)
  for (const r of [4.21, 2.52]) ring(antenna, bone, 0, 0, 0, r, 0.22)
  polar(antenna, 12, (q) => rod(q, brass, [0, 0, -1.8], [0, 4.26, 0], 0.14))
  rod(antenna, ink, [0, 0, -1.74], [0, 0, 3.82], 0.172)
  orb(antenna, light, 0, 0, 3.81, 0.48)
}
function monsoon(p, rng) {
  for (let i = 0; i < 11; i++) {
    const r = 24 + (i % 4) * 4
    const h = 38 + rng() * 19
    const u = Math.sin((tau * i) / 11),
      v = Math.cos((tau * i) / 11)
    const q = group(p, u * r, 1, v * r)
    q.rotation.z = rng() * 0.52 - 0.26
    const rock = group(q, 0, h, 0)
    rock.rotation.x = 0.45 + i * 0.55
    gem(rock, i % 2 ? 0x56436c : 0x423554, 0, 0, 0, 1.26 + rng() * 3, 3.6, 2.16)
    ring(rock, i % 3 ? ion : '#f0cbff', 0, 0, 0, 3.93, 0.068, true)
    jewel(q, ion, 0, h - 4.45, 0, 0.346, 0.794, 0.367)
  }
}
export function wonders(scene) {
  const landmarks = group(scene),
    stones = group(landmarks),
    rng = seeded(9341)
  ramparts(stones, rng)
  const at = (x, z) => group(stones, x * block, ground(x * block, z * block), z * block)
  hulk(at(18, 0), 1)
  hulk(at(-8, -11), -1)
  tree(at(14, -12), seeded(6348))
  watermill(at(-8, 16), seeded(374))
  cloudDeck(at(6, 6))
  monsoon(at(-17, 9), seeded(171))
  monsoon(at(-7, -17), seeded(167))
  monsoon(at(16, -3), seeded(325))
  masonry(stones, 38)
  return (level, x, z) => {
    landmarks.visible = level === 'surface'
    if (!landmarks.visible) return
    for (const mesh of stones.children) {
      const { center: c, radius } = mesh.geometry.boundingSphere
      const d = Math.hypot(x - c.x, z - c.z) - radius
      mesh.visible = d < visibility.landmark
      mesh.castShadow = mesh.receiveShadow && d < 27
    }
  }
}
