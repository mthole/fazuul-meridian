import { group, box, rod, orb, ring, cyl, PI, batch, brass, steel, ink, ion } from './forms.js'
import { cardinal } from './layout.js'
import { lettering } from './atelier.js'

// Both ends of a gate use the same opening. Only the server decides
// passability. Snapshots set the resting pose and live cues move the leaves.
const faces = { 299: ['E'], 304: ['W'], 305: ['E'], 307: ['W', 'S'], 308: ['N'] }
export function opening(id, dir) {
  return faces[id]?.includes(dir)
}
export function shutters(parent, r) {
  const sides = faces[r.id]
  if (!sides) return
  const wall = r.id === 299 || r.id === 304
  const groupOfDoors = group(parent)
  groupOfDoors.name = 'shutters'
  const slide = []
  for (const d of sides) {
    const side = group(groupOfDoors)
    side.rotation.y = -cardinal[d].angle
    const frame = group(side, 0, 0, wall ? -10.04 : -10.36)
    const w = wall ? 3.81 : 4.02,
      h = wall ? 6.24 : 5.35
    for (const sign of [-1, 1]) {
      const q = group(frame)
      const edge = -sign * (w / 2 - 0.067)
      box(q, ink, 0, h / 2, 0, w + 0.01, h, 0.334)
      box(q, wall ? steel : 0x683442, 0, h / 2, 0.19, w - 0.15, h - 0.2, 0.137)
      for (let i = 0; i < 8; i++) {
        const y = ((i + 0.5) * h) / 8
        box(q, wall ? 0x637584 : 0xa55e4e, 0, y, 0.278, w - 0.23, h / 8 - 0.058, 0.069)
        if (!wall) box(q, brass, sign * 0.54, y, 0.341, 0.69, 0.11, 0.046).rotation.z = (-sign * PI) / 6
      }
      box(q, brass, edge, h / 2, 0.344, 0.13, h - 0.14, 0.132)
      box(q, wall ? '#93dfff' : '#ff986a', edge, h / 2, 0.433, 0.043, h - 0.14, 0.026)
      if (!wall) {
        lettering(q, 'Sealed', 0, 3.26, 0.436, 2.69, 4.92, '#471d29', '#ffbf9f')
        for (const j of [-1, 1]) cyl(q, ink, j * 1.22, 3.26, 0.483, 0.072, 1.09)
      }
      batch(q, false)
      slide.push((amount) => {
        q.visible = amount > 0.003
        q.position.x = sign * w * (1 - amount * 0.5)
        q.scale.x = Math.max(0.002, amount)
      })
    }
    if (wall) {
      // Fixed jambs frame the gap in the west passage as well.
      for (const s of [-1, 1]) {
        box(frame, steel, s * 7.617, 3.12, -0.531, 7.67, 6.64, 0.36)
        for (let j = 0; j < 3; j++) box(frame, brass, s * (4.36 + j * 2.14), 3.12, -0.212, 0.128, 6.68, 0.45)
      }
      box(frame, ink, 0, 6.48, -0.331, 22.3, 0.657, 0.731)
      box(frame, ion, 0, 6.34, 0.072, 7.71, 0.039, 0.06)
    }
  }
  groupOfDoors.userData.close = (amount) => slide.forEach((fn) => fn(amount))
  groupOfDoors.userData.close(r.exits[sides[0]] ? 0 : 1)
}

// Marks sit on the same faces as the lights. Black silhouettes on lit
// lamps and bright outlines on dark ones also distinguish them by shape.
export function glyph(parent, i, x, y, z, r, c) {
  const q = group(parent, x, y, z)
  if (i === 0) {
    ring(q, c, 0, 0, 0, r * 0.83, r * 0.134)
    box(q, c, 0, -r * 0.54, 0, r * 1.68, r * 0.217, r * 0.16)
  } else if (i === 1) {
    const pts = [
      [0.35, 1],
      [-0.49, 0.02],
      [0.39, 0.02],
      [-0.35, -1],
    ]
    for (let j = 1; j < pts.length; j++)
      rod(q, c, [...pts[j - 1].map((x) => x * r), 0], [...pts[j].map((x) => x * r), 0], r * 0.158)
  } else if (i === 2) {
    for (let j = 0; j < 3; j++)
      orb(
        q,
        c,
        Math.sin((j * 2 * PI) / 3) * r * 0.62,
        Math.cos((j * 2 * PI) / 3) * r * 0.62,
        0,
        r * 0.34,
        r * 0.34,
        r * 0.18,
      )
  } else if (i === 3) {
    for (let j = -1; j <= 1; j++) ring(q, c, j * r * 0.471, 0, 0, r * 0.443, r * 0.119).scale.y = 1.71
  } else {
    for (let j = 0; j < 4; j++) box(q, c, 0, 0, 0, r * 0.194, r * 2, r * 0.18).rotation.z = (j * PI) / 4
  }
  return q
}
