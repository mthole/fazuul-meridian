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
  seeded,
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
  add,
  mesh,
} from './forms.js'
import { office, pews, stationFor } from './fixtures.js'
import { frame, glass, painting, lettering, halo, pool, sensor, dock, lift, purpleDesk } from './atelier.js'
import { cardinal } from './layout.js'
const chrome = 0xb2cdd6,
  scarlet = 0xbd3036,
  gold = 0xecad54,
  deep = 0x132637,
  violet = 0x754b9e
const amber = '#ffb55f',
  sky = '#98dcff',
  pink = '#f699bd'
const palette = { red: '#ff6153', purple: '#bb8ae5', green: '#85ed94', yellow: '#ffdd59', blue: '#62adff' }

function podium(g, w = 2.4, h = 1.3, c = steel) {
  box(g, deep, 0, 0.16, 0, w + 0.19, 0.31, 1.47)
  box(g, c, 0, h / 2, 0, w, h, 1.16)
  box(g, brass, 0, h - 0.08, 0, w + 0.053, 0.133, 1.22)
  box(g, ink, 0, h * 0.42, 0.591, w * 0.7, h * 0.47, 0.086)
  for (let i = -2; i <= 2; i++) box(g, c, w * 0.112 * i, h * 0.42, 0.643, 0.076, h * 0.37, 0.046)
}
function push(g, x, y, z, c = '#538df1', r = 0.31, tone) {
  const q = group(g, x, y, z)
  for (const [dz, radius, co] of [
    [-0.08, r * 1.47, ink],
    [0.04, r * 1.25, chrome],
    [0.094, r * 1.09, deep],
  ]) {
    cyl(q, co, 0, 0, dz, radius, 0.111, radius, 24).rotation.x = PI / 2
  }
  const cap = group(q, 0, 0, 0.231)
  cyl(cap, c, 0, 0, 0, r, 0.191, r, 24).rotation.x = PI / 2
  ring(cap, '#fff2cf', 0, 0, 0.101, r * 0.81, 0.018)
  return marker(cap, 'switch', 'press', tone, [0, 0, 0.122])
}
function machinery(p, moving, r, rand, live) {
  for (const s of [-1, 1])
    for (const end of [-1, 1]) {
      const bank = group(p, s * 6.5, 0, end * 6.28)
      bank.rotation.y = s * -0.5 * PI
      box(bank, ink, 0, 0.39, 0, 5.7, 0.77, 4.23)
      for (let j = -2; j <= 2; j++) {
        const h = 1.62 + rand() * 2.81
        cyl(bank, j % 2 ? brass : steel, j, h * 0.5 + 0.72, 0, 0.44, h, 0.44)
        cyl(bank, ink, j, h + 0.84, 0, 0.43, 0.21)
        rod(bank, chrome, [j, h + 0.9, 0], [j, 5.79, -0.21], 0.223)
        rod(bank, j % 2 ? brass : steel, [j, 5.79, -0.21], [j, 5.79, 5.65], 0.224)
        orb(bank, chrome, j, 5.79, -0.21, 0.25)
        for (let i = 0; i < 4; i++)
          cyl(bank, i % 2 ? ink : sky, j, h + 0.69 - i * 0.245, 0, 0.47, i % 2 ? 0.12 : 0.039)
        for (let n = 0; n < 4; n++)
          rod(
            bank,
            n % 2 ? chrome : brass,
            [j - 0.31 + 0.21 * n, 1, 0.54],
            [j - 0.31 + 0.21 * n, 4.9, 1.43],
            0.05,
          )
      }
      box(bank, ink, 0, 1.9, 1.79, 5.62, 1.93, 0.42)
      for (let j = -11; j <= 11; j++)
        box(bank, j % 3 ? steel : sky, j * 0.234, 1.77, 2.046, 0.142, 0.6 + rand(), 0.1)
    }
  for (const x of [-0.87, 0.87]) box(p, steel, x, 5.96, 0, 0.21, 1.6, 22)
  rod(p, glass('#a8e9ff', 0.36), [0, 5.52, -11], [0, 5.52, 11], 1.46)
  rod(p, sky, [0, 5.52, -11], [0, 5.52, 11], 0.3)
  for (let j = -10; j <= 10; j += 2) ring(p, j % 4 === 0 ? brass : chrome, 0, 5.52, j, 1.49, 0.129)
  for (let j = 0; j < 4; j++) {
    const a = group(moving, 0, 5.52, 0)
    ring(a, ion, 0, 0, 0, 1.53, 0.05)
    orb(a, light, 0, -1.51, 0, 0.23)
    live.push((t) => (a.position.z = 11 - ((t * 4 + j * 5.5) % 22)))
  }
}
function nebula(p, seed) {
  const rand = seeded(seed)
  return painting(p, 0, 6, -11.62, 23.97, 13.36, 1024, 576, (a, w, h) => {
    a.fillStyle = '#080d28'
    a.fillRect(0, 0, w, h)
    a.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 149; i++) {
      const x = rand() * w,
        y = h * 0.75 - 0.32 * x + Math.sin(x * 0.009) * 41 + (rand() - 0.5) * 142
      const r = 18 + rand() * 185
      const g = a.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, i % 3 ? '#231b420d' : '#5c222207')
      g.addColorStop(1, '#00000000')
      a.fillStyle = g
      a.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let j = 0; j < 4400; j++) {
      const x = rand() * w,
        y = j % 3 === 0 ? h * 0.77 - 0.32 * x + (rand() - 0.5) * 174 : rand() * h
      a.fillStyle = ['#89f3ffa1', '#f5edce70', '#bbd9dd88', '#fffffdec'][j % 4]
      let size = 0.5 + rand() ** 5 * 2.4
      a.fillRect(x, y, size, size)
    }
  })
}
function beacon(p, c, x, y, z, size) {
  orb(p, light, x, y, z, size * 0.123)
  halo(p, x, y, z, c, size * 2.74, size * 2.74, 0.77)
  halo(p, x, y, z, c, size * 3.11, size * 0.108, 0.6)
  halo(p, x, y, z, c, size * 0.112, size * 1.91, 0.6)
}
function planetarium(p, moving, r, rand, live) {
  for (const ang of [0, PI, -PI * 0.5]) {
    const q = group(p)
    q.rotation.y = ang
    nebula(q, Math.floor(rand() * 10000))
    for (const s of [-1, 1]) {
      rod(q, brass, [s * 9.4, 0, -10.65], [s * 11.4, 12, -10.65], 0.32)
      rod(q, sky, [s * 9.17, 0, -10.32], [s * 11.17, 12, -10.32], 0.033)
    }
    for (let j = -8; j <= 8; j += 4) box(q, steel, j, 0.777, -10.43, 0.165, 1.6, 0.11)
    for (const y of [0.17, 0.75, 1.54]) box(q, y === 1.54 ? brass : steel, 0, y, -10.45, 22, 0.14, 0.18)
    if (ang === 0) continue
    const orrery = group(p)
    orrery.rotation.y = ang
    orb(orrery, ang > 0 ? 0xa687bb : 0x329da3, 2.26, 5.37, -9.96, 1.47)
    const loop = ring(orrery, light, 2.26, 5.37, -9.96, 2.82, 0.046, true)
    loop.rotation.z = 0.35
  }
  const colors = ['#ff685b', '#4493ff', '#d1adff']
  const points = [
    [-5.88, 4.11, -10.2],
    [0.3, 6.52, -10.2],
    [5.11, 3.49, -10.2],
  ]
  for (const [i, [x, y, z]] of points.entries()) {
    beacon(p, colors[i], x, y, z, 2.57)
    const q = group(moving, x, y, z)
    ring(q, colors[i], 0, 0, 0, 0.72, 0.022)
    live.push((t) => q.scale.setScalar(1 + 0.17 * Math.sin(t * 1.4 + i * 2)))
    const n = points[(i + 1) % 3]
    const dot = orb(moving, colors[i], x, y, z, 0.075)
    live.push((t) =>
      dot.position.set(x + (n[0] - x) * ((t * 0.27) % 1), y + (n[1] - y) * ((t * 0.27) % 1), z),
    )
  }
  pool(p, 0, 0.025, -8.8, '#687dff', 18, 7)
}

export function tower(p, moving, r, rand, live) {
  const id = r.id,
    g = frame(p, r)
  switch (id) {
    case 313: {
      for (const angle of [0, PI, PI / 2]) {
        const q = group(p)
        q.rotation.y = angle
        box(q, '#132c77', 0, 4.23, -11.1, 22.5, 8.65, 0.31)
        for (let i = -22; i <= 22; i++) {
          const wave = Math.sin(i * 0.32 + angle * 3)
          box(q, '#1845a2', i * 0.5, 4.54, -10.88, 0.44, 8.77, 0.08)
          box(q, '#74b8ff', i * 0.5, 3.7, -10.32, 0.051, 4.5 + wave * 1.65, 0.081)
          box(q, '#4f8af7', i * 0.5, 3.7, -10.75, 0.32, 6.55 + wave * 1.51, 0.081)
        }
        for (const y of [0.21, 7.94]) box(q, sky, 0, y, -10.62, 22.55, 0.09, 0.422)
        halo(q, 0, 3.7, -10.17, '#4264ff', 28, 11, 0.59)
      }
      cyl(p, '#d8872f', 0, -0.028, 0, 8.32, 0.088, 8.32, 48)
      for (let i = 0; i < 7; i++) ring(p, i % 2 ? light : brass, 0, 0.027, 0, 7.96 - 0.3 * i, 0.095, true)
      cyl(p, gold, 0, 0.036, 0, 5.85, 0.047, 5.85, 48)
      polar(p, 32, (q, i) => {
        box(q, i % 2 ? brass : light, 0, 0.07, 5, 0.08, 0.026, i % 4 ? 0.33 : 1.28)
      })
      const lightPool = pool(moving, 0, 0.097, 0, '#ffba37', 20, 20, 0.85)
      live.push((t) => lightPool.scale.setScalar(17 + 3.5 * Math.cos(t * 1.6)))
      break
    }
    case 314: {
      for (let s of [-1, 1]) {
        const voice = group(p, s * 5.3, 0, -8.26)
        for (let i = 0; i < 13; i++) {
          const h = 3.1 + Math.sin(i * 0.61) * 1.24 + 1.36 * (i / 13)
          cyl(voice, i % 2 ? gold : 0x924973, i * 0.361 - 2.1, h / 2, -Math.sin(i * 0.23), 0.142, h)
          orb(voice, light, i * 0.361 - 2.1, h, -Math.sin(i * 0.23), 0.146)
        }
        box(voice, 0x693459, 0.1, 0.749, 0.21, 5.71, 1.52, 1.28)
        halo(voice, 0, 3, 0, pink, 6, 7, 0.37)
      }
      for (let i = 0; i < 261; i++) {
        const x = rand() * 18 - 9,
          z = rand() * 18 - 9
        box(p, i % 2 ? 0xce7788 : 0x613154, x, 0.043, z, 0.027, 0.08 + rand() * 0.112, 0.033).rotation.z =
          0.42
      }
      for (let i = -6; i <= 6; i++) {
        const y = 5.89 + Math.sin(i * 0.641) * 0.81
        cyl(p, brass, i, 0.5 * (y + 8.38), -2, 0.018, 8.38 - y)
        gem(p, i % 3 ? amber : pink, i, y, -2, 0.251, 0.436, 0.251)
      }
      break
    }
    case 315:
      planetarium(p, moving, r, rand, live)
      break
    case 316: {
      const arch = group(p, 0, 4.84, 9.96)
      arch.rotation.y = PI
      box(arch, ink, 0, 0.04, 0, 8.73, 1.41, 0.23)
      lettering(arch, 'Metastatic control chamber', 0, 0.291, 0.13, 8.41, 11, '#9c1929', '#fff6d0')
      lettering(arch, 'Authorized personnel only', 0, -0.335, 0.13, 8.41, 17, '#531323', '#ff9673', false)
      for (const s of [-1, 1]) {
        box(arch, scarlet, s * 3.6, -2.53, 0, 0.672, 4.02, 0.331)
        const warn = halo(arch, s * 3.6, 0.0, 0.46, '#ff4329', 4.41, 4, 0.57)
        live.push((t) => warn.scale.setScalar(4 + Math.sin(t * 2.9)))
      }
      lift(g, r)
      break
    }
    case 317:
      machinery(p, moving, r, rand, live)
      break
    case 318: {
      podium(g, 3.37, 1.11)
      box(g, chrome, 0, 1.92, 0, 3.35, 1.84, 0.72)
      box(g, deep, 0, 1.92, 0.381, 3.12, 1.6, 0.19)
      for (const [i, c] of ['#57ff86', '#57abff', '#ffc343', '#ffffff'].entries()) {
        sensor(g, (i - 1.5) * 0.74, 2.32, 0.488, r.device.lights[i], c, 0.213)
        box(g, c, (i - 1.5) * 0.74, 2.693, 0.431, 0.46, 0.044, 0.177)
      }
      push(g, 0, 1.526, 0.49, '#3c8dfe', 0.313)
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) box(g, steel, 0.89 * s, 1.34 + i * 0.124, 0.497, 0.51, 0.055, 0.091)
      for (let n = 0; n < 4; n++) {
        const c = r.device.lights[n] ? ['#57ff86', '#57abff', '#ffc343', '#ffffff'][n] : 0x475765
        rod(g, c, [(n - 1.5) * 0.71, 2.41, -0.55], [(n - 1.5) * 0.71, 7.11, -0.55], 0.156)
        rod(g, c, [(n - 1.5) * 0.71, 7.11, -0.55], [(n - 1.5) * 0.71, 7.11, -2.19], 0.156)
      }
      pool(g, 0, 0.018, 1, sky, 6, 4, 0.44)
      break
    }
    case 319: {
      for (const a of [0, PI / 2, PI, -PI / 2]) {
        const q = group(p)
        q.rotation.y = a
        box(q, deep, 0, 4.89, -5.8, 12, 0.44, 0.48)
        box(q, light, 0, 4.66, -5.8, 11.52, 0.057, 0.34)
      }
      for (const [i, rad] of [1.44, 1.13, 0.92].entries())
        ring(g, i === 1 ? sky : steel, 0, 0.044, 0, rad, 0.045, true)
      for (const s of [-1, 1]) orb(g, steel, s * 0.21, 0.072, 0, 0.124, 0.04, 0.38)
      pool(g, 0, 0.118, 0, sky, 3.81)
    }
  }
}

// The control room and its neighbor use the same progress lamps. The
// switch panel is ordered independently of the order the player must infer.
function hopper(g, floor, stage, slot) {
  const y = floor ? 0.16 : 1.35
  port(g, 0, y + 1.21, 0)
  cyl(g, ink, 0, 0.092, 0, 1.36, 0.184, 1.33)
  if (!floor) {
    cyl(g, steel, 0, 0.76, 0, 0.26, 1.59, 0.23)
    for (let n = 0; n < 16; n++) cyl(g, n % 2 ? brass : deep, 0, 0.29 + n * 0.064, 0, 0.286, 0.051)
    rod(g, ink, [0, 0.478, 0], [0, 0.478, -6.41], 0.313)
    for (let i = 0; i < 7; i++) rod(g, chrome, [0, 0.48, -i - 0.31], [0, 0.48, -i - 0.19], 0.35)
  }
  cyl(g, 0x82af97, 0, y + 0.577, 0, 0.352, 1.163, 1.081, 32)
  cyl(g, ink, 0, y + 1.162, 0, 1.083, 0.027, 1.083, 32)
  ring(g, chrome, 0, y + 1.186, 0, 1.077, 0.092, true)
  ring(g, ion, 0, y + 1.191, 0, 0.974, 0.028, true)
  if (floor) {
    const c = stage === 4 ? ion : sky
    for (let j = 0; j < 3; j++) ring(g, c, 0, y + 1.207 + j * 0.023, 0, 0.369 + j * 0.21, 0.023, true)
    cyl(g, glass(c, 0.23, true), 0, y + 1.33, 0, 0.831, 0.242, 0.797, 24)
    halo(g, 0, 1.33, 0, c, 3.04, 1.48)
    for (let i = 0; i < 4; i++) sensor(g, (i - 1.5) * 0.377, 1.14, 0.975, i < stage, c, 0.128)
  } else if (slot != null) {
    const c = ['#428aff', '#ff635d', '#e093ff'][slot - 128]
    ring(g, c, 0, y + 1.267, 0, 0.62, 0.135, true)
    halo(g, 0, y + 1.3, 0, c, 3, 2)
  }
  pool(g, 0, 0.023, 0, ion, 5.11, 5.11, 0.17)
}
function globes(p, moving, r, rand, live) {
  const path = []
  for (const [i, [name, c]] of Object.entries(palette).entries()) {
    const lowered = r.device.globes?.includes(name)
    const x = (i - 2) * 3.82,
      y = (lowered ? 3.04 : 4.88) + 0.28 * Math.cos(i * 1.62),
      z = -4.08 + Math.cos(i * 2.7) * 0.51
    path.push([x, y, z])
    const a = group(moving, x, y, z)
    rod(p, chrome, [x, y, z], [x, 8.37, z], 0.163)
    rod(p, c, [x + 0.131, y, z], [x + 0.131, 8.36, z], 0.063)
    cyl(p, brass, x, y + 1.28, z, 0.362, 0.31, 0.45)
    orb(p, glass(c, 0.29, true), x, y, z, 1.34)
    ring(p, c, x, y, z, 1.337, 0.031)
    ring(p, lowered ? light : brass, x, y, z, 1.34, 0.067, true)
    for (let j = 0; j < 3; j++) {
      const s = group(a)
      s.rotation.y = (j * tau) / 3
      const o = orb(s, j === 0 ? c : j === 1 ? 0xe1dff1 : 0x98aadd, 0.391, 0, 0, 0.316, 1.061, 0.477)
      o.rotation.x = 0.42
      const l = ring(s, c, 0, 0, 0, 0.961, 0.04)
      l.rotation.x = 1.1
    }
    for (let k = 0; k < 8; k++)
      jewel(a, '#ffffde', rand() * 1.26 - 0.61, rand() * 1.2 - 0.58, rand() * 1.38 - 0.69, 0.04, 0.084, 0.052)
    batch(a, false)
    halo(p, x, y, z, c, 5.84, 5.84, lowered ? 0.63 : 0.31)
    pool(p, x, 0.018, z, c, 6, 6, lowered ? 0.61 : 0.32)
    live.push((t) => {
      a.rotation.y = t * (0.61 + 0.094 * i)
      a.rotation.z = 0.44 * Math.sin(t + i)
    })
  }
  for (let j = 0; j < 4; j++) {
    const spark = group(moving)
    const [x, y, z] = path[j],
      [X, Y, Z] = path[j + 1]
    let b = [x, y, z]
    for (let n = 1; n <= 9; n++) {
      const t = n / 9,
        end = [
          x + (X - x) * t,
          y + (Y - y) * t + (rand() - 0.5) * 0.55,
          z + (Z - z) * t + (rand() - 0.5) * 0.28,
        ]
      rod(spark, n % 2 ? ion : light, b, end, 0.028)
      b = end
    }
    batch(spark, false)
    live.push((t) => (spark.visible = r.device.stage < 5 && Math.sin(t * 2.18 + j * 4.36) > 0.77))
  }
}
function granfalloon(g) {
  port(g, 0, 1.84, 1.033)
  for (let k = -3; k <= 2; k++) {
    const panel = group(g, k * 1.88, 0, -0.938)
    const h = 4.92 + Math.sin(k * 1.93) * 0.68
    box(panel, 0x9f7640, 0, h / 2, 0, 1.57, h, 2.51)
    for (const s of [-1, 1]) box(panel, 0xd5a555, 0.671 * s, h / 2, 1.19, 0.21, h, 0.46)
    for (let j = 0; j < 9; j++)
      box(panel, j === 4 ? amber : ink, 0, 0.614 + j * 0.341, 1.25, 1.02, 0.09, 0.12)
    for (const y of [1.22, 2.68, 3.26]) rod(panel, deep, [-1.42, y, 0.47], [1.42, y, 0.47], 0.32)
  }
  box(g, ink, 0, 1.85, 0.489, 3.41, 1.3, 0.67)
  box(g, brass, 0, 1.8, 0.888, 2.98, 0.637, 0.19)
  box(g, deep, 0, 1.84, 1, 2.58, 0.287, 0.043)
  box(g, amber, 0, 1.67, 1.011, 2.63, 0.042, 0.052)
  const dish = group(g, 0, 3.94, 1.742)
  dish.rotation.x = 0.82
  rod(g, steel, [0, 3.94, 0.03], [0, 3.94, 1.76], 0.232)
  cyl(dish, brass, 0, 0, 0, 0.51, 0.86, 1.3, 32).rotation.x = PI / 2
  ring(dish, light, 0, 0, 0.431, 1.31, 0.074)
  orb(dish, steel, 0, 0, 0.412, 1.138, 1.14, 0.047)
  orb(dish, light, 0, 0, 0.639, 0.334)
  rod(g, glass('#ffed99', 0.132, true), [0, 3.46, 2.24], [0, 0.089, 4.59], 0.099, 0.815, 24)
  pool(g, 0, 0.074, 4.59, light, 2.95)
  ring(g, light, 0, 0.061, 4.59, 0.79, 0.041, true)
}

function ribbenfratz(g) {
  port(g, 0, 2.77, 1.68)
  for (let i = -1; i <= 1; i++) {
    const x = i * 1.21
    rod(g, chrome, [x, 0.1, 0], [x, 3, 0], 0.372)
    for (let j = 0; j < 4; j++) cyl(g, j % 2 ? ink : brass, x, 0.49 + j * 0.391, 0, 0.432, 0.108)
    rod(g, steel, [0, 3.52 + i * 0.763, 0], [-14.26, 3.52 + i * 0.763, 0], 0.214)
    rod(g, '#ff967a', [0, 3.52 + i * 0.763, 0.18], [-14.26, 3.52 + i * 0.763, 0.18], 0.047)
    for (let j = 0; j < 5; j++)
      cyl(g, brass, -3.51 - 2.51 * j, 3.52 + i * 0.763, 0, 0.297, 0.201).rotation.z = PI / 2
  }
  box(g, scarlet, 0, 3.61, 0, 4.19, 3.96, 2.59)
  box(g, 0xe74c43, 0, 3.63, 1.32, 3.71, 3.49, 0.127)
  for (const s of [-1, 1]) for (const z of [-1, 1]) orb(g, brass, s * 1.639, 3.63 + z * 1.46, 1.41, 0.114)
  for (const [i, m] of [0xb32d2e, brass, ink].entries())
    box(g, m, 0, 2.77, 1.45 + 0.069 * i, 3 - 0.19 * i, 0.738 - 0.244 * i, 0.16)
  for (let i = 0; i < 3; i++) sensor(g, (i - 1) * 0.69, 4.298, 1.46, true, i === 1 ? amber : light)
}
function sculpture(p, moving, live, y, flat) {
  const base = group(moving, 0, y, 0)
  for (let i = 0; i < 5; i++) {
    const wave = group(base)
    wave.rotation.y = (i * tau) / 5
    const c = [sky, '#ff826c', '#ffd256', '#c384f5', ion][i]
    const arc = ring(wave, c, 0, 0, 0, flat ? 3.66 : 3.07, 0.063)
    arc.rotation.x = flat ? 1.64 : 0.46
    arc.rotation.z = flat ? 0.114 : 0.17
    arc.scale.y *= 0.42
    for (let j = 0; j < 14; j++) {
      const a = (j / 14) * tau
      const u = Math.cos(a) * 3.07,
        v = Math.sin(a) * 1.29
      jewel(wave, j % 4 === 0 ? light : c, u, flat ? 0.134 : v, flat ? v : v * 0.51, 0.108, 0.243, 0.091)
    }
    if (flat) {
      const reflection = group(moving, 0, 0.102, 0)
      const accent = ring(reflection, glass(c, 0.279, true), 0, 0, 0, 3.66, 0.051)
      accent.rotation.x = PI / 2
      accent.scale.y *= 0.42
      live.push((t) => (reflection.rotation.y = 0.54 * t + (i * tau) / 5))
    }
    batch(wave, false)
    live.push((t) => {
      wave.rotation.z = (flat ? 0.041 : 0.36) * Math.sin(t * 0.86 + i * 2.22)
      wave.rotation.x = (flat ? 0.05 : 0.51) * Math.cos(t * 0.97 + i)
    })
  }
  halo(base, 0, 0, 0, pink, 7.4, 4.84, 0.33)
  pool(p, 0, 0.025, 0, '#e795ff', 10, 10, 0.36)
  live.push((t) => {
    base.rotation.y = 0.54 * t
    if (!flat) base.position.y = y + 0.48 * Math.sin(t * 0.746)
  })
}
export function lab(p, moving, r, rand, live) {
  const id = r.id,
    g = frame(p, r)
  const d = r.device
  switch (id) {
    case 320:
      hopper(g, false, d.stage, d.slot)
      break
    case 321: {
      podium(g, 3.3, 0.964, 0xab7039)
      box(g, brass, 0, 1.88, 0, 3.29, 1.97, 0.752)
      box(g, deep, 0, 1.946, 0.389, 3.06, 1.705, 0.201)
      for (const x of [-0.594, 0.594])
        sensor(
          g,
          x,
          2.347,
          0.53,
          d.active || (x < 0 ? d.stage > 0 : d.stage === 5),
          x < 0 ? ion : amber,
          0.26,
        )
      const relay = push(g, 0, 1.586, 0.558, '#b94a3c', 0.347)
      lettering(relay, 'S', 0, 0.005, 0.107, 0.379, 1, '#b94a3c', '#ffffdc', false)
      for (let j = 0; j < 5; j++)
        box(g, j < d.stage ? light : steel, (j - 2) * 0.246, 0.7, 0.675, 0.167, 0.088, 0.07)
      for (const s of [-1, 1]) rod(g, gold, [1.771 * s, 0.16, -0.6], [1.771 * s, 4.84, -1.3], 0.108)
      pool(g, 0, 0.029, 0, amber, 5, 6, 0.41)
      break
    }
    case 322: {
      box(g, steel, 0, 2.54, -0.974, 3.21, 5.15, 1.78)
      box(g, deep, 0, 2.4, 0, 1.68, 4.76, 0.22)
      for (const s of [-1, 1]) {
        for (let j = 0; j < 5; j++) box(g, chrome, 1.065 * s, 1.086 + j * 0.72, 0.009, 0.316, 0.52, 0.23)
        box(g, sky, 0.809 * s, 2.53, 0.142, 0.04, 4.38, 0.067)
      }
      for (const [i, c] of ['#528eff', '#ff523e', '#37d785', '#fbd23e', '#bf7df1'].entries()) {
        const y = 4.02 - i * 0.786,
          q = group(g, 0, y, 0.21)
        q.scale.set(1.39, 0.91, 1)
        push(q, 0, 0, 0, c, 0.309, ['blue', 'red', 'green', 'yellow', 'purple'][i])
        halo(q, 0, 0, 0.32, c, 1.34, 1.18, 0.32)
        pool(g, 0, 0.048, i * 0.75, c, 2, 2.21, 0.14)
      }
      break
    }
    case 323:
      globes(p, moving, r, rand, live)
      break
    case 324: {
      box(g, gold, 0, 0.72, 0, 5.04, 1.42, 1.92)
      box(g, 0xffdd8e, 0, 1.46, 0, 5.08, 0.137, 1.98)
      box(g, light, 0, 1.336, 0.971, 5, 0.037, 0.025)
      pool(g, 0, 0.046, 0, amber, 10, 6, 0.38)
      for (let i = -3; i <= 3; i++) {
        cyl(g, i === 0 ? light : brass, i * 0.575, 5.92, -0.41, 0.086, 5.1 - Math.abs(i) * 0.477)
        jewel(g, light, i * 0.575, 3.486 + Math.abs(i) * 0.244, -0.41, 0.182, 0.374, 0.149)
      }
      break
    }
    case 329:
      sculpture(p, moving, live, 3.88, false)
      break
    case 330:
      dock(g, r)
      if (d.stage) opening(p, 'E')
      break
    case 331:
      granfalloon(g)
      break
    case 332:
      projection(p, moving, r, rand, live)
      break
    case 333:
      ribbenfratz(g)
      break
  }
}
function opening(p, d) {
  const q = group(p)
  q.rotation.y = -cardinal[d].angle
  // Only the moving iris is a doorway. A second oval on the back wall
  // looked like another exit when seen at an angle.
  box(q, 0x301e48, 0, 2.66, -10.77, 7.05, 5.66, 0.22)
  for (const side of [-1, 1]) {
    box(q, 0x603c74, side * 2.57, 2.61, -10.47, 0.72, 5.22, 0.48)
    box(q, brass, side * 2.38, 2.56, -10.14, 0.12, 4.98, 0.22)
    for (let j = 0; j < 5; j++)
      box(q, j === 2 ? ion : pink, side * 2.6, 1.18 + j * 0.56, -10.19, 0.14, 0.21, 0.06)
  }
  pool(q, 0, 0.029, -9.2, pink, 5.7, 4.7, 0.33)
}

function projection(p, moving, r, rand, live) {
  for (const [x, z] of pews) {
    const g = group(p, x, 0, z)
    for (const u of [-1.93, 1.93]) box(g, 0x5d417a, u, 0.328, 0, 0.28, 0.657, 1.12)
    box(g, 0xa376b6, 0, 0.645, 0, 5.31, 0.23, 1.08)
    box(g, violet, 0, 1.12, 0.408, 5.29, 1.09, 0.239)
    box(g, brass, 0, 1.66, 0.41, 5.36, 0.097, 0.25)
  }
  const play = r.device.frame
  box(p, 0x1b1831, 0, 6, -11.65, 23.6, 13.4, 0.61)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const height = 10.6 - j * 1.174
      cyl(p, violet, side * (7.53 + j * 0.68), height * 0.5, -10.33 + j * 0.28, 0.43, height)
      cyl(p, brass, side * (7.53 + j * 0.68), height - 0.081, -10.33 + j * 0.28, 0.47, 0.311)
      orb(p, amber, side * (7.53 + j * 0.68), height + 0.33, -10.33 + j * 0.28, 0.295)
    }
    rod(p, light, [7.09 * side, 1.56, -10.51], [7.09 * side, 9.56, -10.51], 0.067)
    halo(p, side * 8, 3, -8.66, pink, 6, 5)
  }
  for (const h of [1.46, 9.61]) box(p, brass, 0, h, -10.41, 14.37, 0.26, 0.27)
  if (play) reel(p, moving, play, rand, live)
  else {
    box(p, '#515170', 0, 5.48, -11.23, 14.29, 8.1, 0.16)
    for (let j = 0; j < 7; j++) {
      const gas = halo(
        moving,
        0,
        3.38 + rand() * 3.52,
        -10.92,
        j % 2 ? '#7376a1' : '#cd8caf',
        9.67,
        4.79,
        0.43,
      )
      live.push((t) => (gas.position.x = Math.sin(t * 0.17 + j * 2.1) * 3.25))
    }
  }
  for (let j = -4; j <= 4; j++) {
    const h = 10.88 - Math.abs(j) * 0.49
    rod(p, brass, [j * 1.53, h, -4], [j * 1.53, 12.62, -4], 0.086)
    jewel(p, play ? sky : amber, j * 1.53, h, -4, 0.31, 0.89, 0.31)
  }
  pool(p, 0, 0.03, -8.21, play ? sky : pink, 16, 9, 0.37)
}

// Little dioramas behind the mist. Scene numbers are the source's four
// consecutive frames per reel. No titles or answers arrive before showtime.
function reel(p, moving, n, rand, live) {
  const set = n < 840 ? 0 : n < 845 ? 1 : 2,
    beat = n - [835, 840, 845][set]
  const back = group(p, 0, 1.56, -11.05)
  box(back, ['#0a3a51', '#452045', '#582244'][set], 0, 3.9, 0, 14.24, 8.01, 0.17)
  box(back, ['#354961', '#cf6746', '#583d58'][set], 0, 0.43, 0.41, 14.19, 0.871, 0.81)
  const front = group(moving, 0, 1.56, -9.91)
  function alien(x, size, s) {
    const f = group(front, x, 0.74, 0)
    f.scale.setScalar(size)
    const c = s === 1 ? 0xc76ca2 : 0x56a684
    orb(f, c, 0, 1.99, 0, 0.849, 1.027, 0.557)
    for (const e of [-1, 1]) {
      orb(f, '#ffe7ae', e * 0.281, 2.31, 0.422, 0.21, 0.286, 0.189)
      orb(f, ink, e * 0.281 - s * 0.076, 2.29, 0.609, 0.085)
      for (const j of [1, 2]) {
        const a = j === 2 ? 0.846 : 0.363
        rod(f, c, [e * 0.192, 1.81, 0.026], [e * a, 0.51, 0.08], 0.251, 0.175)
        rod(f, c, [e * a, 0.51, 0.08], [e * a * 1.29, 0.081, 0.356], 0.173, 0.051)
      }
    }
    rod(f, c, [0, 1.73, 0.35], [-s * 1.36, 1.41, 0.49], 0.227, 0.104)
    rod(f, c, [-s * 1.36, 1.41, 0.49], [-s * 1.81, 2.269, 0.52], 0.11, 0.049)
    batch(f, false)
    live.push((t) => {
      f.position.y = 0.74 + Math.sin(1.79 * t + x) * 0.136
      f.rotation.z = 0.082 * Math.sin(2 * t + x)
    })
    return f
  }
  if (set === 0) {
    for (let i = -5; i <= 5; i++) {
      box(back, steel, i, 4, 0.23, 0.52, 7, 0.21)
      for (let j = 0; j < 3; j++) box(back, sky, i, 4.8 + j * 0.536, 0.39, 0.36, 0.078, 0.05)
    }
    alien(-2.93, 1.17, -1)
    alien(3.04, 1.1, 1)
    if (beat >= 2) alien(1.35, 0.71, 1)
    const part = group(front, 0, 2.98, 0.93)
    orb(part, brass, 0, 0, 0, 0.574)
    for (let i = 0; i <= beat; i++)
      ring(part, i % 2 === 0 ? light : ion, 0, i * 0.09, 0, 0.782 + 0.09 * i, 0.081).rotation.x = i * 1.821
    live.push((t) => (part.rotation.y = t * 1.37))
    lettering(back, ['Assembly', 'Wongum', 'Quahog', 'Greeb'][beat], 0, 6.97, 0.64, 7.2, 5.08)
  } else if (set === 1) {
    orb(back, beat === 2 ? sky : amber, 3.22, 5.51, 0.146, 1.36, 1.36, 0.165)
    for (let j = 0; j < 6; j++)
      orb(
        back,
        j % 2 ? 0xd18847 : 0xc6573c,
        j * 1.86 - 4.71,
        1.149,
        0.27 + j * 0.075,
        2.41,
        rand() * 1.023 + 0.91,
        0.121,
      )
    for (let i = -3; i <= 3; i++) {
      const y = 1.43 + rand() * 2.84
      box(
        back,
        beat === 2 ? ink : bone,
        i * 1.69,
        1.41 + y / 2,
        1.06,
        beat === 2 ? 0.67 : 0.953,
        y,
        0.45,
      ).rotation.z = beat === 2 ? rand() * 0.43 - 0.187 : 0
      if (beat !== 2) orb(back, brass, 1.69 * i, 1.39 + y, 1.06, 0.483, 0.417, 0.486)
    }
    for (let j = 0; j < 4; j++) {
      const a = orb(front, light, 0, 4 + j * 0.57, 0, 0.047)
      live.push((t) => (a.position.x = ((t * 1.73 + j * 2.81) % 12) - 6))
    }
  } else {
    for (let i = -7; i <= 7; i++) box(back, 0x8d5451, i, 3.22, 0.201, 0.92, 6.67, 0.19)
    for (const s of [-1, 1]) orb(back, light, s * 4.9, 5.26, 0.53, 0.414)
    const f = alien(beat === 2 ? -4.24 : -2.63, 1.11, -1)
    alien(2.72, 1.22, 1)
    if (beat === 2)
      live.push((t) => {
        f.rotation.z = PI * 0.81 + 0.091 * Math.cos(t)
        f.position.y = 4.33
      })
    cyl(front, steel, 0, 1.71, 0, 0.214, 2.41)
    cyl(front, 0xc88765, 0, 2.49, 0, 1.99, 0.291)
    if (beat === 2) rod(front, amber, [-3.56, 2.74, 0.739], [0.678, 3.43, 0.719], 0.056)
  }
}

function conduit(g) {
  const c = '#ff9149'
  orb(g, violet, -0.31, 1.6, -0.41, 1.366, 1.42, 1.201)
  cyl(g, steel, -0.33, 1.43, 0.491, 0.93, 0.53, 0.929).rotation.x = PI / 2
  for (const [j, col] of [brass, ink, c, deep].entries())
    cyl(g, col, -0.33, 1.43, 0.749 + j * 0.071, 0.97 - 0.092 * j, 0.081, 0.97 - 0.092 * j).rotation.x = PI / 2
  halo(g, -0.32, 1.46, 1.06, c, 5.37, 4.66, 0.37)
  push(g, 1.13, 1.64, 0.163, c, 0.217)
  rod(g, brass, [1.13, 0.166, 0], [1.13, 3.44, 0], 0.182)
  for (let j = 0; j < 3; j++) {
    const x = 0.05 + 0.56 * j,
      y = 3.67 + Math.cos(j * 2) * 0.43
    ring(g, steel, x, y, -0.171, 0.413, 0.093)
    rod(g, c, [x, y, -0.17], [x - 1.32, 5.92, -0.91], 0.032)
    orb(g, light, x, y, -0.094, 0.135)
  }
  for (let i = -1; i <= 1; i++) rod(g, steel, [i * 0.39 - 1, 2.43, -0.63], [i * 0.39 - 1, 7.91, -0.63], 0.172)
  pool(g, 0, 0.03, 0.39, c, 9, 6, 0.58)
  ring(g, c, -0.33, 1.43, 1.057, 0.726, 0.029)
}
function charge(p, moving, r, rand, live) {
  const phase = r.device.stage
  const c = r.device.active ? ion : sky
  for (const side of [-1, 1])
    for (const end of [-1, 1]) {
      const g = group(p, side * 6.46, 2.58, end * 6.91)
      const k = (side === 1 ? 2 : 0) + (end === 1 ? 1 : 0)
      const on = k < phase || r.device.active
      rod(g, on ? ion : 0x78b7c4, [-3.773, 0, 0], [3.773, 0, 0], 0.54, 0.54, 10)
      const curve = new T.CatmullRomCurve3(
        Array.from(
          { length: 181 },
          (_, j) =>
            new T.Vector3(
              -3.21 + (6.42 * j) / 180,
              Math.cos((j * PI) / 9) * 2.03,
              Math.sin((j * PI) / 9) * 2.03,
            ),
        ),
      )
      const helix = mesh(
        g,
        new T.TubeGeometry(curve, 240, 0.196, 8, false),
        new T.MeshStandardMaterial({
          color: on ? 0x91ffec : 0x81c1de,
          emissive: on ? 0x3fbeb2 : 0x225478,
          roughness: 0.21,
        }),
        0,
        0,
        0,
      )
      helix.userData.solo = true
      for (let j = 0; j < 3; j++)
        ring(g, on ? light : sky, -2.3 + 2.3 * j, 0, 0, 2.28, 0.027).rotation.y = PI / 2
      for (const s of [-1, 1]) {
        const q = group(g, s * 3.25, 0, 0)
        q.rotation.y = PI / 2
        for (const n of [-1, 1]) box(q, steel, n * 1.49, -1.19, 0, 0.631, 2.74, 0.53)
        ring(q, brass, 0, 0, 0, 2.267, 0.215)
        ring(q, on ? ion : sky, 0, 0, 0, 2.085, 0.052)
        cyl(q, ink, 0, 0, 0.08, 0.871, 0.51, 0.871).rotation.x = PI / 2
        orb(q, on ? light : c, 0, 0, 0, 0.653, 0.653, 0.691)
      }
      box(g, deep, 0, -2.26, 0, 7.08, 0.637, 4.41)
      box(g, on ? light : brass, 0, -2.04, -end * 2.21, 6.93, 0.093, 0.16)
      pool(g, 0, -2.53, -end * 2.23, c, 12, 4.15, on ? 0.67 : 0.23)
      if (on) {
        const spark = group(moving, side * 6.46, 2.58, end * 6.91)
        const dot = ring(spark, light, 0, 0, 0, 2.251, 0.09)
        dot.rotation.y = PI / 2
        halo(spark, 0, 0, 0, c, 6)
        live.push((t) => (spark.position.x = side * 6.46 + Math.sin(t * 1.43 + k) * 3.11))
      }
    }
}

function fog(p, moving, r, rand, live) {
  const wall = r.id === 349,
    limbo = r.id === 334
  const c = limbo ? '#bdd8fa' : '#e6faff'
  const gas = group(moving)
  for (let i = 0; i < (wall ? 8 : 21); i++) {
    const dist = wall ? 10.52 : 11.69
    const a = i * 2.4
    const x = wall ? -9.98 + rand() * 4 : Math.sin(a) * dist,
      z = wall ? (rand() - 0.5) * 6 : Math.cos(a) * dist
    const o = halo(
      gas,
      x,
      0.58 + rand() * 4.88,
      z,
      c,
      wall ? 8 : 16,
      wall ? 4.5 : 11,
      limbo ? 0.26 : wall ? 0.24 : 0.31,
      true,
    )
    live.push((t) => {
      o.position.x = x + Math.sin(t * 0.214 + i) * 1.78
      o.position.z = z + Math.cos(t * 0.31 + i) * 1.53
    })
  }
  const cloud = group(moving)
  cloud.userData.passThrough = true
  for (let i = 0; i < 110; i++)
    jewel(
      cloud,
      i % 3 === 1 ? light : sky,
      (rand() - 0.5) * 16,
      rand() * 6.86,
      (rand() - 0.5) * 16,
      0.021,
      0.056,
      0.021,
    )
  batch(cloud, false)
  live.push((t) => {
    cloud.position.y = 0.38 * Math.cos(t * 0.417)
    cloud.rotation.y = t * 0.056
  })
}
function bubbleRoom(p, moving, r, rand, live) {
  // Keep their individual phase offsets while the whole school drifts toward
  // the nearest visitor. All the soft bodies share the translucent material.
  const swarm = group(moving)
  swarm.userData.passThrough = true
  for (let i = 0; i < 17; i++) {
    const s = 0.18 + rand() * 0.481,
      a = 2.4 * i
    const q = group(swarm, 0, 0, 0)
    q.scale.setScalar(s)
    orb(q, glass('#ffc269', 0.31, true), 0, 0, 0, 1, 0.94, 1)
    ring(q, '#ffb887', 0, 0, 0, 0.938, 0.031)
    orb(q, light, -0.42, 0.46, 0.747, 0.094, 0.189, 0.073)
    gem(q, '#f69f5b', 0, -0.17, 0, 0.188, 0.24, 0.188)
    const h = 0.78 + rand() * 3.8
    live.push((t, x, z, local) => {
      const dx = local ? x * 0.61 : 0,
        dz = local ? z * 0.61 : 0
      const n = local ? 2.73 : 4.42
      q.position.set(
        dx + Math.sin(a + t * 0.139) * (n + Math.sin(t * 0.44 + a)),
        h + 0.4 * Math.cos(t * 0.79 + i),
        dz + Math.cos(a + t * 0.139) * (n + 0.54 * Math.sin(t * 0.72 + i)),
      )
    })
  }
}
function pod(p, moving, r, live) {
  const door = Object.keys(r.exits)[0]
  const az = cardinal[door]?.angle ?? PI
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    const q = group(p)
    q.rotation.y = -a
    const walk = Math.cos(a - az) > 0.942
    const c = i % 2 ? 0x54428b : 0x783c89
    if (!walk) box(q, c, 0, 2.49, -10.84, 3.11, 5.56, 0.5)
    for (let j = 0; j < 5; j++) {
      const v = group(q, 0, 5.08, -10.73)
      v.rotation.x = (j * PI) / 10
      const y = 2.57 * j
      box(v, j % 2 ? 0x452869 : c, 0, y + 0.92, 0, 3.08, 3.92, 0.39)
    }
    rod(q, i % 2 ? pink : '#a377ed', [1.436, 5.18, -10.59], [0.07, 10.47, -0.32], 0.044)
    if (walk) continue
    for (const y of [0.41, 1.15, 4.13]) box(q, '#ae69be', 0, y, -10.5, 2.86, 0.078, 0.124)
  }
  const entry = group(p)
  entry.rotation.y = -az
  opening(p, door)
  lettering(entry, door + ' · ' + r.exits[door].title, 0, 5.23, -9.79, 4.66, 6.33)
  const curtain = group(moving)
  // The pulsing wall lights stop at the open hatch.
  const band = new T.TorusGeometry(9.86, 0.029, 7, 68, tau - 0.57)
  curtain.userData.release = () => band.dispose()
  curtain.rotation.y = -az
  for (const y of [1, 3.9, 4.16, 4.42]) {
    const arc = mesh(curtain, band, pink, 0, y, 0)
    arc.rotation.set(PI / 2, 0, -PI / 2 + 0.285)
  }
  ring(curtain, pink, 0, 6.42, 0, 7.31, 0.029, true)
  batch(curtain, false)
  live.push((t) => curtain.scale.setScalar(0.987 + Math.sin(t * 1.41) * 0.022))
  for (let j = 0; j < 6; j++) {
    const a = (j * tau) / 6
    // Keep the glow on the shell. A billboard at the camera's shoulder
    // could cover the whole view as the passenger turned around.
    if (Math.cos(a + az) < -0.92) continue
    const o = pool(moving, Math.sin(a) * 10.16, 3, Math.cos(a) * 10.16, '#bf68ff', 8, 8, 0.53)
    o.rotation.set(0, a + PI, 0)
    live.push((t) => o.scale.setScalar(7.24 + 1.82 * Math.cos(t * 1.34 + j)))
  }
  const g = frame(p, r)
  box(g, violet, 0, 2.38, -0.69, 3.65, 5.01, 1.724)
  box(g, 0xbf739e, 0, 1.99, 0.26, 2.41, 2.41, 0.246)
  port(g, 0, 2.04, 0.51)
  orb(g, ink, 0, 2.04, 0.355, 0.67, 0.97, 0.128)
  ring(g, light, 0, 2.04, 0.419, 0.689, 0.049).scale.y *= 1.42
  halo(g, 0, 2.04, 0.448, pink, 4, 4, 0.33)
  for (let i = -2; i <= 2; i++) ring(p, i === 0 ? pink : brass, 0, 0.051, 0, 5.43 + 0.251 * i, 0.06, true)
}

function consoleRoom(g, moving, r, live) {
  podium(g, 2.01, 1.09)
  box(g, 0x657680, 0, 1.862, 0, 2.092, 1.7, 0.72)
  box(g, ink, 0, 1.914, 0.44, 1.845, 1.436, 0.161)
  const c = r.device.active ? '#82f5b3' : sky
  sensor(g, 0, 2.21, 0.54, r.device.active || r.device.stage === 4, c, 0.241)
  push(g, -0.531, 1.51, 0.56, '#ca3f24', 0.189)
  lettering(g, 'Start', 0.316, 1.594, 0.559, 0.84, 2.97, '#2b3943', '#f2d196', false)
  for (const s of [-1, 1]) {
    const panel = group(g, s * 2.67, 1.66, -0.14)
    panel.rotation.y = -s * 0.279
    box(panel, steel, 0, 0, 0, 2.83, 3.32, 0.63)
    box(panel, deep, 0, 0, 0.286, 2.461, 2.96, 0.158)
    for (const x of [-0.72, 0, 0.72]) {
      ring(panel, brass, x, 0.64, 0.41, 0.31, 0.052)
      cyl(panel, ivory, x, 0.64, 0.411, 0.29, 0.102).rotation.x = PI / 2
      rod(panel, scarlet, [x, 0.64, 0.488], [x + 0.13, 0.84, 0.488], 0.021)
      for (let j = 0; j < 5; j++)
        box(panel, j === 1 ? c : 0x455364, x, -0.31 - j * 0.174, 0.411, 0.52, 0.09, 0.162)
    }
  }
}
function trail(p, id, rand) {
  const horiz = id === 335
  for (let i = 0; i < 57; i++) {
    const k = rand() * 19 - 9.5,
      u = rand() * 4.85 - 2.42
    gem(
      p,
      rand() < 0.5 ? 0x735039 : 0x805839,
      horiz ? k : u,
      0.011,
      horiz ? u : k,
      0.178 + rand() * 0.36,
      0.017,
      0.092 + rand() * 0.288,
    )
  }
}
export function works(p, moving, r, rand, live) {
  const id = r.id,
    g = frame(p, r)
  switch (id) {
    case 335:
    case 340:
      trail(p, id, rand)
      break
    case 336:
      if (r.device.stage) conduit(g)
      else {
        orb(g, 0x0a1015, -0.31, 1.57, -0.39, 1.34, 1.39, 1.191)
        cyl(g, deep, -0.33, 1.43, 0.491, 0.963, 0.72).rotation.x = PI / 2
      }
      {
        // A single lit toggle is visible before the chute is powered.
        const on = r.device.stage
        const post = group(g, 0.534, 0, 0.972)
        box(post, steel, 0.474, 1.49, -0.09, 1.162, 3.01, 0.498)
        box(post, ink, 0.474, 1.762, 0.216, 0.948, 1.517, 0.177)
        box(post, brass, 0.474, 1.726, 0.337, 0.63, 1.268, 0.151)
        box(post, deep, 0.474, 1.726, 0.43, 0.491, 1.093, 0.056)
        marker(
          box(post, on ? ion : light, 0.474, on ? 2.012 : 1.414, 0.523, 0.58, 0.296, 0.261),
          'switch',
          on ? 'raise' : 'lower',
        )
        sensor(post, 0.474, 2.721, 0.196, true, on ? ion : amber, 0.128)
        const signal = halo(post, 0.474, 1.826, 0.641, on ? ion : amber, 2.43, 3.59, on ? 0.37 : 0.84)
        if (!on) {
          signal.material = signal.material.clone()
          signal.material.fog = false
          signal.userData.release = () => signal.material.dispose()
          const diode = new T.MeshBasicMaterial({ color: '#fff3cf', fog: false })
          const tab = mesh(post, new T.BoxGeometry(0.635, 0.277, 0.174), diode, 0.474, 1.414, 0.668)
          tab.userData.solo = true
        }
        pool(post, 0.639, 0.074, 0.73, amber, 4.723, 4.47, 0.413)
      }
      for (const s of [-1, 1])
        for (const z of [-1, 1]) {
          const q = group(p, s * 7.91, 0, z * 7.91)
          cyl(q, 0x242330, 0, 4.15, 0, 1.24, 8.45, 0.94, 8)
          for (let j = 0; j < 5; j++) cyl(q, 0x553941, 0, 1 + j * 1.711, 0, 1.324, 0.42, 1.32, 8)
          if (r.device.stage) pool(q, 0, 0.024, 0, amber, 6, 6, 0.26)
        }
      trail(p, id, rand)
      break
    case 337:
      bubbleRoom(p, moving, r, rand, live)
      break
    case 338: {
      port(p, 0, 5.76, 0, 'loss')
      for (let i = 0; i < 3; i++) {
        ring(p, i === 2 ? '#ceff9b' : brass, 0, 6.07 - i * 0.316, 0, 3.66 - i * 0.853, 0.137, true)
        halo(p, 0, 6 - i * 0.316, 0, '#b5fead', 10, 5, 0.63)
      }
      cyl(p, glass('#bcffba', 0.167, true), 0, 2.764, 0, 3.33, 5.47, 1.01, 32)
      pool(p, 0, 0.076, 0, '#d9ffb1', 11.6)
      for (let i = 0; i < 6; i++)
        box(p, i === 2 ? '#ff7852' : ivory, (i - 2.5) * 0.632, 0.085, -3.52, 0.48, 0.079, 0.72)
      const measure = group(moving)
      measure.userData.passThrough = true
      rod(measure, '#d8ff93', [0, 5.76, 0], [0, 0.089, 0], 0.046)
      box(measure, '#fdffdb', 0, 0.114, 0, 0.067, 0.041, 6.83)
      live.push((t) => (measure.position.x = Math.sin(t * 1.531) * 2.77))
      break
    }
    case 339:
      for (const a of [0, PI]) {
        const q = group(p)
        q.rotation.y = a
        const c = a === 0 ? sky : amber
        for (const s of [-1, 1]) {
          for (let i = 1; i < 6; i++) box(q, c, s * 2.32, 0.046, -1.5 * i, 0.076, 0.031, 1.27)
          for (let j = 0; j < 3; j++)
            rod(q, steel, [s * (4 + j * 0.581), 4.66, -11], [s * (4 + j * 0.581), 4.66, 0], 0.184)
          pool(q, s * 2.32, 0.039, -6, c, 4, 7, 0.31)
        }
      }
      break
    case 341:
      for (const s of [-1, 1]) {
        for (let j = 0; j < 5; j++) cyl(p, steel, 9.37, 0.756, s * (3.51 + j * 1.48), 0.108, 1.53)
        for (const y of [0.36, 1.33, 1.54])
          box(p, y === 1.54 ? ion : chrome, 9.37, y, s * 6.47, 0.196, 0.128, 6.12)
        box(p, glass('#9acbd3', 0.29), 9.37, 0.873, s * 6.46, 0.03, 1.23, 6.08)
        box(p, sky, 7.4, 0.043, 3 * s, 9, 0.051, 0.082)
      }
      podium(g, 2.46, 1.47)
      for (let j = 0; j < 4; j++) sensor(g, (j - 1.5) * 0.56, 1.647, 0, j < r.device.stage, sky)
      break
    case 342:
      charge(p, moving, r, rand, live)
      break
    case 343:
      hopper(g, true, r.device.stage)
      break
    case 344:
      for (const [x, z] of office) purpleDesk(p, x, z, true)
      for (const x of [-5.6, 4.1, 7.4]) {
        box(p, steel, x, 5.98, 0, 0.61, 0.27, 17.04)
        box(p, light, x, 5.813, 0, 0.18, 0.084, 16.81)
        for (const z of [-6.18, 6.18]) cyl(p, brass, x, 7.07, z, 0.046, 2.38)
      }
      break
    case 345:
      consoleRoom(g, moving, r, live)
      break
    case 346:
      dock(g, r)
      if (r.device.stage) opening(p, 'N')
      break
    case 347:
      sculpture(p, moving, live, 4.969, true)
      break
    case 348:
      for (const s of [-1, 1]) {
        box(p, brass, 0, 0.017, s * 2.41, 21.62, 0.033, 0.125)
        box(p, brass, 10.46, 0.019, s * 1.184, 0.125, 0.042, 2.481)
      }
      for (let j = -5; j <= 5; j++) box(p, steel, 10.53, 3.73, j * 1.799, 0.493, 7.06, 0.816)
      break
    case 349: {
      fog(p, moving, r, rand, live)
      box(g, ink, 0, 1.863, -0.61, 3.62, 3.847, 1.442)
      box(g, chrome, 0, 1.861, 0.085, 2.46, 2.324, 0.688)
      box(g, ink, 0, 1.86, 0.441, 2.32, 2.197, 0.073)
      for (let i = -2; i <= 2; i++) box(g, i === 0 ? sky : steel, 0.318 * i, 1.92, 0.481, 0.081, 1.41, 0.064)
      const door = group(g, -1.087, 1.86, 0.543)
      box(door, steel, 1.087, 0, 0, 2.33, 2.207, 0.147)
      box(door, ink, 1.087, 0.53, 0.092, 1.41, 0.26, 0.098)
      box(door, brass, 1.941, -0.289, 0.28, 0.137, 0.618, 0.206)
      marker(door, 'touch', 'open', null, [1.916, -0.29, 0.36])
      port(door, 1.087, 0.53, 0.184)
      for (const y of [1.17, 2.58]) cyl(g, brass, -1.087, y, 0.661, 0.149, 0.556)
      box(g, glass(sky, 0.178, true), 0, 1.871, 0.024, 2.793, 2.79, 1.86)
      for (let i = 0; i < 4; i++) {
        const edge = group(g, 0, 1.87, 0.973)
        edge.rotation.z = (i * PI) / 2
        box(edge, sky, 0, 1.38, 0, 2.765, 0.04, 0.058)
      }
      halo(g, 0, 1.837, 1.01, sky, 6, 5, 0.33)
      break
    }
    case 350:
      fog(p, moving, r, rand, live)
      break
    case 351:
      pod(p, moving, r, live)
      break
  }
}

export function voids(p, moving, r, rand, live) {
  const id = r.id,
    g = frame(p, r)
  if (id === 334) {
    const backdrop = mesh(
      p,
      new T.SphereGeometry(36, 24, 16),
      new T.MeshBasicMaterial({ color: 0x748fad, side: T.BackSide, fog: false }),
      0,
      0,
      0,
    )
    backdrop.userData.solo = true
    fog(p, moving, r, rand, live)
    for (let i = 0; i < 4; i++) {
      const q = group(p)
      q.rotation.y = (i * PI) / 2
      const door = ring(q, sky, 0, 2.12, -8.51, 1.38, 0.042)
      door.scale.y *= 1.64
      halo(q, 0, 1.79, -8.47, sky, 5, 6, 0.29)
    }
    ring(p, light, 0, 0, 0, 3.41, 0.029, true)
    return
  }
  // The transfer ends in free fall, with one curved sliver of hull and a
  // bank of three dials suspended above a planet's illuminated limb.
  const cosmos = group(p)
  const mat = new T.MeshBasicMaterial({ color: 0x060f23, side: T.BackSide, fog: false })
  const night = mesh(cosmos, new T.SphereGeometry(54, 36, 22), mat, 0, 0, 0)
  night.userData.solo = true
  for (let i = 0; i < 488; i++) {
    const t = rand() * tau,
      phi = rand() * PI - PI / 2
    const dist = 24 + rand() * 25
    const rad = 0.015 + rand() ** 5 * 0.124
    jewel(
      p,
      [light, sky, '#f4c3ff'][i % 3],
      dist * Math.sin(t) * Math.cos(phi),
      dist * Math.sin(phi),
      dist * Math.cos(t) * Math.cos(phi),
      rad,
      rad * 1.57,
      rad,
    )
  }
  const planet = group(p, -5, -26.85, -23)
  orb(planet, 0x2a72a1, 0, 0, 0, 26)
  orb(planet, glass('#39bbf7', 0.18, true), 0, 0, 0, 26.29)
  const clouds = group(moving, -5, -26.85, -23)
  for (let i = 0; i < 35; i++) {
    const a = rand() * tau,
      v = rand() * 0.63
    const x = 26 * Math.sin(v) * Math.cos(a),
      z = 26 * Math.sin(v) * Math.sin(a)
    orb(clouds, i % 2 ? 0xbdd7e7 : 0x70b8cd, x, 26 * Math.cos(v), z, 0.4 + rand() * 2, 0.194, 0.31 + rand())
  }
  batch(clouds, false)
  live.push((t) => (clouds.rotation.y = t * 0.021))
  for (const [i, [x, y, z]] of [
    [-10, 8.6, -22],
    [1, 5.3, -17],
    [12.46, 9.64, -21],
  ].entries()) {
    beacon(p, ['#ff7456', '#729aff', '#cbabff'][i], x, y, z, 4.75)
    ring(p, [pink, sky, '#c692f3'][i], x, y, z, 1.87, 0.035)
  }
  for (const rad of [3.5, 6.97, 9.54]) ring(p, sky, 0, -0.18, 0, rad, 0.035, true)
  cyl(p, glass(sky, 0.14, true), 0, -0.19, 0, 10.21, 0.03, 10.24, 48)
  podium(g, 4.08, 1.106)
  for (const i of [-1, 0, 1]) {
    const knob = group(g, i * 1.281, 1.63, 0)
    ring(knob, brass, 0, 0, 0, 0.624, 0.103)
    ring(knob, sky, 0, 0, 0.095, 0.523, 0.031)
    polar(knob, i === 0 ? 3 : 4, (q, k) => {
      q.rotation.z = q.rotation.y
      q.rotation.y = 0
      jewel(q, light, 0, 0.374, 0, 0.046, 0.11, 0.063)
    })
  }
}
