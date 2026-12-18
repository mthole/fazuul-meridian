import { receiveSun } from './shadows.js'
import * as T from './three.js'
import {
  box,
  cyl,
  rod,
  jewel,
  orb,
  ring,
  group,
  polar,
  seeded,
  ink,
  ivory,
  brass,
  ion,
  light,
  PI,
  tau,
} from './forms.js'
import { cable, rib, fittings } from './sculpt.js'
import { painting } from './atelier.js'

const jade = 0x176561,
  indigo = 0x273867,
  poppy = 0xbe392a,
  mulberry = 0x892952,
  glint = '#ffcf70',
  sky = '#91f1ff'
const pair = [-1, 1]

// Real tesserae in the paving, drawn in a separate albedo map so they
// receive shadows. Keep ink, interior paths and the hovering item rings clear.
function inlay(p, kind, diameter, y = 0.024) {
  const [base, bright, edge] = {
    helios: ['#17494c', '#e48334', '#55b39d'],
    compass: ['#194266', '#d25c2f', '#26acb8'],
    pearl: ['#224069', '#a8eced', '#5788ad'],
    anthem: ['#68243e', '#da6241', '#e48f74'],
    spark: ['#0e2941', '#64c5bf', '#5e7b9c'],
  }[kind]
  const gilt = '#e9b663',
    cream = '#fff2c7'
  const art = painting(p, 0, y, 0, diameter, diameter, 512, 512, (a) => {
    a.translate(256, 256)
    function disc(r, c) {
      a.fillStyle = c
      a.beginPath()
      a.arc(0, 0, r, 0, tau)
      a.fill()
    }
    function sector(r, w, c) {
      a.lineWidth = w
      a.strokeStyle = c
      a.beginPath()
      a.arc(0, 0, r, 0, tau)
      a.stroke()
    }
    function blade(len, w, c, d) {
      a.fillStyle = c
      a.beginPath()
      a.moveTo(0, -len)
      a.lineTo(w, -43)
      a.lineTo(0, -24)
      a.fill()
      a.fillStyle = d
      a.beginPath()
      a.moveTo(0, -len)
      a.lineTo(-w, -43)
      a.lineTo(0, -24)
      a.fill()
    }
    disc(255, base)
    sector(250, 4, gilt)
    sector(240, 4, edge)
    sector(216, 4, gilt)
    sector(208, 2, gilt)
    const count = kind === 'compass' ? 16 : kind === 'pearl' ? 12 : kind === 'helios' ? 24 : 8
    for (let i = 0; i < 96; i++) {
      a.rotate(tau / 96)
      a.fillStyle = i % 4 ? edge : gilt
      a.fillRect(-3, -234, 6, 13)
    }
    for (let i = 0; i < count; i++) {
      a.save()
      a.rotate((tau * i) / count)
      if (kind === 'pearl') {
        a.translate(0, -109)
        sector(89, 2, edge)
        a.rotate(0.55)
        a.translate(0, -74)
        disc(6 + 2 * (i % 3), i % 2 ? bright : cream)
      } else if (kind === 'spark' || kind === 'anthem') {
        a.fillStyle = bright
        for (let j = 0; j < 4; j++) a.fillRect(-5, -180 + 21 * j, 10, 14)
        a.translate(0, -64)
        sector(46, 6, i % 2 ? gilt : edge)
        a.rotate(PI / 4)
        a.fillStyle = edge
        a.fillRect(-19, -19, 38, 38)
      } else {
        blade(
          i % 2 ? 122 : i % 4 ? 162 : 203,
          kind === 'helios' ? 8 : 14,
          i % 2 ? edge : gilt,
          i % 2 ? cream : bright,
        )
      }
      a.restore()
    }
    if (kind === 'compass') {
      a.font = '700 24px monospace'
      a.textAlign = 'center'
      a.fillStyle = cream
      for (const letter of 'NESW') {
        a.fillText(letter, 0, -151)
        a.rotate(PI / 2)
      }
    }
    disc(41, gilt)
    disc(34, base)
    disc(25, edge)
    disc(17, cream)
    // A slightly uneven grout line catches the scale of the little tiles.
    a.globalAlpha = 0.24
    a.fillStyle = '#210f27'
    a.globalCompositeOperation = 'source-atop'
    for (let i = -248; i <= 248; i += 8) {
      a.fillRect(i, -256, 1, 512)
      a.fillRect(-256, i, 512, 1)
    }
  })
  const m = art.material
  art.material = new T.MeshStandardMaterial({
    map: m.map,
    alphaTest: 0.52,
    roughness: 0.71,
    metalness: 0.085,
  })
  art.rotation.x = -PI / 2
  receiveSun(art)
  m.dispose()
}

function lantern(p, x, y, z, drop, hue = glint, scale = 1) {
  const q = group(p, x, y - drop, z)
  cyl(q, brass, 0, drop * 0.5, 0, 0.026, drop, 0.026, 6)
  const bulb = group(q)
  bulb.scale.setScalar(scale)
  cyl(bulb, ink, 0, 0.12, 0, 0.279, 0.24, 0.094, 8)
  cyl(bulb, hue, 0, -0.27, 0, 0.167, 0.54, 0.261, 8)
  cyl(bulb, brass, 0, -0.58, 0, 0.097, 0.11, 0.241, 8)
  jewel(bulb, hue, 0, -0.744, 0, 0.056, 0.138, 0.056)
}

function fan(q, x, y, z, r, accent) {
  const g = group(q, x, y, z)
  g.scale.setScalar(r)
  for (let j = -5; j <= 5; j++) {
    const ray = group(g)
    ray.rotation.z = (j * PI) / 11
    jewel(ray, j % 2 ? accent : brass, 0, 0.65, 0, 0.118, 0.58, 0.043)
    jewel(ray, j % 2 ? glint : ivory, 0, 0.91, 0.045, 0.04, 0.17, 0.045)
  }
  orb(g, brass, 0, 0.068, 0, 0.363, 0.36, 0.138)
  orb(g, light, 0, 0.069, 0, 0.309, 0.306, 0.152)
  rib(g, brass, 0, 0.06, 0, 1.26, 1.26, 0.068, 0.113)
}

// Concourse. A fan of gilt blades marks the sunward gateway. The other
// receptions use its motif in glazed ceramic and in faded fruit colours.
function concourse(p, id) {
  const q = group(p)
  const gate = id === 286
  q.rotation.y = gate || id === 288 ? PI / 2 : 0
  const h = gate ? 5.19 : 4.71
  const accent = gate ? jade : id === 288 ? 0x583875 : 0x287f78
  for (const z of gate ? [-10.2, 9.5] : [-8.84]) {
    const face = group(q, 0, 0, z)
    if (z > 0) face.rotation.y = PI
    for (const s of pair) {
      const wing = group(face, 9.91 * s, 0, 0)
      cyl(wing, ink, 0, h * 0.5, 0, 0.478, h, 0.369, 10)
      for (const j of [-1, 0, 1]) {
        const k = Math.abs(j)
        box(wing, accent, j * 0.44 * s, h * 0.655, 0, 0.42, h * (1.31 - 0.29 * k), 0.82)
        box(wing, brass, j * 0.44 * s, h * 0.717, 0.42, 0.076, h * (1.03 - 0.26 * k), 0.07)
      }
      for (const y of [0.59, 1.02, h, h + 0.29]) box(wing, brass, 0, y, 0, 1.63, 0.15, 1.07)
      jewel(wing, ion, 0, h * 1.33, 0, 0.274, 0.93, 0.27)
      for (let j = 0; j < 3; j++) {
        const x = s * (6.26 + 0.942 * j)
        lantern(face, x, h + 0.514, 0, 0.38 + 0.504 * j, j % 2 ? ion : glint, 1.52)
      }
    }
    rib(face, accent, 0, h - 0.61, 0, 9.91, 2.48, 0.715, 0.97)
    rib(face, brass, 0, h - 0.61, 0.48, 9.91, 2.07, 0.101, 0.166)
    box(face, accent, 0, h + 0.444, 0, 19.73, 0.375, 0.714)
    box(face, brass, 0, h + 0.226, 0, 19.73, 0.077, 0.886)
    fan(face, 0, h + 0.36, 0.555, 1.87, accent)
  }
  if (gate) {
    inlay(p, 'helios', 8.82)
    for (const s of pair) {
      cable(q, ink, [-9.9 * s, h + 0.41, 9.5], [9.9 * s, h + 0.41, -10.2], 0.032, 1.51)
      for (let i = -3; i <= 3; i++) {
        const z = i * 2.63
        lantern(q, s * 4.91, 6.7, z, 1.93 - 0.54 * Math.abs(Math.sin(i * 2.35)), i % 2 ? sky : glint, 0.88)
      }
      rod(q, brass, [s * 4.91, 6.7, -10.2], [s * 4.91, 6.7, 9.5], 0.039)
    }
  }
}

// An antique navigation instrument big enough to walk under.
function astrolabe(p, x, y, z, r, hue) {
  const q = group(p, x, y, z)
  q.scale.setScalar(r)
  orb(q, hue, 0, 0, 0, 0.398)
  ring(q, brass, 0, 0, 0, 1, 0.046)
  ring(q, ivory, 0, 0, 0, 0.904, 0.026).rotation.y = 1.118
  for (const j of [0, 1]) {
    const plane = group(q)
    plane.rotation.set(0.31 + j * 0.67, j * 0.86, 0.43 + j * 0.86)
    ring(plane, j ? jade : brass, 0, 0, 0, 1.2 - j * 0.35, 0.042, true)
    orb(plane, j ? poppy : sky, 1.2 - j * 0.35, 0, 0, 0.123)
  }
  rod(q, brass, [0, -1.298, 0], [0, 1.345, 0], 0.025)
  jewel(q, glint, 0, -1.265, 0, 0.067, 0.23, 0.067)
}
function orrery(p, id) {
  if (id === 296) {
    inlay(p, 'pearl', 14.6)
    polar(p, 12, (q, i) => {
      if (!(i % 3)) return
      const y = 3.82 + (i % 3)
      cyl(q, brass, 0, (y + 8.37) * 0.5, 6.84, 0.027, 8.37 - y)
      astrolabe(q, 0, y, 6.84, 0.49 + (i % 3) * 0.147, i % 2 ? ion : glint)
    })
    return
  }
  if (id === 294) {
    inlay(p, 'compass', 9.52)
    for (const s of pair) {
      for (const z of [-6.34, 6.34]) {
        const q = group(p, s * 7.27, 0, z)
        q.rotation.y = -Math.atan2(s * 7.27, z)
        cyl(q, indigo, 0, 2.32, 0, 0.381, 4.64, 0.267, 8)
        cyl(q, brass, 0, 4.73, 0, 0.462, 0.454, 0.342, 8)
        jewel(q, glint, 0, 5.43, 0, 0.18, 0.88, 0.18)
        for (let j = -2; j <= 2; j++) {
          const f = group(q, 0, 4.55, 0)
          f.rotation.z = j * 0.46
          rod(f, brass, [0, 0, 0], [0, 1.87, 0], 0.056)
          ring(f, j % 2 ? brass : sky, 0, 1.55, 0, 0.181, 0.032)
        }
      }
      rod(p, ink, [-7.27, 5.84, 6.34 * s], [7.27, 5.84, 6.34 * s], 0.053)
      for (let i = -2; i <= 2; i++) {
        const y = 5.04 + 0.41 * Math.abs(Math.sin(i * 0.95))
        const r = 0.41 + 0.497 * Math.abs(Math.cos(i * 1.29))
        rod(p, brass, [i * 2.15, 5.84, 6.34 * s], [i * 2.15, y, 6.34 * s], 0.026)
        astrolabe(p, i * 2.15, y, 6.34 * s, r, i % 2 ? ion : glint)
      }
    }
  } else {
    // Curious sample jars have grown pearl-like stalactites overhead.
    const random = seeded(295)
    for (const s of pair) {
      cable(p, ink, [s * 7.9, 6.9, 9], [s * 7.9, 6.9, -9], 0.077, 1)
      for (let i = -4; i <= 4; i++) {
        const k = random(),
          z = 1.9 * i
        const y = 5.59 - 1.73 * k
        rod(p, brass, [s * 7.9, y, z], [s * 7.9, 6.9 - Math.cos((PI * z) / 18), z], 0.033)
        jewel(p, i % 2 ? sky : glint, s * 7.9, y, z, 0.153 + k * 0.19, 0.59 + 0.662 * k, 0.183 + k * 0.18)
        ring(p, brass, s * 7.9, y + 0.13, z, 0.36, 0.035, true)
      }
    }
  }
}
function gala(p, id) {
  const arena = id === 298
  if (arena || id === 291) inlay(p, 'anthem', arena ? 7.17 : 6.4)
  for (const s of pair) {
    const balcony = group(p, s * 9.74, 0, 0)
    balcony.rotation.y = (-s * PI) / 2
    for (const j of [-1, 1]) {
      const side = group(balcony, 6.4 * j, 4.84, 0)
      if (id === 290 && s < 0) continue
      for (const x of [-2.41, 2.41]) {
        cyl(side, indigo, x, -2.428, -0.425, 0.261, 4.84, 0.222, 8)
        cyl(side, brass, x, -4.54, -0.425, 0.342, 0.612, 0.317, 8)
      }
      box(side, indigo, 0, 0, 0, 5.95, 0.592, 1.42)
      for (const k of [-1, 1]) box(side, brass, 0, k * 0.296, 0.719, 6.05, 0.084, 0.13)
      for (let i = -2; i <= 2; i++) {
        const neck = group(side, 1.18 * i, 0, 0.807)
        const c = i % 2 ? poppy : mulberry
        box(neck, c, 0, -0.699, 0, 1.13, 1.39, 0.049)
        jewel(neck, c, 0, -1.38, 0, 0.772, 0.731, 0.15)
        jewel(neck, glint, 0, -0.815, 0.177, 0.211, 0.326, 0.071)
        cyl(neck, brass, 0, 0.89, -0.25, 0.046, 1.48)
        orb(neck, glint, 0, 1.64, -0.25, 0.128)
      }
      box(side, brass, 0, 1.271, 0.51, 5.88, 0.074, 0.094)
      rib(side, arena ? mulberry : indigo, 0, 1.51, 0, 2.88, 1.76, 0.236, 0.73)
      fan(side, 0, 1.56, 0.263, 1.18, poppy)
    }
    if (arena) {
      const z = s * 6.51
      cable(p, ink, [-9, 8.61, z], [9, 8.61, z], 0.049, 1.03)
      for (let i = -6; i <= 6; i++) {
        const q = group(p, 1.24 * i, 8.61 - 1.03 * Math.cos((i * 1.24 * PI) / 18), z)
        const c = i % 2 ? 0xffb550 : 0xe24543
        cyl(q, c, 0, -0.522, 0, 0.02, 1.073, 0.797, 4).scale.z = 0.084
        box(q, ivory, 0, -0.14, 0, 1.302, 0.085, 0.16)
      }
    }
  }
}

function grove(p, id) {
  const north = id === 287
  const span = north ? 4.62 : 7.41
  const top = north ? 7.36 : 6.65
  for (const k of [-7.92, -1.6, 5.28]) {
    for (const s of pair) {
      const b = group(p, s * span, top, k)
      if (!north) {
        cyl(b, jade, 0, -top * 0.5, 0, 0.28, top)
        cyl(b, brass, 0, -2.65, 0, 0.333, 0.56)
      }
      for (let n = 0; n < 4; n++) {
        const u = group(b, 0, -0.07, 0)
        u.rotation.z = s * (0.49 + 0.36 * n)
        jewel(u, n % 2 ? jade : 0x4db789, 0, 2.088, 0, 0.341, 2.47, 0.133)
        jewel(u, n % 2 ? glint : ion, 0, 2.099, 0.105, 0.059, 1.98, 0.059)
      }
      lantern(b, -1.38 * s, -0.76, 0, 1.55, north ? ion : glint, 1.43)
    }
    cable(p, ink, [-span, top - 0.08, k], [span, top - 0.08, k], 0.072, 1.24)
    // Copper vines and their long tubular flowers.
    for (let i = 0; i < 24; i++) {
      const u = i / 23
      const b = group(p, (u - 0.5) * 1.96 * span, top - 0.16 - 1.24 * Math.sin(PI * u), k)
      b.rotation.y = 2.39 * i
      jewel(b, i % 2 ? 0x237852 : 0x749736, 0.28, -0.264, 0, 0.203, 0.556, 0.116).rotation.z = 0.761
      if (i % 4 === 0) jewel(b, north ? ion : glint, 0, -0.34, 0, 0.081, 0.415, 0.114)
    }
  }
}
function choir(p) {
  // The organ hugs the blind north and west walls. No clock faces,
  // digits or additional indicators compete with the real puzzle.
  for (const a of [0, PI / 2]) {
    const q = group(p)
    q.rotation.y = a
    for (let i = -5; i <= 5; i++) {
      const x = 0.788 * i
      const top = 7.91 - 0.55 * Math.abs(i)
      const z = -9.75
      cyl(q, i % 2 ? brass : 0x884723, x, top * 0.5, z, 0.23, top)
      cyl(q, brass, x, top - 0.36, z, 0.234, 0.72, 0.392)
      box(q, ink, x, top - 0.29, z + 0.32, 0.339, 0.338, 0.127)
      for (const y of [1.17, 1.58, top - 0.93]) cyl(q, glint, x, y, z, 0.255, 0.079)
    }
    for (const s of pair)
      for (let i = 0; i < 3; i++) {
        const g = group(q, s * (5.52 + i * 1.22), 3.26 + 1.12 * i, -9.877)
        g.rotation.set(1.22, -0.34 * s, 0, 'YXZ')
        cyl(g, brass, 0, 0, 0, 0.11, 1.221, 0.63)
        cyl(g, ink, 0, 0.617, 0, 0.55, 0.012)
        ring(g, glint, 0, 0.61, 0, 0.62, 0.047, true)
        orb(g, ion, 0, 0.648, 0, 0.101)
      }
  }
}

function neon(p, id) {
  const corner = id === 304 || id === 306
  const c = id === 306 ? poppy : indigo,
    lit = id === 306 ? glint : sky
  if (id === 305 || id === 306 || id === 307) inlay(p, id === 306 ? 'anthem' : 'spark', 6.064, 0.073)
  // Stepped bands of lacquered steel and opaline light frame the otherwise
  // stark white gaming rooms, leaving the sealed doors clear.
  for (const s of pair)
    for (const k of pair) {
      const q = group(p, s * 9.91, 0, k * 9.91)
      q.rotation.y = Math.atan2(-s, -k)
      const h = corner ? 5.53 : 8.49
      for (let i = -2; i <= 2; i++) {
        const x = 0.44 * i,
          d = h - 0.69 * Math.abs(i)
        box(q, c, x, d * 0.5, 0.516, 0.419, d, 0.54)
        box(q, brass, x, d - 0.41, 0.842, 0.467, 0.141, 0.182)
        box(q, lit, x, d * 0.55, 0.809, 0.076, d * 0.746, 0.076)
      }
    }
  for (const s of pair) {
    box(p, ink, 0, 0.077, s * 7.68, 20.3, 0.022, 0.586)
    for (let i = -9; i <= 9; i++) box(p, lit, 1.073 * i, 0.096, s * 7.68, 0.992, 0.019, 0.071)
  }
}

export function quarters(root, id) {
  if (id < 285 || id > 309) return
  const p = group(root)
  if ([285, 286, 288].includes(id)) concourse(p, id)
  if ([287, 292].includes(id)) grove(p, id)
  if ([290, 291, 298].includes(id)) gala(p, id)
  if ([294, 295, 296].includes(id)) orrery(p, id)
  if (id === 303) choir(p)
  if (id >= 304) neon(p, id)
  return fittings(p)
}
