import { opening } from './gates.js'
import { marker } from './mechanisms.js'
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
  add,
} from './forms.js'
import { cardinal, directions } from './layout.js'
import { tables } from './fixtures.js'
import { frame, glass, painting, lettering, halo, pool, sensor } from './atelier.js'
const steelBlue = 0x374158,
  chrome = 0xc0d6da,
  wine = 0x59354a,
  plum = 0x994398,
  black = 0x182037
const amber = '#ffac70',
  lavender = '#cda7ff',
  sky = '#95cfff',
  rose = '#ff86ac'
function shell(p, r) {
  const id = r.id,
    mirror = id === 307,
    dance = id >= 310,
    low = id === 304 || id === 306
  const accent = [sky, sky, amber, '#c1f6ff', lavender, rose, amber, sky, lavender][id - 304]
  const dark = mirror ? steel : low ? wine : black
  const body = mirror ? chrome : id === 306 ? 0xb25d4e : steelBlue
  const h = low ? 5.85 : 8.87
  box(p, dark, 0, h + 0.16, 0, 22.8, 0.54, 22.8)
  box(p, body, 0, 0.012, 0, 22, 0.09, 22)
  // A glazed district with different silhouettes, seen along the shared
  // axes. A sealed grinfrazzitz closes both sides of its two actual doors.
  for (const d of directions) {
    const q = group(p)
    q.rotation.y = -cardinal[d].angle
    const gap = !!r.exits[d] || opening(id, d),
      wall = group(q, 0, 0, -10.94)
    const arch = gap ? 3.98 : 0
    const w = 11 - arch
    if (id === 304 && d === 'W') continue
    for (const s of [-1, 1]) {
      const bay = group(wall, s * (w / 2 + arch), 0, 0)
      box(bay, dark, 0, h * 0.51, 0, w, h + 0.4, 0.43)
      box(bay, body, 0, h * 0.452, 0.19, w - 0.39, h * 0.788, 0.22)
      box(bay, accent, 0, 0.46, 0.356, w - 0.28, 0.06, 0.08)
      if (dance) {
        box(bay, dark, 0, h * 0.46, 0.351, w - 0.861, h * 0.545, 0.18)
        for (let j = 0; j < 7; j++) {
          const k = group(bay, 0, h * 0.269 + 0.545 * j, 0.53)
          box(k, steel, 0, 0, 0, w - 0.88, 0.391, 0.18)
          box(k, accent, 0, 0, 0.107, w - 0.99, 0.051, 0.09)
        }
      } else if (id === 305) {
        const shutter = d === 'E' && !gap
        for (let j = 0; j < 12; j++)
          box(bay, shutter ? 0x88454a : steelBlue, 0, 1 + j * 0.49, 0.349, w - 0.735, 0.389, 0.159)
        if (shutter) lettering(bay, 'Sealed', 0, 3.32, 0.45, 3.33, 4.91, '#501427', rose)
      } else if (id === 306) {
        for (let j = 0; j < 6; j++) {
          const b = group(bay, ((j - 2.5) * (w - 0.56)) / 6, 3.17, 0.307)
          box(b, black, 0, 0, 0, (w - 0.81) / 6, 4.87, 0.066)
          box(b, brass, 0, 0, 0.09, 0.082, 4.63, 0.086)
          jewel(b, j % 2 ? amber : rose, 0, 0, 0.112, 0.309, 0.719, 0.15)
        }
      } else {
        for (let j = -2; j <= 2; j++) {
          const f = group(bay, (j * (w - 0.33)) / 5, h * 0.457, 0.361)
          box(f, mirror ? ivory : dark, 0, 0, -0.058, mirror ? 0.51 : 0.33, h * 0.762, 0.124)
          box(f, mirror ? 0x738895 : accent, 0.361, 0.07, 0, 0.12, h * 0.68, 0.079)
        }
      }
      if (gap) {
        box(wall, brass, s * 3.997, 2.67, 0.07, 0.54, 5.33, 0.97)
        box(wall, accent, s * 3.7, 2.61, 0.53, 0.091, 5.28, 0.081)
        box(wall, body, s * 3.98, 2.62, -1.2, 0.49, 5.36, 2.1)
      }
    }
    if (gap) {
      box(wall, dark, 0, (h + 5.32) / 2, 0, 8.73, h - 5.18, 0.68)
      box(wall, accent, 0, 5.289, 0.43, 8.31, 0.107, 0.13)
      box(wall, ink, 0, 5.42, -1.01, 8.26, 0.33, 2.221)
      if (r.exits[d])
        lettering(wall, d + ' · ' + r.exits[d].title, 0, 4.78, 0.573, 4.36, 6.41, '#152234', accent)
      if (id !== 304) for (const x of [-1, 1]) box(wall, accent, 2.844 * x, 0.093, 2.72, 0.093, 0.04, 9.52)
    }
  }
  for (let i = 0; i < 3; i++)
    ring(p, i === 1 ? accent : body, 0, h - 0.42 - i * 0.13, 0, 4.02 + i * 2.2, 0.112, true)
}
function roulette(p, moving, r, live) {
  const g = frame(p, r)
  cyl(g, black, 0, 0.41, 0, 1.334, 0.851, 1.135, 24)
  for (const x of [-1.2, 1.2]) box(g, brass, x, 1.42, -0.5, 0.21, 2.83, 0.2)
  const drum = group(g, 0, 2.62, 0)
  drum.rotation.x = -0.301
  for (const j of [0, 1]) ring(drum, j ? amber : brass, 0, 0, 0, 2.17 + j * 0.13, 0.063)
  const f = frame(moving, r),
    wheel = group(f, 0, 2.62, 0)
  wheel.rotation.x = -0.301
  const disc = group(wheel)
  disc.name = 'wheelDisc'
  painting(
    disc,
    0,
    0,
    0,
    4.42,
    4.42,
    768,
    768,
    (a, w, h) => {
      a.translate(w / 2, h / 2)
      for (let i = 1; i <= 36; i++) {
        a.save()
        a.rotate(((i - 1) * tau) / 36)
        a.beginPath()
        a.moveTo(0, 0)
        a.arc(0, 0, 378, -PI / 2 - PI / 36, -PI / 2 + PI / 36)
        a.closePath()
        a.fillStyle = i % 2 ? '#bf4140' : '#121a29'
        a.fill()
        a.strokeStyle = '#dcac65'
        a.lineWidth = 2
        a.stroke()
        a.fillStyle = '#fffbd0'
        a.font = 'bold 33px monospace'
        a.textBaseline = 'middle'
        a.textAlign = 'center'
        a.fillText(i.toString(), 0, -339)
        a.restore()
      }
    },
    true,
  )
  cyl(drum, black, 0, 0, -0.21, 2.2, 0.31, 2.086, 48).rotation.x = PI / 2
  ring(disc, brass, 0, 0, 0.041, 1.62, 0.067)
  ring(disc, light, 0, 0, 0.043, 1.114, 0.036)
  orb(disc, brass, 0, 0, 0, 0.653, 0.653, 0.272)
  orb(disc, ink, 0, 0, 0.179, 0.496, 0.496, 0.279)
  const n = r.device.number || 1
  const ball = group(disc)
  ball.rotation.z = (-(n - 1) * tau) / 36
  orb(ball, chrome, 0, 1.414, 0.167, 0.174)
  orb(ball, light, -0.054, 1.478, 0.307, 0.062)
  disc.rotation.z = ((n - 1) * tau) / 36
  lettering(wheel, String(n), 0, 0, 0.49, 0.616, 1, '#131f29', light, false).name = 'wheelNumber'
  jewel(drum, light, 0, 2.19, 0.112, 0.135, 0.309, 0.117)
  marker(wheel, 'wheel', null, null, [0, 0, 0.56])
  pool(g, 0, 0.115, 0.58, rose, 6, 5, 0.42)
}

function cage(g, r) {
  const lock = r.device.stage,
    c = [ion, rose, amber][lock]
  cyl(g, black, 0, 0.342, 0, 2.119, 0.673, 2.041, 24)
  polar(g, 18, (q, i) => {
    cyl(q, chrome, 0, 2.642, 1.851, 0.087, 4.08)
    box(q, c, 0, 2.649, 1.928, 0.033, 3.76, 0.056)
    orb(q, brass, 0, 4.71, 1.84, 0.139)
  })
  for (let j = 0; j < 5; j++) ring(g, j % 2 ? c : brass, 0, 0.865 + 0.896 * j, 0, 1.94, 0.105, true)
  if (lock) orb(g, glass(c, 0.21, true), 0, 2.47, 0, 1.57, 2.1, 1.57)
  box(g, ink, 0, 1.329, 1.89, 1.447, 1.477, 0.364)
  lettering(g, ['Open', 'Sealed', 'Charge'][lock], 0, 1.749, 2.1, 1.26, 3.64, '#172433', c)
  marker(sensor(g, 0, 1.15, 2.084, true, c, 0.277), 'switch', 'press', null, [0, 0, 0.251])
  pool(g, 0, 0.111, 1, c, 6, 6, 0.38)
}
function court(p, moving, r, rand, live) {
  const c = [amber, sky, lavender][r.id - 310]
  const hot = r.device.stage,
    accent = hot === 3 ? '#ffeccc' : c
  for (const s of [-1, 1]) {
    const q = group(p, s * 6.36, 0, -7.81)
    q.rotation.y = -s * 0.61
    box(q, ink, 0, 3.37, 0, 3.89, 6.72, 0.619)
    for (let j = -1; j <= 1; j++) {
      const h = j + 1 < hot ? 5.34 : 1.18
      box(q, steel, 1.03 * j, 3.411, 0.331, 0.819, 5.59, 0.174)
      box(q, accent, 1.03 * j, 0.629 + h / 2, 0.474, 0.614, h, 0.096)
      box(q, light, 1.03 * j, 0.629 + h, 0.541, 0.67, 0.118, 0.096)
      sensor(q, 1.03 * j, 6.434, 0.427, r.device.occupied?.[j + 1], ion, 0.141)
    }
  }
  const g = frame(p, r)
  cyl(g, black, 0, 0.186, 0, 1.311, 0.218, 1.303, 24)
  for (let i = 0; i < 3; i++) {
    ring(g, i < hot ? light : c, 0, 0.371 + 0.212 * i, 0, 1.09 - i * 0.24, 0.061, true)
    jewel(g, i < hot ? ion : brass, (i - 1) * 0.57, 0.791, -0.749, 0.11, 0.481, 0.11)
  }
  pool(g, 0, 0.121, 0, c, 6, 6, 0.4)
  for (const r of [2.7, 3.14, 5.21, 5.46, 7.3]) ring(p, accent, 0, 0.107, 0, r, 0.041, true)
  for (let j = 0; j < 5; j++) {
    const cluster = group(moving)
    cluster.userData.passThrough = true
    for (let n = 0; n < 19; n++) {
      const a = rand() * tau,
        dist = 3.6 + rand() * 5.73
      const q = group(cluster, 0, 1.29 + rand() * 5.2, 0)
      q.rotation.y = a
      const len = rand() * 1.05 + 0.17
      rod(q, n % 3 ? accent : light, [0, 0, dist], [0.024, 0.263, dist + len], 0.024, 0.009)
      if (n % 3 === 0) orb(q, accent, 0, 0, dist, rand() * 0.096 + 0.049)
    }
    batch(cluster, false)
    live.push((t) => {
      const f = (j * 0.217 + t * (0.47 + hot * 0.026)) % 1
      cluster.scale.set(1.281 - 0.97 * f, 1 - 0.52 * f, 1.281 - 0.97 * f)
      cluster.rotation.y = t * 0.274 + j * 1.441
    })
  }
  const spiral = group(moving, 0, 0, -6.84)
  for (let j = 0; j < 3; j++) {
    const g = group(spiral, 1.45 * (j - 1), 3.37, 0)
    const linked = r.device.lights[j]
    ring(g, linked ? light : c, 0, 0, 0, 0.599, 0.041)
    jewel(g, linked ? ion : steel, 0, 0, 0, 0.37, 0.48, 0.37)
    if (r.device.occupied?.[j]) ring(g, ion, 0, 0, 0, 0.498, 0.047)
  }
  batch(spiral, false)
  live.push((t) => (spiral.position.y = 0.318 * Math.sin(t * 1.831)))
}
export function sparkWing(p, moving, r, rand, live) {
  const k = r.id,
    g = frame(p, r)
  const walls = group(p.parent)
  shell(walls, r)
  batch(walls, false)
  walls.traverse((o) => (o.userData.indoor = true))
  if (k === 304) {
    const curtain = group(moving, -8.33, 0, 0)
    for (let i = -8; i <= 8; i++)
      box(
        curtain,
        i % 3 ? glass(sky, 0.134, true) : glass(ion, 0.256, true),
        0,
        2.811,
        i * 0.441,
        0.081,
        5.63,
        0.409,
      )
    for (const s of [-1, 1]) halo(p, -8.04, 2.42, s * 1.92, sky, 3.61, 7, 0.341)
    live.push((t) => (curtain.position.x = -8.33 + Math.sin(t * 1.043) * 0.192))
  } else if (k === 305) {
    for (let j = -5; j <= 5; j++) {
      box(p, steel, 0, 0.075, j * 1.664, 21, 0.021, 0.042)
      box(p, steel, j * 1.664, 0.079, 0, 0.039, 0.026, 21)
    }
    for (const s of [-1, 1])
      for (const z of [-1, 1]) {
        const lamp = group(p, s * 5.53, 5.67, z * 5.42)
        cyl(lamp, chrome, 0, 1.62, 0, 0.061, 3.24)
        cyl(lamp, steel, 0, 0.216, 0, 1.15, 0.431, 0.385)
        orb(lamp, light, 0, -0.039, 0, 1.06, 0.146, 1.06)
        pool(p, s * 5.53, 0.12, z * 5.42, sky, 7)
      }
  } else if (k === 306) roulette(p, moving, r, live)
  else if (k === 307) cage(g, r)
  else if (k === 308) {
    for (const [x, z] of tables) {
      const t = group(p, x, 0, z)
      box(t, plum, 0, 1.104, 0, 3.72, 0.154, 1.67)
      box(t, 0xc490d8, 0, 1.182, 0, 3.68, 0.027, 1.63)
      for (const s of [-1, 1]) {
        box(t, plum, s * 1.789, 0.914, 0, 0.155, 0.381, 1.67)
        for (const i of [-1, 1]) cyl(t, chrome, s * 1.643, 0.567, i * 0.679, 0.074, 1.108)
      }
      const lamp = group(t, 0, 4.14, 0)
      cyl(lamp, brass, 0, 2.31, 0, 0.047, 4.68)
      orb(lamp, lavender, 0, 0, 0, 0.64, 0.379, 0.64)
      ring(lamp, brass, 0, 0, 0, 0.69, 0.047, true)
      halo(lamp, 0, 0, 0, lavender, 5, 3, 0.41)
      pool(t, 0, 1.215, 0, rose, 3.28, 2.34, 0.38)
    }
  } else if (k === 309) {
    for (let j = 0; j < 31; j++) {
      const a = (j * PI) / 60
      const q = group(p, -10.44, 0.112, 10.44)
      q.rotation.y = -a
      for (const d of [7.622, 13.312]) {
        box(q, rose, 0, 0, -d, 0.336, 0.035, 0.122)
        const n = 1.1 + 0.81 * Math.cos(a * 47.1)
        box(q, j % 4 === 0 ? light : plum, 0, 6.3, -d, 0.177, n, 0.212)
      }
    }
  } else court(p, moving, r, rand, live)
}
