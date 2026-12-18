import { marker, port } from './mechanisms.js'
import * as T from './three.js'
import {
  group,
  box,
  cyl,
  ring,
  orb,
  gem,
  jewel,
  rod,
  polar,
  PI,
  tau,
  ink,
  ivory,
  brass,
  bone,
  steel,
  light,
  ion,
  batch,
  mesh,
} from './forms.js'
import {
  frame,
  glass,
  mirror,
  painting,
  lettering,
  halo,
  pool,
  sensor,
  dock,
  lift,
  purpleDesk,
} from './atelier.js'
import { stationFor, cases } from './fixtures.js'
import { cardinal, directions } from './layout.js'
import { field, sweep, spots } from './arcade.js'
import { plant, pennant } from './land.js'
const chrome = 0xbcd0d4,
  imperial = 0x78459d,
  ruby = 0xa54333,
  gilt = 0xffad42,
  sage = 0x3a9780,
  deep = 0x162c38
const amber = '#ffb961',
  sky = '#88e2ff',
  pink = '#ff97bf'

function routeSigns(p) {
  for (const side of [-1, 1]) {
    const u = group(p, side * 4.6, 0, 4.89)
    cyl(u, brass, 0, 3.4, 0, 0.091, 6.8)
    pennant(u, 0, 5.7, 0, 3.49, side > 0 ? imperial : sage)
    orb(u, light, 0, 6.93, 0, 0.248)
  }
}
function cloister(p, r) {
  const bell = r.id === 303,
    elevator = r.id === 293
  const stone = elevator ? 0x9c7159 : bell ? 0x355265 : 0x567d7e
  const accent = elevator ? 0x289180 : bell ? 0x713a51 : 0x2b6578
  const top = bell ? 9.26 : elevator ? 6.92 : 8.24
  for (const d of directions) {
    if (!elevator && !bell && d !== 'E') continue
    const q = group(p)
    q.rotation.y = -cardinal[d].angle
    const opening = !!r.exits[d]
    for (const s of [-1, 1]) {
      box(q, stone, 7.442 * s, top / 2, -10.876, 7.339, top, 0.473)
      box(q, accent, 7.422 * s, 1.092, -10.612, 7.451, 2.234, 0.229)
      box(q, brass, 7.458 * s, 2.215, -10.412, 7.411, 0.142, 0.252)
      for (let j = 0; j < 3; j++) {
        const x = (4.27 + j * 2.687) * s
        box(q, bell ? brass : bone, x, top / 2, -10.394, 0.323, top, 0.431)
        box(q, light, x, top * 0.628, -10.148, 0.052, top * 0.36, 0.081)
        if (bell) {
          ring(q, brass, x, top * 0.749, -10.111, 0.69, 0.073)
          jewel(q, ion, x, top * 0.749, -10.048, 0.113, 0.459, 0.106)
        }
      }
    }
    if (!opening) box(q, stone, 0, top / 2, -10.876, 7.689, top, 0.473)
    if (opening && elevator) {
      for (let j = 0; j < 3; j++) {
        const oval = ring(
          q,
          [brass, sage, light][j],
          0,
          2.96,
          -10.451 + j * 0.08,
          4.18 - j * 0.166,
          j === 2 ? 0.059 : 0.178,
        )
        oval.scale.y *= 0.86
      }
    }
    if (opening && bell) {
      const gate = d === 'E' ? deep : brass
      for (const s of [-1, 1]) box(q, gate, 3.73 * s, top * 0.46, -10.221, 0.787, top * 0.926, 0.787)
      box(q, gate, 0, d === 'E' ? 7.57 : 6.21, -10.387, 8.53, 0.961, 0.881)
    }
    box(q, accent, 0, top - 0.26, -10.873, 21.88, 0.52, 0.94)
    box(q, brass, 0, top - 0.48, -10.334, 21.84, 0.116, 0.31)
  }
  if (elevator || bell) {
    // Skylight and roof ribs leave the lift cables free to run upward.
    for (let i = -4; i <= 4; i++) {
      const x = i * 2.47
      if (elevator && x > 2 && x < 7.2) continue
      box(p, bell ? 0x49374b : steel, x, top + 0.056, 0, 1.889, 0.259, 22)
      box(p, brass, x, top - 0.103, 0, 0.103, 0.132, 21.8)
    }
    for (const z of [-9.42, -1.13, 7.69]) box(p, stone, 0, top - 0.396, z, 22, 0.764, 0.431)
  }
}
function reception(p, g, r) {
  const south = r.id === 285
  const c = south ? 0x357f79 : 0x745092
  const wooden = 0x754c3e
  const desk = purpleDesk(p, g.position.x, g.position.z)
  for (const s of [-1, 1]) {
    const x = s * 2.98
    cyl(desk, wooden, x, 2.26, -0.449, 0.087, 4.63)
    cyl(desk, brass, x, 4.41, -0.449, 0.21, 0.483, 0.164, 8)
    orb(desk, south ? ion : light, x, 4.76, -0.449, 0.154)
    if (south) {
      box(desk, wooden, x, 1.794, 0.081, 0.325, 0.982, 0.314)
      orb(desk, light, x, 2.29, 0.085, 0.227, 0.517, 0.229)
      ring(desk, brass, x, 2.277, 0.081, 0.231, 0.041, true)
    }
  }
  for (let j = -4; j <= 4; j++) {
    const x = j * 0.77
    const tone = j % 2 ? c : 0xf9e4ba
    const broken = !south && (j === -3 || j === 1)
    const roof = group(desk, x, 4.472, -0.338)
    if (broken) roof.rotation.z = 0.114
    box(roof, tone, 0, 0, 0, 0.778, 0.127, 2.339).rotation.x = 0.13
    box(roof, tone, 0, -0.291, 1.12, 0.776, broken ? 0.082 : 0.357, 0.121)
    if (!broken) gem(roof, tone, 0, -0.457, 1.124, 0.377, 0.247, 0.072)
  }
  if (!south) {
    for (let i = 0; i < 6; i++)
      box(
        desk,
        i % 2 ? imperial : brass,
        2.368 - i * 0.058,
        1.323 + i * 0.057,
        0.382,
        0.579,
        0.067,
        0.351,
      ).rotation.y = i * 0.58
    for (let i = 0; i < 5; i++)
      gem(desk, 0x336349, -2.71 + i * 0.22, 4.482, 1.16, 0.25, 0.832 - i * 0.11, 0.095).rotation.z = i * 0.266
  }
  pool(desk, 0, 0.099, 0, south ? '#fed77b' : '#e8adff', 8.181, 4.391, 0.27)
}
function trace(p, rand, id) {
  // Dust carried out of the lift hall. The two tracks converge at 293.
  const dir = id === 292 ? -1 : id === 293 ? 1 : 0
  for (let i = 0; i < 95; i++) {
    const t = rand() * 20 - 10
    const z = dir && t > 0 ? -t : dir ? (id === 292 ? -0.05 : 0) : t
    const x = dir && t <= 0 ? -dir * t : 0.19
    const w = rand() * 0.12 + 0.09,
      j = rand() * 2.56 - 1.28
    const patch = gem(
      p,
      i % 3 === 0 ? 0x76553b : 0x96613d,
      x + j,
      0.071,
      z + (rand() - 0.5) * 2.51,
      w * (id === 293 ? 2.92 : 1.24),
      0.039,
      w,
    )
    patch.rotation.y = i
  }
}
function atlas(g, rand) {
  for (const x of [-1.61, 1.61]) {
    cyl(g, deep, x, 1.953, 0, 0.159, 3.917)
    orb(g, brass, x, 4.004, 0, 0.212)
  }
  box(g, deep, 0, 2.413, 0, 3.89, 3.08, 0.24)
  painting(g, 0, 2.417, 0.157, 3.72, 2.92, 640, 502, (a, w, h) => {
    const fade = a.createRadialGradient(w * 0.61, h * 0.46, 16, w * 0.54, h * 0.46, 380)
    fade.addColorStop(0, '#e1c58b')
    fade.addColorStop(1, '#877154')
    a.fillStyle = fade
    a.fillRect(0, 0, w, h)
    a.strokeStyle = '#594b3f'
    a.lineWidth = 7
    a.strokeRect(15, 15, w - 30, h - 30)
    a.strokeStyle = '#594b3f66'
    a.lineWidth = 3
    a.strokeRect(27, 27, w - 54, h - 54)
    for (let n = 0; n < 12; n++) {
      a.beginPath()
      for (let j = 0; j < 28; j++) {
        const t = (2 * PI * j) / 28,
          r = 30 + n * 17 + rand() * 46
        a.lineTo(336 + 1.27 * r * Math.sin(t), 227 + 0.77 * r * Math.cos(t))
      }
      a.closePath()
      a.strokeStyle = '#49534651'
      a.stroke()
    }
    for (let i = 0; i < 58; i++) {
      a.fillStyle = '#93805c39'
      a.fillRect(rand() * 640, rand() * 502, 20 + rand() * 100, 25 + rand() * 100)
    }
    a.strokeStyle = '#bb2f22'
    a.lineWidth = 13
    a.lineCap = 'round'
    a.beginPath()
    a.moveTo(246, 192)
    a.lineTo(296, 242)
    a.moveTo(296, 192)
    a.lineTo(246, 242)
    a.stroke()
    a.fillStyle = '#754937c1'
    a.font = 'bold 24px monospace'
    a.fillText('YOU ARE HERE', 313, 229)
    for (let j = 0; j < 3000; j++) {
      a.fillStyle = '#f5dfad5c'
      a.fillRect(rand() * 640, rand() * 502, 4, 3)
    }
  })
  for (const s of [-1, 1]) box(g, brass, 0, 2.413 + s * 1.513, 0.049, 4.012, 0.136, 0.34)
}
function cabinets(p, moving, live) {
  cases.forEach(([x, z], i) => {
    const g = group(p, x, 0, z),
      q = group(moving, x, 1.82, z)
    const c = [ion, pink, amber, sky][i]
    box(g, ink, 0, 0.338, 0, 2.41, 0.67, 2.41)
    box(g, glass('#99f1ff', 0.15), 0, 1.847, 0, 2.14, 2.31, 2.14)
    for (const side of [-1, 1])
      for (const end of [-1, 1]) {
        box(g, chrome, side * 1.1, 1.791, end * 1.1, 0.118, 2.36, 0.118)
        box(g, light, side * 1.1, 1.83, end * 1.1, 0.123, 1.719, 0.123)
      }
    for (const y of [0.644, 3.022]) {
      box(g, chrome, 0, y, 0, 2.451, 0.144, 2.451)
      box(g, c, 0, y + 0.084, 0, 2.439, 0.037, 2.428)
    }
    gem(q, imperial, 0, 0, 0, 0.54, 0.39, 0.54)
    for (let k = 0; k < 7; k++) {
      const s = group(q)
      s.rotation.set((k * PI) / 7, i + k * 0.231, k * 0.87)
      ring(s, k % 3 === 0 ? c : 0x4bbcaa, 0, 0, 0, 0.68, 0.054)
      jewel(s, light, 0, 0.69, 0, 0.104, 0.121, 0.104)
    }
    batch(q, false)
    // A thin reflected crescent moves on the glass with the specimen.
    const pane = group(moving, x, 1.81, z)
    const reflection = ring(pane, glass(c, 0.38, true), 0, 0, 1.093, 0.52, 0.023)
    const edge = halo(pane, 0, 0, 1.12, c, 0.34, 1.26, 0.33)
    live.push((t, px, pz, local) => {
      pane.visible = local
      if (!local) return
      const bearing = Math.atan2(px - x, pz - z)
      pane.rotation.y = (Math.round(bearing / (PI / 2)) * PI) / 2
      const shift = Math.sin(bearing - pane.rotation.y)
      reflection.position.x = -0.658 * shift
      reflection.position.y = q.position.y - 1.81
      reflection.scale.set(0.44 - 0.25 * Math.abs(shift), 0.46 + 0.127 * Math.cos(t + i), 0.51)
      edge.position.set(0.612 - 0.42 * Math.abs(shift), reflection.position.y, 1.122)
    })
    halo(g, 0, 1.83, 0, c, 3.43, 3.37, 0.36)
    live.push((t) => {
      q.rotation.y = 0.411 * t + i
      q.rotation.x = Math.sin(t * 0.57 + i)
      q.position.y = 1.82 + Math.sin(t * 1.16 + i) * 0.192
    })
  })
}
function garden(p, moving, r, rand, live) {
  const court = r.id === 297
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const bed = group(p, x * 6.84, 0, z * 6.57)
      cyl(bed, sage, 0, 0.37, 0, 2.64, 0.739, 2.54, 12)
      ring(bed, brass, 0, 0.726, 0, 2.493, 0.12, true)
      for (let n = 0; n < 7; n++) {
        const x = rand() * 2.99 - 1.5,
          z = rand() * 2.86 - 1.43
        plant(bed, rand, x, 0.66 + z, 1 + rand() * 1.88)
        const y = 0.857 + rand() * 1.785
        rod(bed, sage, [x, 0.67, z], [x, y, z], 0.047)
        orb(bed, n % 3 === 1 ? pink : n % 3 === 2 ? amber : ivory, x, y, z, 0.27, 0.443, 0.27)
      }
    }
  }
  if (court) {
    for (const s of [-1, 1]) {
      const q = group(p, s * 3.91, 0, 8.88)
      cyl(q, imperial, 0, 1.471, 0, 0.321, 2.94, 0.31)
      gem(q, brass, 0, 3.107, 0, 0.386)
      const swing = group(moving, s * 3.91, 0, 8.88)
      for (let j = 0; j < 8; j++) {
        const h = 2.41 - j * 0.109
        rod(swing, imperial, [s * -0.41 * j, 0.18, 0], [s * -0.41 * j, h, 0], 0.126)
        jewel(swing, pink, s * -0.41 * j, h + 0.108, 0, 0.09, 0.169, 0.09)
      }
      for (const y of [0.48, 1.36]) box(swing, 0x9f6dbf, s * -1.47, y, 0, 3.11, 0.238, 0.18)
      batch(swing)
      live.push((t) => (swing.rotation.y = s * (1.36 + 0.101 * Math.sin(t * 0.9))))
    }
  } else {
    const cord = group(moving)
    for (let j = -7; j <= 7; j++)
      for (const s of [-1, 1]) {
        box(p, brass, s * 2.78, 0.063, j * 1.51, 0.146, 0.097, 1.468)
        jewel(cord, [ion, pink, amber][(j + 7) % 3], s * 2.78, 0.234, j * 1.51, 0.181, 0.126, 0.54)
      }
    batch(cord, false)
    live.push((t) => (cord.position.z = 0.5 * Math.sin(t * 0.92)))
  }
}

function court(p, moving, r, live) {
  const pos = field.map(([x, y]) => [2.51 * x, 4.63 - y * 1.476, -4.09])
  const track = group(moving)
  const past = r.device.court?.history ?? []
  for (const [j, k] of sweep.entries()) rod(track, '#6bdace', pos[k], pos[sweep[(j + 1) % 8]], 0.047)
  for (const [i, at] of pos.entries()) {
    const q = group(track, ...at)
    const now = past.at(-1) === i
    const c = now ? light : past.includes(i) ? amber : ion
    ring(q, c, 0, 0, 0, 0.625, 0.055)
    orb(q, now ? amber : deep, 0, 0, 0, 0.554, 0.554, 0.251)
    lettering(q, spots[i], 0, -0.029, 0.284, 1.644, 4.52, '#19334a', c)
    if (now) {
      orb(q, light, 0.131, 0.341, 0.423, 0.262)
      halo(q, 0, 0, 0.771, amber, 3)
    }
  }
  for (let j = 1; j < past.length; j++) rod(track, amber, pos[past[j - 1]], pos[past[j]], 0.114)
  batch(track, false)
  live.push((t) => {
    track.position.y = 0.112 * Math.sin(t * 1.74)
  })
  for (let i = 0; i < 8; i++) {
    const [x, _, z] = pos[sweep[i]]
    rod(p, steel, [x, 0.09, z], [pos[sweep[(i + 1) % 8]][0], 0.09, z], 0.031)
  }
  const g = frame(p, r)
  box(g, steel, 0, 1.017, 0, 1.724, 2.07, 1.12)
  box(g, brass, 0, 1.209, 0.589, 1.53, 0.619, 0.172)
  port(g, 0, 1.209, 0.763)
  box(g, ink, 0, 1.209, 0.697, 1.26, 0.379, 0.102)
  lettering(g, 'Foon-Ball', 0, 1.858, 0.617, 1.48, 4.46)
  lettering(g, '1 Gwingus', 0, 0.63, 0.612, 1.42, 5.27, '#232940', '#abffff')
  marker(sensor(g, 0, 2.15, 0.079, true, ion, 0.198), 'slap', 'slide')
}
function umflungoo(p, moving, r, live) {
  const g = frame(p, r)
  port(g, 0, 0.634, 0)
  cyl(g, deep, 0, 0.281, 0, 1.716, 0.56, 1.641, 32)
  cyl(g, '#0f1520', 0, 0.577, 0, 1.536, 0.036, 1.55, 32)
  ring(g, brass, 0, 0.571, 0, 1.614, 0.103, true)
  for (let i = 0; i < 7; i++) {
    const q = group(g, 0.51 * Math.cos(i * 2.417), 0.607, 0.48 * Math.sin(i * 2.417))
    q.rotation.y = i * 1.34
    rod(q, steel, [-0.43, 0, 0], [0.43, 0, 0], 0.043)
  }
  for (const side of [-1, 1]) {
    cyl(g, brass, side * 1.11, 1.64, -1.13, 0.063, 3.23)
    for (const j of [-1, 0, 1]) {
      const banner = group(p, side * 6.92, 0, j * 4.21)
      banner.rotation.y = -side * 1.07
      box(banner, ruby, 0, 5.77, 0, 3.67, 4.71, 0.119)
      for (const x of [-1.61, 1.61]) box(banner, brass, x, 5.77, 0.066, 0.081, 4.61, 0.071)
      lettering(banner, 'Umflungoo', 0, 4.53, 0.072, 3.09, 5.77, '#9c4234', '#ffed97')
      ring(banner, brass, 0, 6.39, 0.146, 0.773, 0.112)
      for (let n = -1; n <= 1; n++)
        box(banner, light, n * 0.312, 6.39, 0.233, 0.116, 1.04 - 0.32 * Math.abs(n), 0.071)
    }
  }
  lettering(g, '1 Mongoo', 0, 2.451, -1.019, 2.27, 4.76)
  lettering(g, 'Yell the word', 0, 1.912, -1.04, 2.24, 6.13, '#961e32', '#fff9e8')
  if (r.device.mask) {
    const west = group(p, -6.27, 3.06, 0)
    west.rotation.y = PI / 2
    const letters = r.device.mask.split(' ')
    // One texture per board. Keep a fixed cell width so the new-light
    // sweep stays aligned at every word length, including a lone blank.
    painting(west, 0, 0, 0, 6.8, 1.64, 1020, 246, (a, w, h) => {
      a.fillStyle = '#221832'
      a.fillRect(0, 0, w, h)
      const d = 960 / letters.length
      a.textAlign = 'center'
      a.textBaseline = 'middle'
      a.font = 'bold ' + Math.min(114, d * 1.16) + 'px monospace'
      letters.forEach((c, i) => {
        const x = 30 + i * d,
          lit = c !== '_'
        a.fillStyle = lit ? '#f7db9b' : '#473659'
        a.fillRect(x + 5, 23, d - 10, h - 46)
        a.fillStyle = lit ? '#392347' : '#aa99bc'
        a.fillText(c.toUpperCase(), x + d / 2, h / 2, d - 18)
        if (i % 2 === 1) {
          a.fillStyle = '#cb9657'
          a.fillRect(x - d + 10, h - 15, d * 2 - 20, 6)
        }
      })
    })
  }
}
function ozone(p, moving, r, live) {
  const g = frame(moving, r)
  port(g, 0, 1.92, 0)
  port(p, 9.71, 2.17, 0, 'aim')
  mirror(g, 1.909, 0.188, true, live)
  pool(g, 0, 0.082, 0, ion, 5.74, 5.74, 0.77)
  const shell = group(p)
  box(shell, deep, 0, 7.86, 0, 21.91, 0.684, 21.92)
  for (let j = 0; j < 5; j++) {
    ring(shell, j % 2 ? brass : ion, 0, 7.44, 0, 1.89 + 1.209 * j, 0.124, true)
  }
  for (const d of directions) {
    const wing = group(shell)
    wing.rotation.y = -cardinal[d].angle
    const door = d === 'N' || d === 'E'
    if (!door) box(wing, steel, 0, 3.8, -10.89, 21.84, 7.68, 0.675)
    else box(wing, steel, 0, 6.999, -10.89, 21.84, 1.68, 0.675)
    for (const s of [-1, 1]) {
      if (door) box(wing, steel, 7.25 * s, 3.09, -10.89, 7.26, 6.27, 0.673)
      box(wing, deep, 7.049 * s, 3.81, -10.51, 6.772, 7.514, 0.369)
      for (let i = 0; i < 3; i++) {
        const x = (4.312 + i * 2.354) * s
        box(wing, i === 0 ? brass : chrome, x, 3.84, -10.261, 0.447, 7.712, 0.512)
        box(wing, i === 0 ? ion : light, x, 4.36, -9.968, 0.119, 5.88, 0.082)
      }
      box(wing, brass, 6.938 * s, 6.18, -9.975, 6.82, 0.31, 0.337)
    }
    if (!door)
      for (let j = 0; j < 4; j++) ring(wing, j % 2 ? ion : chrome, 0, 3.37, -10.51, 0.56 + j * 0.65, 0.083)
    if (d === 'E' && !r.exits.E) {
      // The eastern wall is the only one that conducts.
      const bolt = group(moving, 9.755, 3.44, 0)
      bolt.rotation.y = -PI / 2
      let a = [-0.07, -2.489, 0]
      for (const b of [
        [0.173, -0.97, 0],
        [-0.154, -0.567, 0],
        [0.271, 0.109, 0],
        [-0.209, 0.174, 0],
        [0.29, 0.81, 0],
        [-0.076, 1.332, 0],
        [0.26, 2.72, 0],
      ]) {
        rod(bolt, '#b9f7ff', a, b, 0.041)
        a = b
      }
      halo(bolt, 0, 0, 0, '#6b93ff', 1.63, 7.17, 0.87)
      live.push((t) => (bolt.scale.x = 0.29 + Math.abs(Math.sin(3.89 * t)) * 1.116))
    }
  }
}

function lights(p, moving, r, rand, live) {
  const count = r.device.stage
  const grid = group(moving)
  const colors = ['#88ffee', '#ff8a99', '#f9e97c', '#cb76fb', '#579cff', '#bffe7a']
  for (let k = 0; k < 8; k++) {
    const n = (k * PI) / 4
    if (k !== 4 && k !== 2) {
      const wall = group(p)
      wall.rotation.y = n
      box(wall, deep, 0, 4.33, 10.73, 8.92, 9.07, 0.622)
      for (const s of [-1, 1]) box(wall, sage, s * 4.15, 4, 10.39, 0.363, 8.94, 0.31)
      ring(wall, brass, 0, 3.944, 10.29, 3.39, 0.084)
    }
    const tile = group(grid)
    tile.rotation.y = n
    for (let j = 0; j < 7; j++) {
      const h = 2.53 + 0.731 * j
      const radius = 9.46 - 0.067 * j * j
      for (let i = -4; i <= 4; i++) {
        if (k === 4 || k === 2) if (j < 4) continue
        const t = i * 0.083,
          c = 3 * rand() < count ? '#5fff84' : colors[Math.floor(rand() * 6)]
        const lamp = box(tile, c, Math.sin(t) * radius, h, Math.cos(t) * radius, 0.271, 0.264, 0.118)
        lamp.rotation.y = t
        if (j === 4 && i === 0) halo(tile, 0, h, radius - 0.192, c, 4, 4, 0.36)
      }
    }
  }
  batch(grid, false)
  live.push((t) => (grid.rotation.y = 0.056 * Math.sin(t * 0.37)))
  const g = frame(p, r)
  for (let j = 0; j < 3; j++) {
    ring(g, j < count ? '#75ff77' : steel, 0, 0.107 + 0.095 * j, 0, 1.64 - j * 0.164, 0.113, true)
    const lamp = orb(g, j < count ? '#61fa6b' : steel, (j - 1) * 0.69, 0.653, -0.58, 0.212)
    if (j === Math.max(0, count - 1)) marker(lamp, 'think', 'pulse')
  }
  for (let j = 0; j < 3; j++)
    box(g, j < count ? '#6ff386' : brass, (j - 1) * 0.69, 0.137, -0.57, 0.337, 0.31, 0.42)
}
function wind(p, moving, live) {
  for (const side of [-1, 1]) {
    const bank = group(p, side * 7.53, 0, -4.93)
    bank.rotation.y = -side * 1.26
    for (let i = 0; i < 11; i++) {
      const x = (i - 5) * 0.49,
        h = 4.02 + Math.sin(i * 0.833) * 1.91
      cyl(bank, i % 2 ? brass : ivory, x, h / 2, 0, 0.203, h)
      cyl(bank, ink, x, h + 0.16, 0, 0.217, 0.35, 0.286)
      cyl(bank, brass, x, h + 0.34, 0, 0.299, 0.11)
      orb(bank, light, x, h - 0.33, 0.192, 0.071)
    }
  }
  const g = frame(p, { id: 303 })
  for (let i = 0; i < 3; i++) {
    const horn = group(g, (i - 1) * 0.73, 1.402 + (i % 2) * 0.583, 0)
    cyl(horn, brass, 0, -0.783, 0, 0.112, 2.42)
    rod(horn, brass, [0, 0.31, 0], [0, 0.71, 0.84], 0.097, 0.462)
    rod(horn, ink, [0, 0.69, 0.81], [0, 0.724, 0.884], 0.42, 0.476)
    orb(horn, ion, 0, 0.74, 0.83, 0.165)
    if (i === 1) port(horn, 0, 0.74, 0.93, 'recital')
  }
  for (let i = 0; i < 4; i++) {
    const ribbon = group(moving)
    ribbon.userData.passThrough = true
    for (let j = 0; j < 16; j++) {
      const x = j * 0.244,
        z = 0.49 * Math.sin(i + j * 0.48)
      rod(
        ribbon,
        i % 2 ? '#ffefc4' : '#8cfcea',
        [x, 0, z],
        [x + 0.171, 0.023, z + 0.14 * Math.cos(i + j * 0.48)],
        0.034,
      )
    }
    batch(ribbon, false)
    live.push((t) => {
      ribbon.position.set(((t * 1.97 + i * 5.38) % 22) - 12, 2.49 + Math.sin(t + i * 1.3), -6.72 + i * 3.7)
      ribbon.rotation.z = 0.31 * Math.cos(0.71 * t + i)
    })
  }
}
function polychrome(p, moving, live) {
  for (const a of [PI, -PI / 2]) {
    const arcade = group(p)
    arcade.rotation.y = a
    box(arcade, deep, 0, 3.31, -10.26, 20.49, 6.65, 0.542)
    const lights = group(moving)
    lights.rotation.y = a
    for (let i = -10; i <= 10; i++) {
      const h = 5.45 + 1.37 * Math.cos(i * 0.59)
      box(arcade, sage, i * 0.88, h / 2, -9.91, 0.64, h, 0.322)
      for (let n = 0; n < 6; n++) {
        const y = 1 + n * 0.782 + 0.42 * Math.sin(i * 0.66)
        const c = [ion, '#76b6ff', '#80f2ba', '#6579f8'][(i + 12 + n) % 4]
        const l = box(lights, c, 0.88 * i, y, -9.641, 0.401, 0.398, 0.15)
        l.rotation.z = PI * 0.25
      }
    }
    batch(lights, false)
    live.push((t) => (lights.position.y = Math.sin(1.442 * t) * 0.242))
    for (const x of [-5, 5]) halo(arcade, x, 3, -9.39, ion, 12, 7, 0.39)
  }
}
function blackTower(p, moving, r, live) {
  const dark = 0x11152a
  box(p, dark, 0, 0.016, 0, 21.91, 0.107, 21.91)
  for (let i = 0; i < 6; i++) {
    cyl(p, i % 3 === 1 ? steel : dark, 0, 10.9 + 2.92 * i, 0, 11.33, 0.427, 11.08, 20)
    cyl(p, chrome, 0, 28 + i * 0.29, 0, 12.976, 0.12, 12.86, 32)
  }
  for (const s of [-1, 1])
    for (const v of [-1, 1]) {
      const pillar = group(p, s * 9.78, 0, v * 9.78)
      box(pillar, deep, 0, 5.749, 0, 2.27, 11.5, 2.27)
      box(pillar, steel, 0, 9.01, 0, 2.52, 0.513, 2.55)
      box(pillar, sky, 0, 9.32, 0, 2.53, 0.072, 2.57)
    }
  cyl(p, dark, 0, 19.3, 0, 10.84, 20, 10.22, 20)
  cyl(p, chrome, 0, 29.47, 0, 12.39, 0.61, 11.96, 32)
  for (const d of directions) {
    const q = group(p)
    q.rotation.y = -cardinal[d].angle
    if (!r.exits[d]) box(q, dark, 0, 5.4, -10.71, 21.78, 10.86, 0.64)
    else {
      for (const x of [-1, 1]) {
        box(q, dark, 7 * x, 5.4, -10.71, 7.26, 10.86, 0.64)
        box(q, ion, x * 3.33, 3.15, -10.4, 0.142, 6.302, 0.342)
        for (let j = 0; j < 3; j++) {
          box(q, steel, x * (3.84 + j * 0.63), 4.32 + j * 0.89, -11.146, 0.476, 8.633 + j * 1.66, 0.51)
          box(q, sky, x * (3.84 + j * 0.63), 3.52 + j * 0.89, -11.42, 0.047, 6.427 + j * 1.66, 0.07)
        }
      }
      box(q, dark, 0, 8.29, -10.71, 7, 4.51, 0.64)
      box(q, ion, 0, 6.22, -10.36, 6.81, 0.141, 0.421)
    }
  }
  for (let i = 0; i < 6; i++)
    ring(p, i % 2 ? steel : sky, 0, 3.93 + i * 0.98, 0, 9.58 - i * 0.47, 0.049, true)
  const g = frame(p, r)
  for (let j = 0; j < 4; j++)
    ring(g, r.device.stage ? light : sky, 0, 0.214 + j * 0.216, 0, 1.84, 0.033, true)
  for (let j = 0; j < 3; j++) {
    const u = group(moving, g.position.x, 0, g.position.z)
    ring(u, ion, 0, 0, 0, 1.46, 0.033, true)
    live.push((t) => (u.position.y = 0.24 + ((t * 1.38 + j * 2.41) % 7.23)))
  }
  pool(g, 0, 0.151, 0, sky, 4.15)
  if (r.device.stage) lift(g, r)
}

export function cityScene(p, moving, r, rand, live) {
  const id = r.id,
    at = stationFor(r)
  const g = frame(p, r)
  switch (id) {
    case 285:
    case 288:
      reception(p, g, r)
      routeSigns(p)
      break
    case 286:
      for (const s of [-1, 1]) {
        for (let i = -3; i <= 3; i++) jewel(p, brass, i * 2.69, 0.129, s * 2.193, 0.194, 0.107, 0.273)
      }
      break
    case 287: {
      const sign = group(moving, 0, 4.977, 9.8)
      sign.rotation.y = PI
      const c = r.device.stage ? amber : ion
      lettering(
        sign,
        r.device.stage ? 'Osmotic in use' : 'Osmotic available',
        0,
        0,
        0,
        7.12,
        6.553,
        '#143043',
        c,
      )
      halo(sign, 0, 0, -0.14, c, 11, 3, 0.22)
      live.push((t) => (sign.position.y = 4.957 + Math.sin(t * 1.45) * 0.18))
      for (const x of [-4.6, 4.6]) {
        for (const z of [-8, -1.62, 5.27]) cyl(p, ivory, x, 3.83, z, 0.297, 7.674)
        box(p, sage, x, 7.448, 0, 0.625, 0.712, 21.236)
      }
      for (let i = 0; i < 9; i++)
        box(p, i % 2 ? ivory : sage, 0, 7.781, -8.95 + 2.04 * i, 10.552, 0.317, 1.961)
      break
    }
    case 289:
      polychrome(p, moving, live)
      break
    case 290: {
      dock(g, r)
      const q = group(p, -9.19, 0, 0)
      q.rotation.y = PI / 2
      box(q, steel, 0, 2.493, 0, 14, 5.036, 0.537)
      if (!r.device.stage)
        for (let j = -4; j <= 4; j++) box(q, j % 2 ? brass : deep, j * 1.428, 2.44, 0.342, 0.926, 4.36, 0.312)
      break
    }
    case 291:
      umflungoo(p, moving, r, live)
      break
    case 292:
      cloister(p, r)
      trace(p, rand, id)
      break
    case 293:
      cloister(p, r)
      trace(p, rand, id)
      break
    case 294:
      atlas(g, rand)
      break
    case 295:
      trace(p, rand, id)
      cabinets(p, moving, live)
      break
    case 296:
      pool(p, 0, 0.094, 0, '#ffe5ab', 16, 16, 0.42)
      break
    case 297:
    case 300:
      garden(p, moving, r, rand, live)
      break
    case 298:
      court(p, moving, r, live)
      break
    case 299:
      ozone(p, moving, r, live)
      break
    case 301:
      blackTower(p, moving, r, live)
      break
    case 302:
      lights(p, moving, r, rand, live)
      break
    case 303:
      cloister(p, r)
      wind(p, moving, live)
      break
  }
}
