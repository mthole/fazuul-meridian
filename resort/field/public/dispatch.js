import * as T from './three.js'
import {
  box,
  group,
  mesh,
  ring,
  cyl,
  orb,
  rod,
  seeded,
  batch,
  destroy,
  PI,
  tau,
  ink,
  steel,
  ivory,
  brass,
  mint,
  flame,
  light,
  ion,
} from './forms.js'
import { standsFor, residues } from './waybook.js'
import { fittings } from './sculpt.js'
import { altitude } from './island.js'
import { stationFor } from './fixtures.js'

// The physical displays deliberately carry only callsigns and tally marks.
// Actual messages are read on request and never used as puzzle scenery.
function face(p, name, w, h, y, z, width = 768) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round((width * h) / w)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  const face = mesh(p, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: t }), 0, y, z)
  face.name = name
  face.userData.solo = true
  const pen = canvas.getContext('2d')
  return (draw) => {
    pen.save()
    draw(pen, canvas.width, canvas.height)
    pen.restore()
    t.needsUpdate = true
  }
}
function text(p, s, x, y, size, color = '#ffe6a8', max = 704) {
  p.font = 'bold ' + size + 'px Term, monospace'
  p.textBaseline = 'middle'
  p.fillStyle = color
  p.fillText(s, x, y, max)
}
function plate(p, w, y, z, s) {
  face(
    p,
    'Enamel',
    w,
    w / 5.9,
    y,
    z,
  )((a, w, h) => {
    a.fillStyle = '#12383e'
    a.fillRect(0, 0, w, h)
    a.strokeStyle = '#e6bd79'
    a.lineWidth = 4
    a.strokeRect(5, 5, w - 10, h - 10)
    a.textAlign = 'center'
    text(a, s, w / 2, h * 0.53, h * 0.66)
  })
}
function schedule(p) {
  // Cast feet, enamel, drop-front split flaps and two reading lamps.
  const frame = group(p)
  for (const s of [-1, 1]) {
    box(frame, ink, s * 1.19, 0.71, 0, 0.15, 1.43, 0.29)
    box(frame, brass, s * 1.19, 0.14, 0, 0.4, 0.28, 0.65)
    box(frame, steel, s * 1.71, 2.47, 0, 0.12, 2.33, 0.41)
    for (const y of [1.39, 3.53]) box(frame, brass, s * 1.71, y, 0, 0.16, 0.21, 0.476)
    rod(frame, ink, [s * 1.28, 3.54, 0], [s * 1.28, 3.84, 0.33], 0.051)
    box(frame, brass, s * 1.28, 3.82, 0.38, 0.55, 0.104, 0.24)
    box(frame, light, s * 1.28, 3.76, 0.38, 0.47, 0.046, 0.21)
  }
  box(frame, brass, 0, 2.44, 0, 3.36, 2.38, 0.33)
  box(frame, ink, 0, 2.44, 0.13, 3.26, 2.3, 0.171)
  box(frame, steel, 0, 0.82, 0, 2.46, 0.19, 0.13)
  for (let j = -4; j <= 4; j++)
    box(frame, j % 2 === 0 ? brass : ivory, j * 0.199, 0.82, 0.09, 0.083, 0.092, 0.036)
  fittings(frame)
  const flip = group(p, 0, 2.44, 0.235)
  const paint = face(flip, 'Departure roll', 3.13, 2.16, 0, 0)
  let signature,
    started,
    roll = -1,
    seen,
    prevPage
  function tick(t, r, quiet) {
    const list = r.book?.departures || []
    const page = list.length > 3 && !quiet ? Math.floor(t / 7) % Math.ceil(list.length / 3) : 0
    if (seen !== r.book || prevPage !== page) {
      seen = r.book
      prevPage = page
      const shown = list.slice(page * 3, page * 3 + 3)
      const next = shown.map((u) => u.name + '#' + u.when).join(';')
      if (next !== signature) {
        if (signature != null) started = t
        signature = next
        paint((a, w, h) => {
          a.fillStyle = '#102730'
          a.fillRect(0, 0, w, h)
          a.fillStyle = '#fdba66'
          a.fillRect(0, 0, w, 119)
          a.textAlign = 'center'
          text(a, 'DEPARTURES', w / 2, 65, 90, '#132c35')
          if (!shown.length) {
            text(a, 'OUTBOUND', w / 2, 227, 85, '#92e6dc')
            text(a, 'SUSPENDED', w / 2, 345, 87)
            for (let i = 0; i < 13; i++) {
              a.fillStyle = i === 6 ? '#ffb466' : '#43636b'
              a.fillRect(57 + i * 52, 451, 31, 8)
            }
          } else {
            a.textAlign = 'left'
            for (let i = 0; i < 3; i++) {
              const y = 129 + i * 132,
                n = shown[i]
              a.fillStyle = '#203c46'
              a.fillRect(0, y, w, 119)
              a.fillStyle = '#091921'
              a.fillRect(0, y + 58, w, 6)
              text(a, n ? n.name : '– – –', 22, y + 61, 63, '#fff0c1', 528)
              if (n) text(a, 'HOME', 583, y + 61, 56, '#8df3d3', 155)
            }
          }
        })
      }
    }
    const phase = quiet || started == null ? 1 : Math.min(1, Math.max(0, (t - started) * 2.1))
    if (phase !== roll) {
      flip.rotation.x = 0.46 * Math.sin(phase * PI)
      flip.position.z = 0.235 + Math.abs(Math.sin(flip.rotation.x)) * 1.085
      roll = phase
    }
  }
  return tick
}
function binder(p) {
  const frame = group(p)
  box(frame, ink, 0, 0.18, 0, 2.68, 0.31, 1.26)
  box(frame, 0x127975, 0, 0.84, 0, 2.39, 1.09, 1.03)
  for (let i = -6; i <= 6; i++) box(frame, mint, i * 0.166, 0.87, 0.524, 0.039, 0.804, 0.04)
  for (const s of [-1, 1]) {
    box(frame, brass, 1.22 * s, 0.84, 0, 0.08, 1.04, 1.07)
    cyl(frame, steel, s * 1.128, 2.03, -0.371, 0.054, 2.07)
    cyl(frame, brass, s * 1.128, 1.571, -0.371, 0.094, 0.41)
    cyl(frame, brass, s * 1.128, 2.32, -0.371, 0.081, 0.099)
    orb(frame, light, s * 1.128, 2.207, -0.371, 0.09)
  }
  box(frame, brass, 0, 1.408, 0, 2.73, 0.16, 1.27)
  box(frame, ink, 0, 1.5, 0, 2.67, 0.051, 1.21)
  box(frame, brass, 0, 2.676, -0.36, 2.61, 0.55, 0.19)
  plate(frame, 2.51, 2.676, -0.255, 'GUESTBOOK')
  // A scalloped baggage-office awning and an actual open folio.
  for (let i = -4; i <= 4; i++) {
    const c = i % 2 ? ivory : flame
    box(frame, c, i * 0.312, 3.026, -0.12, 0.313, 0.102, 0.956).rotation.x = 0.19
    cyl(frame, c, i * 0.312, 2.886, 0.326, 0.154, 0.061, 0.154, 10).rotation.x = PI / 2
  }
  const book = group(frame, -0.15, 1.667, 0.136)
  book.rotation.x = -0.439
  for (const s of [-1, 1]) {
    const leaf = group(book, s * 0.39, 0.054, 0)
    leaf.rotation.z = s * 0.14
    box(leaf, 0x9e4021, 0, -0.049, 0, 0.795, 0.06, 0.89)
    box(leaf, ivory, 0, 0.019, 0, 0.742, 0.089, 0.832)
    box(leaf, brass, 0, 0.067, -0.299, 0.565, 0.007, 0.027)
    for (let i = 0; i < 4; i++) box(leaf, 0xcbaf7b, 0, 0.066, i * 0.131 - 0.141, 0.569, 0.005, 0.009)
  }
  box(book, flame, 0, 0.061, 0.06, 0.056, 0.04, 0.989)
  cyl(frame, brass, 0.89, 1.62, 0.033, 0.13, 0.215, 0.092)
  cyl(frame, ink, 0.89, 1.73, 0.033, 0.064, 0.015)
  rod(frame, ivory, [0.89, 1.73, 0.033], [1.041, 2.23, 0.02], 0.022, 0.057)
  const emblem = group(frame, 0, 0.84, 0.562)
  cyl(emblem, ink, 0, 0, 0, 0.395, 0.14, 0.395).rotation.x = PI / 2
  ring(emblem, brass, 0, 0, 0.083, 0.324, 0.044)
  const lamp = orb(emblem, ion, 0, 0, 0.083, 0.217, 0.217, 0.053)
  lamp.userData.moving = true
  fittings(frame)
  const inkMarks = group(p)
  inkMarks.position.copy(book.position)
  inkMarks.rotation.copy(book.rotation)
  const lines = []
  for (const side of [-1, 1]) {
    const sheet = group(inkMarks, 0.39 * side, 0.054, 0)
    sheet.rotation.z = side * 0.14
    for (let i = 0; i < 4; i++) {
      const o = group(sheet, 0, 0.072, i * 0.131 - 0.16)
      for (let j = 0; j < 6; j++) {
        box(o, 0x394f55, -0.21 + j * 0.066, 0, 0, 0.079, 0.006, 0.019).rotation.y = (j % 2 ? 1 : -1) * 0.36
      }
      batch(o, false)
      lines.push(o)
    }
  }
  let last
  return (t, r, quiet, calls) => {
    const count = r.book?.entries.length || 0
    if (last !== count) {
      for (let i = 0; i < lines.length; i++) lines[i].visible = i < count
      last = count
    }
    lamp.visible = !!calls || !!count
    const size = quiet || !calls ? 0.78 : 1 + 0.26 * Math.sin(t * 3.4)
    lamp.scale.set(0.217 * size, 0.217 * size, 0.053)
  }
}

function copper(p) {
  const frame = group(p)
  for (const s of [-1, 1]) {
    cyl(frame, 0x664a32, s * 0.48, 0.327, 0, 0.104, 1.124, 0.073, 7)
    cyl(frame, 0x286862, s * 0.48, 0.568, 0, 0.12, 0.105, 0.116, 8)
    orb(frame, brass, s * 0.48, 1.663, 0, 0.086)
  }
  box(frame, 0x326962, 0, 1.139, 0, 1.38, 1.073, 0.141)
  box(frame, brass, 0, 1.141, 0.071, 1.304, 1, 0.052)
  box(frame, 0xad613b, 0, 1.13, 0.107, 1.21, 0.908, 0.042)
  for (const x of [-1, 1])
    for (const y of [-1, 1]) orb(frame, 0xedc173, x * 0.521, 1.14 + 0.36 * y, 0.143, 0.041, 0.041, 0.018)
  const quill = group(frame, -0.25, 1.13, 0.14)
  quill.rotation.z = -0.397
  rod(quill, ivory, [0, -0.339, 0], [0, 0.36, 0], 0.017, 0.019)
  for (let i = 0; i < 6; i++)
    for (const s of [-1, 1]) {
      const y = -0.17 + 0.079 * i
      rod(
        quill,
        i % 2 === 0 ? 0xedc173 : ivory,
        [0, y, 0],
        [s * (0.134 - 0.011 * i), y + 0.118, 0],
        0.034,
        0.007,
      )
    }
  fittings(frame)
  const tally = Array.from({ length: 5 }, (_, i) => {
    const a = box(p, ion, 0.246, 0.857 + i * 0.137, 0.151, 0.329, 0.031, 0.012)
    a.rotation.z = 0.141
    return a
  })
  const glow = ring(p, ion, 0, 1.79, 0, 0.109, 0.021)
  return (t, r, quiet) => {
    const marked = r.book?.entries.length || 0
    for (let i = 0; i < 5; i++) tally[i].visible = i < marked
    glow.visible = marked > 0
    if (marked) glow.position.y = 1.79 + (quiet ? 0 : 0.058 * Math.sin(2.1 * t))
  }
}

// Everything below is decoration. The worn area is registered to the
// machine's footing and conforms to the same ground as the boots.
function leavings(root, r) {
  const a = stationFor(r),
    type = residues[r.id][0],
    rng = seeded(r.id * 31 + 5)
  const patch = group(root)
  patch.name = 'Traces · ' + type
  const face = a.yaw
  const near = a.r + 0.21
  const x = a.x + Math.sin(face) * near,
    z = a.z + Math.cos(face) * near
  const h = (dx, dz) => altitude(r.center, dx, dz) - altitude(r.center)
  function at(dx, dz) {
    const X = x + Math.cos(face) * dx + Math.sin(face) * dz
    const Z = z - Math.sin(face) * dx + Math.cos(face) * dz
    const q = group(patch, X, h(X, Z) + 0.063, Z)
    q.rotation.z = Math.atan2(h(X + 0.15, Z) - h(X - 0.15, Z), 0.3)
    q.rotation.x = -Math.atan2(h(X, Z + 0.15) - h(X, Z - 0.15), 0.3)
    return q
  }
  const metal = 0xc27943
  for (let i = 0; i < 27; i++) {
    const phi = (i / 27) * 5.24 - 0.914,
      radius = 0.57 + 0.51 * rng()
    const base = at(radius * Math.cos(phi) * 1.18, radius * Math.sin(phi) * 0.61)
    const size = 0.027 + 0.106 * rng()
    if (type === 'drops') {
      orb(base, '#469c96', 0, 0.015, 0, size * 1.2, 0.022, size)
      orb(base, ion, size * 0.35, 0.028, 0, size * 0.53, 0.016, size * 0.65)
      if (i % 4 === 1 && r.id === 284) ring(base, ion, 0, 0.12, 0, size, 0.012).rotation.y = phi
    } else if (type === 'paper') {
      const slip = box(base, [ivory, flame, mint, 0xf5c555][i % 4], 0, 0.015, 0, 0.137, 0.018, 0.084)
      slip.rotation.y = phi
      slip.rotation.z = 0.19 * Math.sin(phi)
    } else if (type === 'arc') {
      orb(base, 0x482724, 0, 0.012, 0, size * 1.77, 0.018, size)
      const chip = box(base, i % 5 ? metal : '#ffd883', 0, 0.047, 0.02, size, 0.038, 0.04)
      chip.rotation.y = -phi
    } else orb(base, type === 'chalk' ? ivory : brass, 0, 0.011, 0, size * 0.78, 0.012, 0.69 * size)
  }
  if (type === 'dust') {
    const palm = at(-0.06, 0)
    palm.rotation.y = face + 0.31
    orb(palm, 0xde9d47, 0, 0, 0, 0.256, 0.021, 0.247)
    for (let i = 0; i < 4; i++)
      orb(palm, '#eac38a', -0.207 + i * 0.134, 0, -0.336, 0.052, 0.019, 0.117 + (i % 2) * 0.045)
    orb(palm, '#eac38a', 0.286, 0, -0.084, 0.056, 0.022, 0.13).rotation.y = -0.41
  } else if (type === 'chalk') {
    for (const s of [-1, 1]) {
      const boot = at(0.257 * s, 0.16 * s)
      boot.rotation.y = face + s * 0.184
      for (let n = 0; n < 6; n++) box(boot, ivory, 0, 0.01, n * 0.11 - 0.35, 0.238, 0.018, 0.072)
    }
  } else if (type === 'arc') {
    for (let i = 0; i < 3; i++) {
      const q = at(i * 0.21 - 0.23, 0.121 * Math.sin(i))
      ring(q, i === 2 ? metal : brass, 0, 0.034, 0, 0.12, 0.029, true).rotation.z = 0.131
    }
  }
  batch(patch, false)
  return patch
}
export function terminal(root, r) {
  const stands = standsFor(r.id).map((a) => {
    const h = altitude(r.center, a.x, a.z) - altitude(r.center) + (r.id === 1 ? 0.04 : 0)
    const g = group(root, a.x, h, a.z)
    g.name = a.label
    g.rotation.y = a.yaw
    const tick = a.page === 'departures' ? schedule(g) : r.id === 1 ? binder(g) : copper(g)
    return { ...a, g, h, tick, kind: 'register' }
  })
  let trace, last
  function update(room) {
    if (room.trace?.when === last) return
    if (trace) destroy(trace)
    last = room.trace?.when
    trace = room.trace && residues[room.id] ? leavings(root, room) : null
  }
  update(r)
  return { stands, update }
}
