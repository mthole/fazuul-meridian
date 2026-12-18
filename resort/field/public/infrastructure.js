import { group, box, cyl, rod, orb, ring, jewel, steel, brass, PI, ink } from './forms.js'
import { cable, fittings, rib } from './sculpt.js'
import { limits, gallery, deckHeight } from './fixtures.js'
import { pool, halo } from './atelier.js'

const sides = [-1, 1]
const amber = '#ffc970',
  warm = '#f3883e',
  blue = '#71e6ee',
  soft = '#dbf8ee'
const copper = 0xab5531,
  lacquer = 0x752645,
  navy = 0x122037,
  rock = 0x593f35,
  nickel = 0x6da2af

// Paint the service channel into the existing floor map. Its divisions
// follow the equipment around the edge rather than pointing to a solution.
export function deckPrint(a, id, w, d) {
  const service = [316, 317, 318, 320, 321, 323, 341, 342, 343, 345, 346, 348, 349].includes(id)
  const house = [314, 324, 330, 331, 332, 333].includes(id)
  if (!house && !service && !gallery(id)) return
  a.save()
  const unit = 640 / 26
  a.scale(unit, unit)
  if (house) {
    const carpet = id === 332 ? '#802d4b99' : '#55223981'
    const span = id === 332 ? 1.26 : 1.87
    a.fillStyle = carpet
    a.fillRect(-span, -d, span * 2, d * 2)
    for (const s of sides) {
      a.fillStyle = '#fcb76f99'
      a.fillRect(s * (span - 0.15), -d, 0.058, 2 * d)
      for (let i = -20; i <= 20; i++) {
        a.save()
        a.translate(s * (span - 0.365), i * 0.632)
        a.rotate(PI / 4)
        a.fillStyle = '#ffe28673'
        a.fillRect(-0.09, -0.09, 0.18, 0.18)
        a.restore()
      }
    }
  } else {
    const hall = gallery(id)
    const rim = id > 340 ? '#8deff5bb' : '#f4c67faa'
    for (const s of sides) {
      a.save()
      a.translate(s * (hall ? 3.27 : Math.min(w - 1.7, 6.52)), 0)
      a.fillStyle = '#111627a1'
      a.fillRect(-0.49, -d, 0.98, 2 * d)
      a.fillStyle = '#5f9998a9'
      a.fillRect(-0.38, -d, 0.76, 2 * d)
      a.fillStyle = rim
      a.fillRect(s * 0.419, -d, 0.039, 2 * d)
      for (let j = 0; j < d * 10; j++) {
        a.fillStyle = j % 10 ? '#091523ae' : '#cfedeb91'
        a.fillRect(-0.391, j * 0.2 - d, 0.782, 0.098)
      }
      a.restore()
    }
    if (!hall) {
      a.strokeStyle = '#b6ffff3b'
      a.lineWidth = 0.043
      for (const r of [2.9, 3.12]) {
        a.beginPath()
        a.arc(0, 0, r, 0, 2 * PI)
        a.stroke()
      }
    }
  }
  a.restore()
}

function strip(p, x, y, z, dx, color) {
  const u = group(p, x, y, z)
  box(u, ink, 0, 0, 0, dx + 0.28, 0.235, 0.48)
  box(u, color, 0, -0.087, 0.12, dx, 0.119, 0.304)
  for (const s of sides) box(u, brass, s * (dx * 0.5 + 0.067), 0, 0, 0.134, 0.273, 0.531)
}
function hose(p, x, z, h, r, hue) {
  const q = group(p, x, 0, z)
  cyl(q, ink, 0, h * 0.5, 0, r, h, r, 10)
  cyl(q, hue, 0, h * 0.446, 0, r * 1.01, h * 0.43, r * 1.01, 10)
  for (const a of [0.09, 0.186, 0.229, 0.645, 0.688, 0.92])
    cyl(q, nickel, 0, h * a, 0, r * 1.175, 0.154, r * 1.175, 10)
  box(q, steel, 0, h * 0.44, r * 0.985, r * 0.36, h * 0.43, r * 0.16)
}
function lab(p, id, w, d, h) {
  // Long, repeating windows of luminous tanks at the edge of the gallery.
  if (gallery(id)) {
    for (const s of sides)
      for (let i = -2; i < 2; i++) {
        const q = group(p, s * (w - 0.43), 0, 6.5 * i)
        q.rotation.y = (-s * PI) / 2
        const c = id === 325 ? amber : id === 328 ? '#baacec' : blue
        box(q, navy, 0, 2.948, 0, 3.54, 3.86, 0.158)
        for (let j = -2; j <= 2; j++) {
          const z = (3 - Math.abs(j)) * 0.078
          box(q, steel, j * 0.62, 2.96, z, 0.535, 3.25, 0.242)
          box(q, c, j * 0.62, 3.03, z + 0.165, 0.34, 2.78, 0.118)
        }
        for (const y of [1.37, 1.71, 3.83, 4.44]) box(q, ink, 0, y, 0.432, 3.34, 0.13, 0.19)
        for (const x of [-1.74, 1.74]) box(q, nickel, x, 2.949, 0.352, 0.115, 3.791, 0.087)
      }
    return
  }
  const color = id === 321 ? amber : blue
  for (const s of sides)
    for (const end of sides) {
      // Floor-level pieces sit outside the playable square, and all conduit
      // crossings pass over the original door lintels.
      const q = group(p, s * (w - 0.88), 0, end * (d - 0.82))
      q.rotation.y = Math.atan2(-s, -end)
      for (const x of [-1.22, 0, 1.22]) hose(q, x, Math.abs(x) * 0.86, h, 0.35, color)
      box(q, steel, 0, h * 0.78, 1.164, 3.44, 0.84, 0.558)
      strip(q, 0, h * 0.78, 1.473, 2.93, color)
      box(q, steel, 0, 0.363, 1.075, 3.36, 0.741, 0.618)
      for (let j = -2; j <= 2; j++) {
        box(q, ink, j * 0.574, 0.38, 1.393, 0.41, 0.39, 0.171)
        for (let i = 0; i < 3; i++) box(q, nickel, j * 0.574, 0.26 + i * 0.116, 1.484, 0.364, 0.042, 0.051)
      }
    }
  for (const s of sides) {
    const x = (w - 2.59) * s
    for (let i = 0; i < 3; i++) {
      const out = x + i * 0.42
      rod(p, i === 1 ? brass : steel, [out, h - 0.619, -d + 0.5], [out, h - 0.619, d - 0.5], 0.197)
    }
    for (const z of [-d * 0.55, 0, d * 0.55]) {
      box(p, ink, x + 0.42, h - 0.55, z, 1.61, 0.834, 0.579)
      strip(p, x + 0.42, h - 1.024, z, 1.311, soft)
    }
    for (const y of [1.61, h * 0.56]) {
      for (const a of [0, PI * 0.5]) {
        const g = group(p)
        g.rotation.y = a
        const span = a ? d : w,
          depth = a ? w : d
        rod(g, nickel, [s * 4.36, y, -depth + 0.769], [s * (span - 1.23), y, -depth + 0.769], 0.116)
      }
    }
  }
}

function pictureHouse(p, id, w, d, h) {
  // Acoustic shells and warm footlights around the house. Keep the screen,
  // receiving lens, sign and the side of the docking bay entirely open.
  const gold = id === 324 || id === 314
  const jewelBox = gold ? 0x764348 : lacquer
  for (const s of sides) {
    if (id === 330 && s > 0) continue
    for (const side of sides) {
      const q = group(p, s * (w - 0.872), 0, side * (d - 3.49))
      q.rotation.y = (-s * PI) / 2
      box(q, navy, 0, h * 0.477, 0, 5.25, h * 0.787, 0.22)
      for (let j = -5; j <= 5; j++) {
        const x = j * 0.461
        const height = h * (0.68 - 0.014 * Math.abs(j))
        cyl(q, j % 2 ? jewelBox : 0x532138, x, 0.72 + height * 0.5, 0.226, 0.267, height, 0.247, 8)
        cyl(q, brass, x, 0.73, 0.226, 0.255, 0.137, 0.277, 8)
      }
      for (let k = -1; k <= 1; k++) {
        const l = group(q, k * 0.85, 3.98 - Math.abs(k) * 0.744, 0.72)
        box(l, brass, 0, 0, 0, 0.172, 2.77, 0.212)
        jewel(l, amber, 0, 0.186, 0.152, 0.185, 1.209, 0.196)
        jewel(l, brass, 0, -1.209, 0.16, 0.109, 0.357, 0.128)
      }
      box(q, brass, 0, 1.76, 0.549, 4.975, 0.084, 0.114)
      for (const x of [-2.51, 2.51]) {
        box(q, copper, x, h * 0.435, 0.396, 0.277, h * 0.843, 0.275)
        box(q, amber, x, h * 0.397, 0.563, 0.049, h * 0.657, 0.061)
      }
      halo(q, 0, 3.781, 0.851, amber, 4.18, 5.28, 0.132)
      pool(q, 0, 0.025, 1.51, warm, 7.17, 5.5, 0.303)
    }
  }
  if (id === 332 || id === 330) {
    const span = id === 332 ? w - 0.784 : w - 1.628
    for (const z of [-d * 0.698, 0, d * 0.698]) {
      const y = h * 0.62
      rib(p, jewelBox, 0, y, z, span, h * 0.282, 0.492, 0.58)
      rib(p, amber, 0, y, z, span - 0.32, h * 0.282 - 0.32, 0.057, 0.141)
      for (let k = -3; k <= 3; k++) {
        const a = 0.369 * k
        const x = Math.sin(a) * span
        const top = y + (h * 0.282 - 0.176) * Math.cos(a)
        const drop = 1.72 - 0.286 * Math.abs(k)
        cyl(p, brass, x, top - drop / 2, z, 0.048, drop)
        jewel(p, amber, x, top - drop, z, 0.127, 0.322, 0.142)
      }
    }
  }
}

function culvert(p, id, w, d, h) {
  const q = group(p)
  if (id === 335) {
    q.rotation.y = PI / 2
    ;[w, d] = [d, w]
  }
  for (const s of sides) {
    for (const i of [0, 1]) {
      const x = s * (w - 1.04 - i * 0.571)
      const y = h - 0.62
      rod(q, i ? ink : copper, [x, y, -d + 0.16], [x, y, d - 0.16], i ? 0.194 : 0.316)
      for (const z of [-8, -5, 0, 5, 8]) {
        rod(q, i ? copper : rock, [x, y, z], [x, y, z + 0.198], i ? 0.247 : 0.368)
      }
    }
    for (const z of [-7.67, 0, 7.67]) {
      if (z === 0 && id === 339) continue
      const b = group(q, (w - 0.79) * s, 0, z)
      box(b, rock, 0, h / 2, 0, 0.496, h, 0.751)
      box(b, copper, -0.257 * s, 0.92, 0, 0.105, 1.84, 0.796)
      rod(b, copper, [0, 2.68, 0], [-s * 2.19, h - 0.336, 0], 0.173)
      box(b, ink, -0.38 * s, 2.51, 0.02, 0.451, 0.946, 0.856)
      for (let i = 0; i < 4; i++) box(b, amber, -0.616 * s, 2.21 + i * 0.18, 0.024, 0.062, 0.101, 0.629)
      halo(b, -s * 0.77, 2.55, 0, warm, 2.78, 2.68, 0.26)
      pool(b, -s * 1.24, 0.026, 0, warm, 4.771, 4.728, 0.279)
    }
    for (const z of [-9.04, 5.74])
      cable(q, ink, [s * (w - 0.57), h - 0.49, z], [-s * (w - 0.54), h - 0.58, z + 2.451], 0.056, 0.786)
  }
}
function turbines(p, id, w, d, h) {
  const warmSide = [344, 346, 348].includes(id)
  const color = warmSide ? warm : blue
  for (const s of sides)
    for (const k of sides) {
      // Leave the open, inter-room view of the giant coils unobstructed.
      if ((id === 341 && s > 0) || (id === 342 && s < 0)) continue
      if (id === 346 && k < 0) continue
      const q = group(p, s * (w - 0.46), 0, k * (d - 0.46))
      q.rotation.y = Math.atan2(-s, -k)
      const face = group(q, 0, 0, 2.046)
      box(face, navy, 0, h * 0.48, 0, 4.41, h * 0.96, 0.472)
      for (const x of [-2.13, 2.13]) {
        box(face, steel, x, h * 0.51, 0.193, 0.228, h * 0.997, 0.617)
        box(face, color, x, h * 0.447, 0.518, 0.084, h * 0.716, 0.062)
      }
      const fan = group(face, 0, 3.54, 0.326)
      cyl(fan, ink, 0, 0, 0.029, 1.757, 0.13, 1.757, 20).rotation.x = PI / 2
      for (let i = 0; i < 12; i++) {
        const blade = group(fan)
        blade.rotation.z = (i * PI) / 6
        const fin = box(blade, i % 2 ? nickel : steel, 0.128, 0.894, 0.182, 0.473, 1.346, 0.14)
        fin.rotation.set(0.164, 0.37, -0.37)
      }
      for (const r of [1.01, 1.44, 1.68]) {
        ring(fan, r === 1.44 ? color : steel, 0, 0, 0.45, r, r === 1.44 ? 0.032 : 0.086)
      }
      orb(fan, brass, 0, 0, 0.41, 0.39, 0.39, 0.21)
      for (const y of [0.53, 1.32, h - 0.707]) {
        rod(face, copper, [-2.201, y, 0.48], [2.201, y, 0.48], 0.168)
      }
      strip(face, 0, 5.731, 0.26, 2.671, color)
      pool(face, 0, 0.018, 0.97, color, 6.21, 6.17, 0.234)
    }
  for (const s of sides) {
    const z = s * (d - 3.45)
    if (id === 346 && s < 0) continue
    for (let j = 0; j < 3; j++) {
      const up = h - 0.67 - j * 0.33
      rod(p, j === 1 ? brass : steel, [-w + 0.58, up, z], [w - 0.58, up, z], 0.157)
    }
    for (const x of [-6.711, 0, 6.711]) {
      box(p, steel, x, h - 0.775, z, 0.563, 1.451, 0.568)
      strip(p, x, h - 1.595, z, 1.678, color)
    }
  }
}

export function infrastructure(root, id) {
  // The bare cubicles, blackout, force field and projection surfaces carry
  // information in their own right. Their geometry stays as it is.
  const [w, d] = limits(id)
  const h = deckHeight(id)
  const p = group(root)
  if ([316, 317, 318, 320, 321, 323].includes(id) || gallery(id)) lab(p, id, w, d, h)
  if ([314, 324, 330, 331, 332, 333].includes(id)) pictureHouse(p, id, w, d, h)
  if ([335, 339, 340].includes(id)) culvert(p, id, w, d, h)
  if ([341, 342, 343, 344, 345, 346, 348, 349].includes(id)) turbines(p, id, w, d, h)
  fittings(p, true)
}
