import { artifact } from './relic.js'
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
import { frame, glass, mirror, lettering, halo, pool } from './atelier.js'
import { altitude } from './island.js'
import { stationFor } from './fixtures.js'
import { vine } from './wonders.js'
const grey = 0x687674,
  black = 0x151a23,
  chrome = 0xb6cad1,
  deep = 0x225448,
  leaf = 0x82b44c,
  gold = 0xe7a03d,
  amber = '#ffcb6f',
  aqua = '#a2ecff'
function fern(p, x, y, z, rand, size) {
  const q = group(p, x, y, z)
  for (let i = 0; i < 7; i++) {
    const u = group(q)
    u.rotation.y = i * 2.398
    const h = size * (0.38 + rand() * 0.57)
    gem(
      u,
      i % 3 === 0 ? leaf : deep,
      0,
      h * 0.54,
      0.348 * size,
      0.132 * size,
      h * 0.789,
      0.106 * size,
    ).rotation.x = 0.214 + i * 0.14
  }
}
function cutStone(g, r, rand) {
  const bare = r.id === 48,
    straight = r.id === 218
  const rock = group(g, 0, bare ? 1.19 : 1.92, 0)
  rock.rotation.z = straight ? 0 : r.id % 2 ? -0.311 : 0.397
  if (bare) rock.scale.set(0.78, 0.71, 0.706)
  box(rock, grey, 0, 0, 0, 1.738, 4.47, 0.922)
  box(rock, 0x9da89b, 0, 2.147, 0, 1.784, 0.19, 0.974)
  box(rock, 0x2c4045, 0, 0.386, 0.416, 1.34, 3.03, 0.144)
  for (const s of [-1, 1]) box(rock, brass, 0.674 * s, 0.39, 0.493, 0.032, 3.031, 0.039)
  // Characteristic carved cuts identify the family without displaying
  // digits or a unique serial at a distance. Read the face for its verse.
  for (let i = 0; i < 4; i++) {
    const a = group(rock, 0, 1.4 - i * 0.692, 0.506)
    a.rotation.z = 0.71 * (i % 2 === 0 ? 1 : -1)
    for (const s of [-1, 1]) {
      box(a, ion, s * 0.223, 0, 0, 0.29, 0.066, 0.047)
      box(a, ion, s * 0.186, s * 0.113, 0, 0.059, 0.226, 0.049)
    }
    jewel(a, light, 0, 0, 0.01, 0.042, 0.162, 0.043)
  }
  if (!bare) {
    for (const s of [-1, 1]) vine(rock, s * 0.811, 2.337, 0.443, 3.87 + rand(), rand)
    gem(rock, deep, 0, 2.226, 0, 0.993, 0.354, 0.638)
  }
  for (let n = 0; n < 7; n++) {
    const a = n * 2.4 + rand()
    const x = Math.sin(a) * 1.07,
      z = Math.cos(a) * 0.886
    gem(g, n % 2 ? deep : grey, x, 0, z, 0.443, 0.21 + rand() * 0.301, 0.467)
    if (!bare) fern(g, x, 0.047, z, rand, n % 3 === 0 ? 1.06 : 0.573)
  }
}
function idol(g, r, rand) {
  const vestige = 0x121e28,
    obsidian = 0x0b111b
  const c = 0x273a45
  cyl(g, black, 0, 0.109, 0, 1.822, 0.29, 1.594, 9)
  for (let j = 0; j < 4; j++) {
    // Four tapering lower arms weave around a central bundle. A fifth
    // tentacle hangs in a question mark beside the face.
    let prev
    for (let i = 0; i <= 19; i++) {
      const t = i / 19,
        a = t * 4.57 + (j * PI) / 2
      const radius = 0.56 + 0.29 * Math.sin(t * PI) + 0.63 * (1 - t) ** 8
      const u = [Math.sin(a) * radius, 0.218 + t * 3.227, Math.cos(a) * radius]
      if (prev) rod(g, i % 5 === 0 ? c : vestige, prev, u, 0.196 + t * 0.24, 0.197 + t * 0.24, 8)
      prev = u
    }
  }
  orb(g, obsidian, 0, 3.881, 0, 1.357, 1.113, 1.112)
  const head = group(g, 0, 4.899, 0.269)
  head.rotation.z = r.id === 109 ? -0.19 : 0.1
  head.rotation.x = r.id === 116 ? 0.42 : 0.11
  // A silent socket on the carved grille survives static mesh batching.
  port(head, 0, -0.288, 0.938, 'recital')
  orb(head, vestige, 0, 0, 0, 1.247, 1.137, 0.875)
  gem(head, obsidian, 0, 0.824, -0.17, 0.902, 0.711, 0.661)
  for (const s of [-1, 1]) {
    orb(head, c, s * 0.62, 0.21, 0.664, 0.481, 0.352, 0.199)
    orb(head, obsidian, s * 0.613, 0.224, 0.793, 0.349, 0.216, 0.146)
    orb(head, r.id === 116 ? grey : amber, s * 0.559, 0.239, 0.901, 0.187, 0.061, 0.035)
    box(head, obsidian, s * 0.556, 0.421, 0.748, 0.861, 0.112, 0.184).rotation.z = s * 0.17
  }
  for (let i = -3; i <= 3; i++)
    box(head, i === 0 ? ion : c, i * 0.116, -0.288, 0.879, 0.041, 0.143 + 0.183 * Math.cos(i * 0.69), 0.071)
  const b = new T.CatmullRomCurve3(
    [
      [0.02, -0.58, 0.59],
      [0.423, -0.721, 1.011],
      [1.229, -0.511, 0.72],
      [1.56, -0.823, 0.49],
      [1.64, -1.621, 0.526],
      [1.431, -2.112, 0.75],
      [1.61, -2.473, 0.449],
    ].map((x) => new T.Vector3(...x)),
  )
  for (let i = 0; i < 24; i++) {
    rod(
      head,
      i % 4 === 0 ? c : vestige,
      b.getPoint(i / 24).toArray(),
      b.getPoint((i + 1) / 24).toArray(),
      0.272 - i * 0.009,
      0.267 - i * 0.009,
      9,
    )
  }
  if (r.id === 104 || r.id === 113)
    for (let j = 0; j < (r.id === 104 ? 6 : 2); j++)
      vine(g, rand() * 1.8 - 0.87, 3.73 + rand(), 0.908, 2.78, rand)
  for (let i = 0; i < (r.id === 104 ? 9 : 4); i++)
    fern(g, Math.sin(i * 2.4) * 1.45, 0.05, Math.cos(i * 2.4) * 1.45, rand, r.id === 104 ? 1.77 : 1.02)
}

function growth(g, rand, n, r = 0.93) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.391,
      x = Math.sin(a) * r,
      z = Math.cos(a) * r
    fern(g, x, 0, z, rand, (0.56 + rand() * 0.81) * (z > 0 ? 0.667 : 1))
    gem(g, i % 2 ? deep : grey, x * 0.97, 0.024, z * 0.97, 0.49, 0.174, 0.381).rotation.y = a
  }
}
function plaque(g) {
  box(g, ink, 0, 3.09, 0, 6.12, 2.186, 0.429)
  box(g, brass, 0, 3.09, 0.119, 5.917, 1.989, 0.213)
  for (const s of [-1, 1])
    for (const p of [-1, 1]) {
      orb(g, 0xfde295, s * 2.728, 3.09 + p * 0.754, 0.242, 0.087, 0.087, 0.044)
    }
  for (const p of [-1, 1]) {
    box(g, ink, 0, 3.09 + p * 0.73, 0.225, 4.94, 0.041, 0.021)
    jewel(g, light, 0, 3.09 + p * 0.73, 0.256, 0.189, 0.096, 0.026)
  }
  lettering(g, 'BQZBJ Z EKTMFNNM NODM!', 0, 3.12, 0.238, 5.78, 5.91, '#a96124', '#ffefb9', false)
  pool(g, 0, 0.035, 0.36, '#ffc880', 6, 3, 0.31)
}
function platform(g, rand) {
  port(g, 0, 0.39, 0, 'stand')
  const blue = 0x316097
  box(g, steel, 0, 0.102, 0, 3.17, 0.343, 2.97)
  box(g, blue, 0, 0.267, 0, 3.09, 0.142, 2.91)
  box(g, 0x468494, 0, 0.319, 0, 2.84, 0.072, 2.68)
  for (const s of [-1, 1]) {
    box(g, '#fffefa', 0, 0.375, 0, 0.226, 0.041, 2.74).rotation.y = s * 0.793
    for (const j of [-1, 1]) cyl(g, grey, 1.37 * s, 0.351, 1.258 * j, 0.065, 0.06, 0.058, 6)
  }
  for (let i = 0; i < 46; i++) {
    const t = rand() * tau,
      x = Math.sin(t) * 1.61,
      z = Math.cos(t) * 1.488
    const y = 0.32 - 0.078 * Math.cos(t * 4)
    gem(
      g,
      i % 3 === 0 ? leaf : deep,
      x,
      y,
      z,
      0.38 + rand() * 0.262,
      0.08 + rand() * 0.123,
      0.315,
    ).rotation.y = t
    if (i % 6 === 0) fern(g, x, 0.03, z, rand, z < 0 ? 1.627 : 0.952)
    if (i % 2 === 0) box(g, 0x7a9b9b, x * 0.71, 0.357, z * 0.78, 0.186, 0.012, 0.032).rotation.y = t + 0.12
  }
  for (let j = 0; j < 4; j++)
    gem(g, 0xb9cb60, 0.731 + j * 0.129, 0.411, -0.928 + j * 0.341, 0.198, 0.036, 0.109).rotation.y = 1 + j
}
function line(g, c, points, thickness, count = 16) {
  const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
  for (let i = 0; i < count; i++) {
    rod(
      g,
      c,
      curve.getPoint(i / count).toArray(),
      curve.getPoint((i + 1) / count).toArray(),
      thickness,
      thickness,
      8,
    )
  }
  return curve
}
function spring(g, q, r, live) {
  port(g, 0, 1.66, 1.952, 'drink')
  const active = r.device.stage === 1
  cyl(g, ink, 0, 0.22, 0, 1.3, 0.582, 1.19, 10)
  cyl(g, gold, 0, 1.821, 0, 1.209, 2.97, 1.064, 16)
  for (let i = 0; i < 6; i++) {
    const y = 0.49 + i * 0.532
    cyl(g, i === 4 ? ink : brass, 0, y, 0, 1.27 - i * 0.028, 0.101)
    cyl(g, 0xffd585, 0, y + 0.083, 0, 1.242 - i * 0.027, 0.036)
  }
  orb(g, gold, 0, 3.092, 0, 1.151, 0.764, 1.151)
  for (let j = 0; j < 3; j++)
    cyl(g, j === 1 ? ink : brass, 0, 3.772 + j * 0.124, 0, 0.591 - j * 0.098, 0.144, 0.524 - j * 0.076)
  orb(g, aqua, 0, 4.12, 0, 0.26)
  halo(q, 0, 4.14, 0, amber, 2.04, 1.61, 0.43)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const x = s * (1.398 + 0.287 * i)
      const y = 2.62 + 0.541 * i,
        z = 0.628 - i * 0.417
      const curve = line(
        g,
        i === 0 ? ion : aqua,
        [
          [0.719 * s, 0.69, z],
          [x, 0.81 + i * 0.246, z],
          [x, y, z],
          [s * 0.817, y + 0.157, z],
        ],
        0.085,
        17,
      )
      for (const f of [0.12, 0.329, 0.671, 0.91]) orb(g, brass, ...curve.getPoint(f).toArray(), 0.147)
      const bubble = orb(q, '#ffffff', 0, 0, 0, 0.093, 0.142, 0.11)
      live.push((t) => bubble.position.copy(curve.getPoint((t * 0.369 + i * 0.333) % 1)))
    }
    rod(g, brass, [s * 0.933, 0.473, -0.66], [s * 1.65, 0.2, -1.08], 0.184, 0.12)
  }
  ring(g, ink, 0, 2.269, 1.072, 0.49, 0.123)
  ring(g, 0xffd988, 0, 2.269, 1.194, 0.476, 0.068)
  line(
    g,
    0xffc54d,
    [
      [0, 2.27, 0.94],
      [0, 2.27, 1.639],
      [0, 2.1, 1.907],
      [0, 1.78, 1.952],
    ],
    0.233,
    12,
  )
  cyl(g, ink, 0, 1.79, 1.952, 0.307, 0.209)
  cyl(g, brass, 0, 1.75, 1.952, 0.336, 0.059)
  cyl(g, brass, 0, 0.206, 1.975, 0.456, 0.341, 0.627)
  cyl(g, '#539cb5', 0, 0.387, 1.975, 0.553, 0.021)
  ring(g, gold, 0, 0.39, 1.975, 0.594, 0.067, true)
  if (active) {
    const stream = cyl(q, glass('#6ef7ff', 0.62, true), 0, 1.041, 1.952, 0.163, 1.348, 0.094)
    stream.name = 'spout'
    for (let i = 0; i < 12; i++) {
      const u = orb(q, '#cdfdff', 0, 0, 0, 0.04, 0.088, 0.04)
      live.push((t) => {
        const f = (i * 0.382 + t * 1.26) % 1
        u.position.set(Math.sin(i) * 0.091, 1.681 - f * f * 1.314, 1.952 + Math.cos(i) * 0.108)
      })
    }
    halo(q, 0, 0.411, 1.937, ion, 1.676, 0.801, 0.79)
  }
  const valve = group(q, 0, 1.95, 2.21)
  valve.name = 'valve'
  ring(valve, ink, 0, 0, 0, 0.213, 0.045)
  for (let i = 0; i < 3; i++) box(valve, brass, 0, 0, 0, 0.049, 0.422, 0.047).rotation.z = (i * PI) / 3
  orb(valve, active ? '#ff9664' : ion, 0, 0, 0.068, 0.077)
  pool(g, 0, 0.045, 0, '#735132', 5.22, 4.06, 0.54, true)
}
function stalks(g, q, live, rand) {
  const hide = 0x745343
  orb(g, 0x523c3a, 0, -0.25, 0, 1.873, 1.154, 1.177)
  for (let i = -4; i <= 4; i++) {
    orb(
      g,
      i % 2 === 0 ? hide : 0x815c49,
      i * 0.317,
      0.161,
      0,
      0.508,
      0.755 - i * i * 0.012,
      0.986 - i * i * 0.021,
    )
    for (let j = -1; j <= 1; j++)
      gem(
        g,
        0xa18157,
        i * 0.317,
        0.517 + j * 0.093 - i * i * 0.012,
        0.849 - i * i * 0.02,
        0.064,
        0.091,
        0.042,
      )
  }
  growth(g, rand, 7, 1.655)
  // Bend six linked sections on each shaft. The silver stalks always
  // reach the base of the dark globes as they lift and fall.
  for (let j = -1; j <= 1; j++) {
    const base = group(q, j * 0.843, 0.756, 0)
    base.name = 'stalk' + (j + 1)
    ring(g, brass, j * 0.843, 0.843, 0, 0.189, 0.056, true)
    let tip = base
    const flex = []
    for (let k = 0; k < 6; k++) {
      const joint = group(tip)
      cyl(joint, chrome, 0, 0.151, 0, 0.039, 0.32)
      flex.push(joint)
      tip = group(joint, 0, 0.298, 0)
    }
    orb(tip, 0x080f17, 0, 0, 0, 0.369)
    orb(tip, '#cdf2ff', -0.127, 0.158, 0.292, 0.074, 0.031, 0.04)
    ring(tip, ink, 0, -0.236, 0, 0.27, 0.041, true)
    live.push((t) => {
      const beat = t * 0.91 + j * 1.846
      base.position.y = 0.773 + 0.115 * Math.cos(beat)
      for (const [i, f] of flex.entries()) {
        f.rotation.z = -0.032 * j + 0.064 * Math.sin(beat + i * 0.416)
        f.rotation.x = 0.112 * Math.cos(beat * 0.77 - i * 0.23)
      }
    })
  }
}
function outcrop(g, rand) {
  growth(g, rand, 8, 1.27)
  const p = group(g)
  p.rotation.y = -PI / 4
  gem(p, 0x63554f, 0, 0.736, 0, 0.875, 1.633, 0.837).rotation.z = 0.166
  gem(p, 0x877058, 0, 1.46, -0.297, 0.593, 1.39, 0.776).rotation.x = -0.588
  rod(p, 0x97836c, [0, 1.633, -0.61], [0, 1.928, -1.352], 0.425, 0.293, 5)
  rod(p, 0xb39b78, [0, 1.928, -1.352], [0, 2.142, -1.611], 0.296, 0.286, 5)
  rod(p, 0xe7c899, [0, 2.142, -1.611], [0, 2.238, -2.742], 0.286, 0.034, 5)
  for (let i = 0; i < 6; i++)
    gem(p, 0xaca88c, Math.sin(i * 2.4) * 0.739, 0.329, Math.cos(i * 2.4) * 0.717, 0.556, 0.761, 0.421)
}
function talkingOrb(g, q, r, live, rand) {
  port(g, 0, 4.231, 0, 'recital')
  const lit = r.device.stage === 1,
    c = lit ? '#ff7d68' : '#eefbff'
  box(g, 0x202732, 0, 0.909, 0, 2.849, 1.992, 2.84)
  for (const y of [0.24, 1.741, 1.889]) {
    box(g, y > 0.3 ? grey : 0x363e43, 0, y, 0, 3.062, 0.174, 3.062)
    box(g, black, 0, y + 0.101, 0, 3.035, 0.073, 3.035)
  }
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) vine(g, s * (0.91 + j * 0.21), 1.808 + rand() * 0.41, 1.47, 2.04, rand)
    fern(g, s * 1.52, 0, 1.317, rand, 1.514)
  }
  marker(orb(g, 0xf6f4d9, 0, 1.029, 1.429, 0.648, 0.648, 0.067), 'touch', 'press')
  ring(g, 0xcd2613, 0, 1.029, 1.513, 0.481, 0.081)
  orb(g, lit ? 0xe85f48 : 0xebf5ff, 0, 4.231, 0, 2.371)
  orb(g, glass(c, 0.256, true), 0, 4.231, 0, 2.451)
  orb(g, glass('#ffffff', 0.74, true), -0.649, 5.513, 1.735, 0.339, 0.188, 0.187)
  const glow = halo(q, 0, 4.24, 0, c, 8, 8, 0.82)
  pool(g, 0, 0.059, 0, c, 6.77, 6.77, 0.31)
  live.push((t) => glow.scale.setScalar(8.2 + 0.652 * Math.sin(t * 1.51)))
  if (lit)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.394
      const fire = gem(
        q,
        glass('#ff8044', 0.39, true),
        Math.sin(a) * 1.884,
        0,
        Math.cos(a) * 1.884,
        0.481,
        1.023,
        0.453,
      )
      live.push((t) => {
        const f = (0.772 * t + j * 0.743) % 1
        fire.position.y = 2.84 + f * 3.12
        fire.scale.y = 0.342 + Math.sin(f * PI) * 1.351
      })
    }
}

function saucer(g, r, rand) {
  const code = r.id === 262
  const bowl = group(g, 0, 0.571, 0)
  bowl.rotation.set(code ? 0.492 : 0.596, 0, code ? -0.247 : 0.141)
  const worn = 0x91775b
  cyl(bowl, worn, 0, -0.232, 0, 1.124, 0.53, 2.711, 36)
  cyl(bowl, ink, 0, 0.039, 0, 2.718, 0.092, 2.682, 36)
  cyl(bowl, code ? 0x8ab3a3 : 0xe1c896, 0, 0.423, 0, 2.689, 0.701, 1.19, 36)
  for (const y of [0.121, 0.201, 0.691, 0.748])
    ring(bowl, y < 0.3 ? brass : steel, 0, y, 0, 2.671 - (y - 0.084) * 2.139, 0.042, true)
  orb(bowl, 0x174c55, 0, 0.74, 0, 1.229, 1.03, 1.229)
  orb(bowl, glass('#7fcdff', 0.3, true), 0, 0.768, 0, 1.273, 1.09, 1.273)
  for (let i = 0; i < 5; i++) {
    const k = group(bowl)
    k.rotation.y = -0.612 + i * 0.431
    box(k, i % 2 ? '#7cabab' : 0x50929a, 0, 1.324, 1.001, 0.341, 0.614, 0.061).rotation.x = -0.67
  }
  for (let j = 0; j < 12; j++) {
    const pivot = group(bowl)
    pivot.rotation.y = (j * PI) / 6
    const emblem = group(pivot, 0, 0.419, 2.014)
    emblem.rotation.x = -1.132
    if (code) {
      if (j > 2 && j < 10) {
        box(emblem, ink, 0, 0, 0, 0.589, 0.633, 0.034)
        for (let k = 0; k < 4; k++)
          box(
            emblem,
            k === 3 ? brass : ivory,
            0.111 * Math.sin(k),
            0.227 - k * 0.132,
            0.021,
            0.271,
            0.04,
            0.033,
          ).rotation.z = k % 2 ? -0.6 : 0.3
      }
    } else {
      // The repeated motif has twelve copies, with the same tufts and
      // irregular edges at every point on the hull.
      for (let k = 0; k < 7; k++) {
        const x = 0.153 * Math.sin(k * 2.26),
          y = 0.29 - k * 0.091
        gem(emblem, k % 2 ? 0x9b1221 : 0x771b28, x, y, 0.054, 0.129, 0.107, 0.055).rotation.z = k * 0.89
        box(emblem, 0xaf2834, x + 0.05, y + 0.043, 0.048, 0.041, 0.148, 0.029).rotation.z = 0.71 - k * 0.48
      }
    }
  }
  if (code) {
    for (let i = -2; i <= 2; i++) {
      const u = group(bowl)
      u.rotation.y = (i * PI) / 6
      const tag = group(u, 0, 0.411, 2.015)
      tag.rotation.x = -1.128
      const phrase = ["Jg ju't", 'dpme up', 'uif upvdi,', 'ju xpslt jo', 'uif hsbogbmmppo!'][i + 2]
      lettering(tag, phrase, 0, 0, 0.033, 1.011, 2.51, '#203536', '#fff9ba')
    }
  }
  for (let i = 0; i < 16; i++) {
    const x = Math.sin(i * 2.4) * 2.47,
      z = Math.cos(i * 2.4) * 2.21
    gem(g, i % 3 === 0 ? grey : 0x744a37, x, 0, z, 0.59, 0.211 + rand() * 0.285, 0.617)
    if (i % 2 === 1) fern(g, x, 0, z, rand, z < 0 ? 1.638 : 0.737)
  }
}
function roots(g, q, r, live, rand) {
  const gone = r.device.stage === 1
  pool(g, 0, 0.093, 0, '#1d2433', 4.12, 3.17, 0.848, true)
  if (!gone) {
    const creature = artifact(q, 117)
    creature.name = 'captive'
    creature.position.y = 0.791
    creature.scale.setScalar(1.86)
    live.push((t) => {
      const inhale = Math.cos((t * tau) / 5)
      creature.scale.y = 1.86 + 0.12 * inhale
      creature.rotation.z = 0.036 * Math.cos(t * 1.49)
      creature.eyes.scale.y = t % 5 < 0.146 ? 0.21 : 1
    })
  }
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.32
    const h = 1.567 + rand() * 0.35
    const n = group(q, 0, 0, a)
    n.name = 'root-' + (i + 2)
    n.scale.y = gone ? 0.15 : 1
    n.rotation.y = 0.47 * i
    line(
      n,
      i % 2 ? 0x563731 : 0x795638,
      [
        [-1.793, -0.1, -0.38],
        [-1.194, 0.549, 0],
        [-0.644, h, 0.196],
        [0.713, h + 0.15, -0.262],
        [1.139, 0.596, 0],
        [1.648, 0, 0.22],
      ],
      i % 2 ? 0.131 : 0.084,
    )
  }
  if (gone) {
    const leaf = group(q, 0.23, 0.337, 0.28)
    leaf.name = 'fallenLeaf'
    gem(leaf, 0xacc669, 0, 0.045, 0, 0.229, 0.069, 0.417)
    rod(leaf, 0xcad693, [0, 0.102, -0.404], [0.033, 0.121, 0.521], 0.019)
    leaf.rotation.y = 0.71
  }
  const branch = group(g, -1.21, 0.989, 0.533)
  branch.rotation.z = 0.299
  cyl(branch, 0x724836, 0, -0.246, 0, 0.433, 1.864, 0.359, 8)
  orb(branch, 0x291e28, 0, 0.011, 0.32, 0.093)
  for (let i = 0; i < 4; i++) ring(branch, brass, 0, 0.011, 0.377, 0.142 + i * 0.064, 0.017)
  if (!gone) {
    const carving = group(q, -1.21, 0.989, 0.533)
    carving.rotation.z = 0.299
    for (let i = 0; i < 4; i++) ring(carving, light, 0, 0.011, 0.387, 0.142 + i * 0.064, 0.011)
    live.push((t, x, z, local) => {
      const a = stationFor(r)
      carving.visible = local && Math.hypot(x - a.x, z - a.z) < 4.9
      carving.scale.setScalar(0.991 + 0.008 * Math.cos(t * 2))
    })
  }
  growth(g, rand, 9, 1.581)
}

// A deep, moving volume seen through a sphere. Its angular currents
// and speed distinguish the three fields even without colour.
// All three fields have a gold corona. Give them separate profiles even
// when the guest is far enough away to miss the pattern inside the sphere.
// The ribbons wrap in world space so they pass in front of and behind it.
function corona(q, type, height, size) {
  const edges = group(q, 0, height, 0)
  edges.name = 'corona'
  const swirl = type === 0,
    veil = type === 1
  const shades = [
    ['#ff9438', '#ffe38b', '#ff7293'],
    ['#50aaff', '#81fff2', '#ae9aff'],
    ['#ff7fcd', '#53ffdc', '#ffc95c'],
  ][type]
  const meshSize = swirl ? 64 : 44
  const bands = shades.map((color, i) => {
    const geo = new T.PlaneGeometry(1, 1, meshSize, 4)
    // Each vertex also carries an alpha. A bright thread runs along
    // the hem and both ends taper out before another one sweeps past.
    const pos = geo.attributes.position
    const rgba = new T.BufferAttribute(new Float32Array(pos.count * 4), 4)
    const tint = new T.Color(color)
    for (let j = 0; j < pos.count; j++) {
      const u = (j % (meshSize + 1)) / meshSize
      const row = Math.floor(j / (meshSize + 1))
      const a = Math.sin(PI * u) ** 0.71 * [0, 0.16, 0.41, 0.93, 0][row]
      rgba.setXYZW(j, tint.r, tint.g, tint.b, a)
    }
    geo.setAttribute('color', rgba)
    geo.boundingSphere = new T.Sphere(new T.Vector3(), 3)
    const mat = new T.MeshBasicMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
    })
    mat.forceSinglePass = true
    const ribbon = mesh(edges, geo, mat, 0, 0, 0)
    ribbon.userData.solo = true
    if (swirl) ribbon.rotation.set(0.31 + i * 0.113, 0.46, -0.236 + i * 0.017)
    return pos
  })
  return (t) => {
    for (const [i, p] of bands.entries()) {
      for (let j = 0; j <= meshSize; j++) {
        const u = j / meshSize
        const theta = (i * tau) / 3 + u * (swirl ? 4.65 : 2.63) + t * (swirl ? 1.66 : veil ? 0.46 : 1.14)
        const wave = Math.sin(u * 9 + t * 1.12 + i * 3)
        const swell = Math.sin(PI * u)
        const r = size + (swirl ? 0.12 + 0.86 * u : veil ? 0.078 + 0.077 * wave : 0.196 + 0.19 * wave)
        const y = swirl ? 0.109 * wave : veil ? 0.451 * wave + 0.15 : 2.16 * u - 0.93 + 0.231 * wave
        const x = Math.cos(theta),
          z = Math.sin(theta)
        for (let row = 0; row < 5; row++) {
          const v = (row - 2) * 0.5
          const d = r + v * (swirl ? 0.116 : 0.115 * wave) * swell
          const h = y + v * (swirl ? 0.074 : veil ? 0.82 : 0.194) * swell
          p.setXYZ(row * (meshSize + 1) + j, d * x, h, d * z)
        }
      }
      p.needsUpdate = true
    }
  }
}

function vortex(g, q, id, live) {
  const type = id === 137 ? 0 : id === 251 ? 1 : 2
  const size = type === 0 ? 1.375 : 1.251
  const height = size + (type === 2 ? 0.429 : 0.592)
  const fold = corona(q, type, height, size)
  const still = matchMedia('(prefers-reduced-motion:reduce)')
  const shell = new T.ShaderMaterial({
    fog: true,
    uniforms: T.UniformsUtils.merge([T.UniformsLib.fog, { clock: { value: 0 }, kind: { value: type } }]),
    vertexShader: `
     #include <fog_pars_vertex>
     varying vec3 eye,normalW;
     void main(){
       vec4 w=modelMatrix*vec4(position,1.);
       eye=cameraPosition-w.xyz;
       normalW=mat3(modelMatrix)*normal;
       vec4 mvPosition=viewMatrix*w;
       gl_Position=projectionMatrix*mvPosition;
       #include <fog_vertex>
     }`,
    fragmentShader: `
     #include <fog_pars_fragment>
     varying vec3 eye,normalW;
     uniform float clock,kind;
     void main(){
       vec3 dir=normalize(eye),n=normalize(normalW);
       float z=clamp(dot(dir,n),0.,1.);
       vec3 up=abs(dir.y)>.995?vec3(1.,0.,0.):vec3(0.,1.,0.);
       vec3 u=normalize(cross(up,dir));
       vec2 xy=vec2(dot(n,u),dot(n,cross(dir,u)));
       float r=length(xy),a=atan(xy.y,xy.x+.00001);
       float t=clock*(kind<.5?1.7:kind<1.5?.67:1.1);
       float rim=pow(1.-z,.66);
       float depth=log(.033+r);
       vec3 c=vec3(.019,.013,.057);
       for(int j=0;j<5;j++){
         float f=float(j),k=t+f*2.34;
         float wave=sin(3.*a-depth*4.+k+sin(a*5.+t)*.76);
         float band;
         if(kind<.5)band=sin(6.*depth-1.62*k+3.*a+wave+.26*sin(9.*a+k));
         else if(kind<1.5)band=sin(5.*xy.x+1.4*sin(xy.y*3.+k)+k+depth*2.+wave*.32);
         else band=sin(r*8.-k*2.+sin(2.*a+k)*1.67+depth+wave);
         float brightness=.039/(.068+abs(band))*(.51+.49*sin(f*2.+a+k*.3));
         c+=brightness*(.55+.49*cos(vec3(.7,2.8,4.92)+f*1.67+wave*.5+kind*3.18));
       }
       if(kind<.5){
         float arms=sin(3.*a+4.6*depth+t*1.44+.29*sin(5.*a+t));
         c=c*vec3(1.42,.83,.66)+vec3(.86,.21,.052)*pow(arms*.5+.5,6.);
       }else if(kind<1.5){
         float rain=sin(xy.x*9.+t*2.+sin(xy.y*4.+t));
         c=c*vec3(.47,.96,1.48)+vec3(.061,.38,.65)*pow(rain*.5+.5,4.);
       }else{
         float curtain=cos(xy.x*10.+1.37*sin(4.*xy.y+t)+3.*depth-1.69*t);
         c=c*vec3(1.04,.67,1.21)+vec3(.17,.89,.76)*pow(.5+.5*curtain,9.);
       }
       c*=smoothstep(.018,.44,r);
       c+=vec3(.84,.34,.09)*rim*rim;
       c+=vec3(1.,.81,.34)*smoothstep(.92,1.,r)*.84;
       gl_FragColor=vec4(c,1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
       #include <fog_fragment>
     }`,
  })
  const globe = mesh(q, new T.SphereGeometry(size, 48, 28), shell, 0, height, 0)
  globe.userData.solo = true
  port(q, 0, height, 0)
  const haze = halo(q, 0, height, 0, '#ffd064', 6.4, 6.4, 0.61)
  pool(g, 0, 0.037, 0, '#ffc04b', 5.38, 5.38, 0.83)
  const swarm = group(q, 0, height, 0)
  for (let i = 0; i < (type === 2 ? 88 : 54); i++) {
    const v = group(swarm)
    v.rotation.set(i * 1.22, i * 2.173, i * 0.372)
    const x = size + 0.11 + 0.28 * Math.cos(i * 1.81)
    gem(v, i % 3 ? '#fff5ac' : '#ffb85a', x, 0, 0, 0.021, i % 5 ? 0.038 : 0.223, 0.021)
  }
  batch(swarm, false)
  live.push((t) => {
    if (still.matches) t *= 0.153
    fold(t)
    shell.uniforms.clock.value = t
    swarm.rotation.set(t * 0.42, t * (type === 2 ? 1.87 : 0.53), -0.4 * t)
    haze.scale.setScalar(6.62 + Math.sin(t * 2.341) * 0.422)
  })
}
export function shrine(p, moving, r, rand, live) {
  if (r.id === 7 || !r.site) return
  const s = stationFor(r)
  const y = altitude(r.center, s.x, s.z) - altitude(r.center)
  const g = frame(p, r, y),
    q = frame(moving, r, y)
  switch (r.id) {
    case 24:
      return plaque(g)
    case 48:
    case 148:
    case 214:
    case 215:
    case 218:
    case 226:
    case 234:
    case 237:
    case 239:
      return cutStone(g, r, rand)
    case 68: {
      mirror(q, 1.43, 0.126, false, live)
      growth(g, rand, 11, 1.511)
      return
    }
    case 77:
      return platform(g, rand)
    case 86:
      growth(g, rand, 9, 0.845)
      cyl(g, 0x2db743, 0, 0.702, 0, 0.546, 1.63, 0.546, 32)
      cyl(g, 0x55db61, 0, 1.519, 0, 0.541, 0.023, 0.534, 32)
      return
    case 104:
    case 109:
    case 113:
    case 116:
      return idol(g, r, rand)
    case 108:
      return spring(g, q, r, live)
    case 137:
    case 251:
    case 284:
      return vortex(g, q, r.id, live)
    case 152:
      return stalks(g, q, live, rand)
    case 172:
      return outcrop(g, rand)
    case 193:
      return talkingOrb(g, q, r, live, rand)
    case 202:
    case 262:
      return saucer(g, r, rand)
    case 238:
      return roots(g, q, r, live, rand)
  }
}
