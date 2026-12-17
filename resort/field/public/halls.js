import * as T from './three.js'
import {
  box,
  group,
  ring,
  rod,
  cyl,
  orb,
  gem,
  jewel,
  batch,
  brass,
  ink,
  ivory,
  bone,
  steel,
  PI,
  tau,
  polar,
} from './forms.js'
import { glass, painting, lettering, pool, halo, frame } from './atelier.js'
import { cardinal, directions } from './layout.js'
import { limits, gallery } from './fixtures.js'
import { tower, lab, works, voids } from './decks.js'

// Each family gets its own cross section and materials, with a common 26 m
// threshold for all player positions and lines of sight.
const finishes = {
  gold: [0x633032, 0xc7803e, 0xffc272, '#ffcc70', '#924c31', '#432c2b'],
  carpet: [0x3a214a, 0x75395d, 0xc69565, '#ffb7ae', '#963961', '#321831'],
  sky: [0x11172e, 0x343e6c, 0x807697, '#81d7ff', '#242d4a', '#09142d'],
  chrome: [0x435665, 0x92aeb8, 0xdfe9eb, '#c1fff8', '#a2b9c2', '#54687b'],
  tower: [0x1c3857, 0x43617a, 0xa6c2c4, '#88f9ff', '#456782', '#192c44'],
  lab: [0x21404a, 0x5f928e, 0xe7d49a, '#b3ffe4', '#668984', '#203f4b'],
  glass: [0x1c244f, 0x565687, 0x9c88b6, '#f1caff', '#584885', '#1e274a'],
  crimson: [0x351c2e, 0x963948, 0xd5976b, '#ffafa5', '#804047', '#38192b'],
  vault: [0x231b33, 0x492b53, 0xc88fa0, '#fbcba7', '#613d57', '#211735'],
  works: [0x313637, 0x5f6566, 0xc9985d, '#edcf8d', '#677672', '#26313d'],
  stone: [0x191827, 0x383442, 0x655561, '#e7884d', '#332e39', '#171721'],
  dirt: [0x342c28, 0x735246, 0x9b644e, '#ffac6a', '#966645', '#3a2f30'],
  beam: [0x292547, 0x8a829d, 0xcae3d3, '#c3ffc3', '#858aa7', '#433b63'],
  coils: [0x163142, 0x1d5774, 0x70a5b3, '#6adbec', '#345570', '#11283b'],
  ice: [0x40556e, 0x65819b, 0x9cc4de, '#b6eeff', '#6d8da2', '#395973'],
  egg: [0x281c49, 0x704393, 0xc453cf, '#ffcaff', '#773a8f', '#331d61'],
}
const names = [
  'gold',
  'carpet',
  'sky',
  'tower',
  'tower',
  'tower',
  'chrome',
  'lab',
  'gold',
  'chrome',
  'glass',
  'gold',
  'lab',
  'lab',
  'lab',
  'lab',
  'glass',
  'crimson',
  'carpet',
  'vault',
  'crimson',
  null,
  'dirt',
  'stone',
  'dirt',
  'beam',
  'stone',
  'dirt',
  'coils',
  'coils',
  'coils',
  'works',
  'coils',
  'works',
  'glass',
  'works',
  'ice',
  'ice',
  'egg',
]
function pavement(p, r, tones, kind, rand) {
  const id = r.id,
    chrome = kind === 'chrome',
    rug = kind === 'carpet',
    hall = gallery(id)
  const dust = kind === 'dirt' || kind === 'stone'
  const [w, d] = limits(id)
  // The surface is painted on a continuous ground plane. Keep the four
  // corridor tiles exactly seamless in the long direction.
  const tile = painting(
    p,
    0,
    0,
    0,
    26,
    26,
    640,
    640,
    (a, size) => {
      const grad = a.createLinearGradient(0, 0, 640, 0)
      for (let i = 0; i <= 8; i++) {
        const mid = 4 - Math.abs(i - 4)
        grad.addColorStop(i / 8, i % 2 && chrome ? '#a7c7cd' : mid > 1 ? tones[4] : tones[5])
      }
      a.fillStyle = grad
      a.fillRect(0, 0, size, size)
      a.translate(320, 320)
      const unit = size / 26
      if (!dust) {
        const step = rug ? 5 : hall ? 80 : 64
        a.lineWidth = 1
        for (let n = -320; n <= 320; n += step) {
          a.fillStyle = rug ? '#ffffff10' : '#0a172835'
          a.fillRect(n, -320, 1, 640)
          a.fillRect(-320, n, 640, 1)
          if (!rug) {
            a.fillStyle = '#eefaf720'
            a.fillRect(n + 1, -320, 1, 640)
            a.fillRect(-320, n + 1, 640, 1)
          }
        }
      }
      const count = dust || rug ? 13000 : 2300
      for (let i = 0; i < count; i++) {
        a.fillStyle = i % 2 ? '#f9e9c027' : '#130c142e'
        a.fillRect(
          rand() * size - 320,
          rand() * size - 320,
          1 + (rug ? 1 : dust ? 4 : 2) * rand(),
          rug ? 4 : 1 + rand() * 1.9,
        )
      }
      if (rug) {
        for (let i = -6; i <= 6; i++)
          for (let j = -6; j <= 6; j++) {
            a.save()
            a.translate(i * 52, j * 52)
            a.rotate(PI / 4)
            a.fillStyle = '#54245762'
            a.fillRect(-17, -17, 34, 34)
            a.strokeStyle = '#f1b08053'
            a.strokeRect(-13, -13, 26, 26)
            a.fillStyle = '#f2b07562'
            a.fillRect(-3, -3, 6, 6)
            a.restore()
          }
      }
      for (const dir of directions) {
        if (hall && 'NS'.includes(dir)) continue
        a.save()
        a.rotate(cardinal[dir].angle)
        const edge = ('NS'.includes(dir) ? d : w) * unit
        const ray = a.createLinearGradient(0, -edge, 0, -edge + 71)
        ray.addColorStop(0, '#090c1a82')
        ray.addColorStop(1, '#06071f00')
        a.fillStyle = ray
        if (!r.exits[dir]) a.fillRect(-320, -edge, 640, 71)
        else {
          a.fillRect(-320, -edge, 240, 71)
          a.fillRect(80, -edge, 240, 71)
          if (!dust) {
            a.fillStyle = '#eefaff20'
            a.fillRect(-63, -320, 126, 322 - edge * 0.51)
            for (const s of [-1, 1]) {
              a.fillStyle = tones[3] + '93'
              a.fillRect(s * 66, -320, 1.9, 320 - edge * 0.43)
              for (let i = 1; i <= 8; i++) a.fillRect(s * 71, -edge + 8 * i, 2, 3)
            }
          }
        }
        a.restore()
      }
      if (!hall && !dust) {
        const g = a.createRadialGradient(0, 0, 10, 0, 0, 248)
        g.addColorStop(0, tones[3] + '3d')
        g.addColorStop(1, tones[3] + '00')
        a.fillStyle = g
        a.fillRect(-320, -320, size, size)
      }
    },
    false,
  )
  tile.rotation.x = -PI / 2
  // Retain dynamic character shadows, using the painted texture as albedo.
  const surface = tile.material
  tile.material = new T.MeshStandardMaterial({
    map: surface.map,
    roughness: 0.77,
    emissiveMap: surface.map,
    emissive: 0x545454,
  })
  tile.receiveShadow = true
  surface.dispose()
  box(p, tones[0], 0, -0.39, 0, 26, 0.74, 26)
}
function wing(q, x, w, h, c, kind, full) {
  const [dark, mid, pale, glow] = c
  const g = group(q, x, 0, 0)
  const narrow = kind === 'stone' || kind === 'dirt'
  box(g, dark, 0, h / 2, 0, w, h, 0.53)
  const count = Math.ceil(w / (narrow ? 2.35 : 3.88)),
    dx = w / count
  for (let i = 0; i < count; i++) {
    const u = group(g, (i + 0.5 - count * 0.5) * dx, 0, 0.28)
    box(u, mid, 0, h * 0.51, 0, dx - 0.102, h * 0.86, 0.1)
    if (narrow) {
      box(u, dark, 0, 2.1, 0.08, dx - 0.22, 3.2, 0.09)
      box(u, pale, dx * 0.5, h * 0.47, 0.09, 0.19, h * 0.93, 0.19)
      if (i % 2 === 0) box(u, glow, 0, h * 0.59, 0.15, dx * 0.4, 0.042, 0.061)
    } else if (kind === 'chrome' || kind === 'ice') {
      box(u, pale, -dx * 0.399, h * 0.51, 0.092, dx * 0.14, h * 0.86, 0.034)
      box(u, 0xcce2e8, -dx * 0.293, h * 0.51, 0.09, 0.086, h * 0.86, 0.046)
      box(u, dark, dx * 0.352, h * 0.51, 0.09, 0.13, h * 0.86, 0.06)
    } else {
      box(u, dark, 0, h * 0.41, 0.072, dx * 0.837, h * 0.59, 0.11)
      box(u, mid, 0, h * 0.405, 0.145, dx * 0.718, h * 0.558, 0.064)
      for (const s of [-1, 1]) {
        box(u, pale, s * dx * 0.401, h * 0.41, 0.166, 0.057, h * 0.58, 0.05)
        if (!full || i % 2 === 0) box(u, glow, s * dx * 0.284, h * 0.675, 0.204, 0.047, 0.74, 0.044)
      }
      for (let j = 0; j < 3; j++) box(u, dark, 0, 0.92 + j * 0.136, 0.183, dx * 0.47, 0.059, 0.04)
      if (kind === 'gold' || kind === 'vault' || kind === 'crimson') {
        const eye = group(u, 0, h * 0.465, 0.216)
        box(eye, pale, 0, 0, 0, dx * 0.322, dx * 0.322, 0.052).rotation.z = PI / 4
        box(eye, dark, 0, 0, 0.051, dx * 0.281, dx * 0.281, 0.053).rotation.z = PI / 4
        jewel(eye, glow, 0, 0, 0.147, 0.131, 0.353, 0.072)
      }
    }
  }
  for (const s of [0, 1]) {
    box(g, mid, 0, s ? h - 0.4 : 0.21, 0.237, w, 0.52, 0.56)
    box(g, pale, 0, s ? h - 0.68 : 0.48, 0.382, w, 0.111, 0.27)
    if (!narrow) box(g, glow, 0, s ? h - 0.83 : 0.56, 0.391, w, 0.051, 0.077)
    if (!s && kind !== 'stone') box(g, dark, 0, 1.555, 0.412, w, 0.109, 0.076)
  }
}
function passage(p, r, d, span, dep, h, c, kind) {
  const exit = r.exits[d],
    link = r.roads[d],
    open = !!exit
  const [dark, mid, pale, glow] = c
  const q = group(p)
  q.rotation.y = -cardinal[d].angle
  const id = r.id
  const door = group(q, 0, 0, -dep)
  if ((id === 315 && !open) || id === 351) return
  if ((id === 332 && d === 'N') || (id === 313 && !open)) return
  const panorama = (id === 341 && d === 'E') || (id === 342 && d === 'W')
  const hall = gallery(id) || (id === 324 && d === 'N') || (id === 329 && d === 'S')
  const half = panorama ? 9.92 : hall ? 5.59 : 3.46
  const cap = panorama ? 7.75 : hall ? 5.83 : Math.min(h - 0.5, id === 319 ? 4.18 : 5.32)
  if (open) {
    const len = (link?.length ?? 26) / 2 - dep
    const spine = group(q, 0, 0, -dep - len / 2)
    box(door, mid, 0, cap + (h - cap) / 2, 0, half * 2, h - cap, 0.54)
    box(spine, dark, 0, cap + 0.2, 0, half * 2 + 0.4, 0.4, len + 0.04)
    if (len > 2) box(spine, mid, 0, -0.226, 0, half * 2, 0.44, len + 0.02)
    for (const s of [-1, 1]) {
      const x = s * half
      box(spine, mid, x, cap / 2, 0, 0.46, cap, len + 0.04)
      box(spine, pale, x - s * 0.24, 1.06, 0, 0.068, 0.088, len)
      box(spine, glow, x - s * 0.23, 0.44, 0, 0.064, 0.055, len)
      if (len > 6)
        for (let i = 0; i < len; i += 3.2) {
          box(spine, glow, 0, cap - 0.04, i - len / 2, half * 1.7, 0.12, 0.091)
          box(spine, pale, x, cap / 2, i - len / 2, 0.66, cap, 0.44)
        }
      if (span > half + 0.1) wing(door, (s * (span + half)) / 2, span - half, h, c, kind, false)
      if (panorama) continue
      box(door, dark, x, cap / 2, 0.368, 0.78, cap, 0.83)
      box(door, pale, x, cap * 0.494, 0.74, 0.526, cap * 0.976, 0.218)
      box(door, glow, x - s * 0.202, cap * 0.548, 0.861, 0.079, cap * 0.869, 0.062)
      rod(door, pale, [x - s * 1.02, cap, 0.683], [x, cap - 1.32, 0.683], 0.195, 0.195, 6)
      rod(door, glow, [x - s * 0.92, cap, 0.87], [x, cap - 1.21, 0.87], 0.032)
      box(door, mid, x, 0.31, 0.53, 0.944, 0.62, 1.12)
    }
    if (!panorama) {
      box(door, pale, 0, cap, 0.456, 2 * half + 0.55, 0.38, 0.69)
      box(door, glow, 0, cap - 0.219, 0.611, 2 * half - 0.5, 0.058, 0.273)
    }
    if ([337, 338].includes(exit.id)) {
      // A hazard is legible on the approach, before the server hands off.
      for (const side of [-1, 1]) {
        const post = group(door, side * 3.42, 2.41, 1.03)
        box(post, '#411f25', 0, 0, 0, 0.79, 1.41, 0.14)
        if (exit.id === 338) {
          for (let i = 0; i < 6; i++)
            box(
              post,
              i === 2 ? '#ff8051' : '#fbe9c9',
              0,
              0.481 - i * 0.194,
              0.113,
              i === 2 ? 0.56 : 0.32,
              0.107,
              0.056,
            )
        } else {
          orb(post, '#fb994c', 0, 0, 0.1, 0.302, 0.351, 0.116)
          box(post, ink, 0, 0, 0.23, 0.079, 0.493, 0.064)
        }
        halo(post, 0, 0, 0.328, '#ff722a', 3, 3, 0.28)
      }
    }
    if (!hall && !(id === 316 && d === 'S') && id !== 336) {
      const sign = group(door, 0, exit.id === 351 ? 5.64 : panorama ? 6.77 : cap - 0.58, 0.89)
      box(sign, dark, 0, 0, 0, 4.28, 0.755, 0.258)
      lettering(sign, d + ' · ' + exit.title, 0, 0, 0.142, 4.13, 6.8, '#15212d', glow, false)
    }
  } else wing(door, 0, span * 2, h, c, kind, true)
}

function arcade(p, r, c) {
  if (r.id === 325) {
    halo(p, 0, 1.64, 12.54, '#ffbe70', 10, 3, 0.47)
    pool(p, 0, 0.046, 8.81, '#ffcb66', 7, 16, 0.32)
  }
  const [dark, mid, pale, glow] = c
  for (const side of [-1, 1]) {
    const x = side * 5.69
    box(p, dark, x, 3.07, 0, 0.49, 6.17, 26)
    box(p, pale, x - side * 0.26, 1.04, 0, 0.167, 0.087, 26)
    box(p, glow, x - side * 0.26, 0.35, 0, 0.122, 0.052, 26)
    for (const v of [2, 2.13, 4.15]) box(p, pale, side * v, 0.015, 0, 0.048, 0.021, 26)
    for (let i = 0; i < 4; i++) {
      const a = group(p, 0, 0, (i - 1.5) * 6.5)
      const tint =
        r.id === 325 ? '#ffd997' : r.id === 328 ? ['#fc87b4', '#ffc77e', '#80efff', '#9c93ff'][i] : glow
      box(a, mid, x, 2.77, 0, 1.05, 5.31, 0.93)
      rod(a, pale, [side * 5.3, 3.3, 0], [side * 3.68, 5.95, 0], 0.213, 0.195)
      rod(a, tint, [side * 5.27, 3.26, 0.21], [side * 3.62, 5.97, 0.21], 0.045)
      box(a, tint, x - side * 0.55, 2.18, 0, 0.082, 2.38, 0.18)
      box(a, 0x688b86, x, 2.81, 2.77, 0.555, 3.15, 3.66)
      box(a, tint, side * 1.46, 5.93, 0, 2.27, 0.1, 0.152)
      box(a, mid, side * 2.53, 5.9, 0, 5.65, 0.35, 0.272)
      box(a, pale, x - side * 0.55, 1.05, 0, 0.21, 0.27, 0.58)
      pool(a, x - side * 0.92, 0.028, 0, tint, 3.92, 3, 0.32)
    }
  }
  box(p, dark, 0, 6.31, 0, 12, 0.61, 26)
}
export function interior(root, r, rand) {
  const shell = group(root),
    p = group(root),
    moving = group(root)
  const id = r.id,
    live = []
  if (id === 334 || id === 352) voids(p, moving, r, rand, live)
  else {
    const kind = names[id - 313],
      c = finishes[kind]
    const [w, d] = limits(id)
    const height =
      id === 341 || id === 342
        ? 10.4
        : id === 332 || id === 315
          ? 12.6
          : [339, 335, 340, 319, 347].includes(id)
            ? 5.85
            : [320, 322, 337, 338].includes(id)
              ? 6.68
              : 8.37
    pavement(shell, r, c, kind, rand)
    if (gallery(id)) arcade(shell, r, c)
    else {
      if (id !== 351) {
        for (const dir of directions) {
          const ns = 'NS'.includes(dir)
          passage(shell, r, dir, ns ? w : d, ns ? d : w, height, c, kind)
        }
        box(shell, c[0], 0, height + 0.35, 0, w * 2 + 0.48, 0.7, d * 2 + 0.48)
        if (![315, 313, 341, 342, 332].includes(id)) {
          for (let i = -2; i <= 2; i++) {
            const cap = group(shell, i * 0.382 * w, height - 0.15, 0)
            box(cap, c[1], 0, 0, 0, 0.53, 0.32, d * 1.97)
            box(cap, c[3], 0, -0.19, 0, 0.131, 0.069, 1.61 * d)
          }
        }
      }
      if (id <= 319) tower(p, moving, r, rand, live)
      else if (id <= 333) lab(p, moving, r, rand, live)
      else works(p, moving, r, rand, live)
    }
  }
  batch(shell, false)
  shell.traverse((o) => {
    o.userData.indoor = true
    o.castShadow = false
  })
  batch(p)
  return {
    root,
    update: (t, x, z, local) => {
      for (const f of live) f(t, x, z, local)
    },
  }
}
