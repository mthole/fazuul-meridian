// A miniature 3D set filmed into the north wall. Everything (including
// lip movement, cuts and caption placement) is sampled from the room clock.
// No guest or room objects are copied into the miniature.
import * as T from './three.js'
import {
  group,
  add,
  box,
  orb,
  cyl,
  gem,
  jewel,
  ring,
  rod,
  batch,
  destroy,
  seeded,
  brass,
  ink,
  steel,
  ion,
  light,
  bone,
  PI,
  tau,
} from './forms.js'
import { artifact } from './relic.js'
const clamp = (v) => Math.max(0, Math.min(v, 1))
const step = (a, b, t) => {
  const x = clamp((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}
const between = (t, a, b) => t >= a && t < b
const cream = '#ffdf92',
  rose = '#ff8771',
  teal = '#76f6d6',
  blue = '#9be1ff'
const takes = {
  835: [[0.86, 13.62]],
  836: [[0.76, 13.55]],
  837: [
    [0.7, 6.7],
    [8.3, 12.95],
  ],
  838: [
    [0.64, 4.55],
    [5.66, 10.57],
    [12.4, 18.36],
  ],
  840: [
    [0.66, 5.85],
    [7.5, 14.91],
  ],
  841: [
    [0.65, 9.84],
    [11, 16.1],
  ],
  842: [
    [0.63, 5.14],
    [7.4, 15.5],
  ],
  843: [[0.22, 19.67]],
  845: [
    [1.44, 5.25],
    [8.72, 13.9],
  ],
  846: [
    [0.92, 4.42],
    [6, 12.19],
  ],
  847: [[5.12, 13.57]],
  848: [[6.55, 13.67]],
}
// Split the actual quoted dialogue only after the scene has reached this
// viewer. The complete original stage directions remain in History.
export function subtitles(screening) {
  if (!screening) return []
  const { frame, text } = screening,
    phrases = []
  const lines = [...text.matchAll(/"([^"]+)"/g)]
  for (const [i, [, line]] of lines.entries()) {
    const timing = takes[frame]?.[i]
    if (!timing) continue
    const [a, b] = timing
    const speaker =
      frame === 838 && i === 0
        ? 'Aardvarb'
        : frame < 840
          ? 'Flisk'
          : frame < 845
            ? 'Guide'
            : frame === 847
              ? 'Announcer'
              : i === 0
                ? 'Left'
                : 'Right'
    const side = ['Left', 'Right'].includes(speaker) ? (i === 0 ? -1 : 1) : 0
    let words = line.split(' '),
      pieces = [],
      piece = ''
    const width = Math.min(82, Math.ceil(line.length / Math.ceil(line.length / 82)) + 7)
    for (const w of words) {
      if (piece.length > width * 0.55 && (/[!?,.]$/.test(piece) || piece.length + w.length > width)) {
        pieces.push(piece)
        piece = ''
      }
      piece += (piece ? ' ' : '') + w
    }
    if (piece.length < 18 && pieces.length) pieces[pieces.length - 1] += ' ' + piece
    else pieces.push(piece)
    let at = a
    const weights = pieces.map((s) => Math.max(26, s.length))
    const total = weights.reduce((l, r) => l + r, 0)
    for (const [j, words] of pieces.entries()) {
      const until = at + ((b - a) * weights[j]) / total
      phrases.push({ start: at, end: until, words, speaker, side })
      at = until
    }
  }
  return phrases
}
function lens(camera, x, y, z, d, tilt = 0) {
  camera.position.set(x, y + tilt, z + d)
  camera.lookAt(x, y, z)
}
function actor(set, side, color, short = false) {
  const root = group(set),
    body = group(root, 0, 1.57, 0),
    skin = group(body)
  orb(skin, color, 0, 0.42, 0, 0.927, short ? 0.76 : 1.024, 0.72)
  orb(skin, color, 0, -0.248, 0, 0.71, 0.66, 0.54)
  ring(skin, brass, 0, -0.628, 0, 0.597, 0.093, true)
  orb(skin, ink, 0, -0.646, 0, 0.599, 0.169, 0.598)
  const eyes = [],
    legs = []
  for (const j of [-1, 1]) {
    const eye = group(body, j * 0.32, 0.591, 0.656)
    orb(eye, light, 0, 0, 0, 0.238, 0.298, 0.139)
    orb(eye, ink, -side * 0.065, 0.037, 0.125, 0.106, 0.165, 0.046)
    orb(eye, light, -side * 0.065 + 0.031, 0.108, 0.165, 0.033)
    eyes.push(eye)
    for (let i = 0; i < 2; i++) {
      const x = j * (0.291 + i * 0.34)
      const foot = group(body, x, -0.673, 0)
      rod(foot, color, [0, 0, 0], [j * 0.09, -0.695, 0.08], 0.18, 0.126)
      orb(foot, color, j * 0.139, -0.745, 0.126, 0.2, 0.134, 0.286)
      legs.push(foot)
    }
    rod(skin, color, [j * 0.352, 1.282, 0], [j * 0.61, 1.684, 0.038], 0.092, 0.046)
    gem(skin, side < 0 ? cream : teal, j * 0.61, 1.721, 0.038, 0.131)
    if (short) orb(skin, brass, j * 0.811, 0.556, 0, 0.25, 0.21, 0.23)
  }
  if (short) orb(skin, 0xee9873, 0, 0.275, 0.685, 0.311, 0.176, 0.314)
  else {
    ring(skin, brass, 0, 1.092, 0, 0.646, 0.057, true)
    cyl(skin, ink, 0, 1.296, 0, 0.71, 0.341, 0.58)
    cyl(skin, side < 0 ? cream : teal, 0, 1.171, 0, 0.692, 0.074)
  }
  const lip = orb(body, ink, 0, short ? -0.065 : 0.092, 0.69, 0.261, 0.066, 0.076)
  const arm = group(body, -side * 0.516, -0.243, 0.32)
  rod(arm, color, [0, 0, 0], [-side * 0.72, -0.07, 0.1], 0.219, 0.135)
  const wrist = group(arm, -side * 0.72, -0.07, 0.1)
  rod(wrist, color, [0, 0, 0], [-side * 0.48, 0.38, 0.31], 0.142, 0.058)
  const hand = group(wrist, -side * 0.48, 0.38, 0.31)
  orb(hand, color, 0, 0, 0, 0.172, 0.19, 0.141)
  for (let i = 0; i < 3; i++)
    rod(hand, color, [0, 0, 0], [(i - 1) * 0.131, 0.3 - Math.abs(i - 1) * 0.07, 0], 0.067, 0.031)
  rod(skin, color, [side * 0.565, 0.137, 0.26], [side * 0.955, -0.43, 0.451], 0.222, 0.135)
  orb(skin, color, side * 0.912, -0.524, 0.461, 0.159, 0.156, 0.14)
  batch(skin, false)
  return {
    root,
    body,
    arm,
    wrist,
    hand,
    act(t, talking, stress, stride, wave = 0) {
      const b = Math.sin(4.8 * t + side)
      body.position.y = 1.57 + 0.058 * b + stride * 0.119 * Math.abs(Math.sin(9 * t))
      body.rotation.z = side * (0.04 * b + stress * 0.126)
      const wink = (t + side * 0.479 + 8) % 3.76
      for (const e of eyes) e.scale.y = wink < 0.13 ? 0.1 : 1 - 0.32 * stress
      lip.scale.y = 0.046 + talking * 0.263 + stress * 0.049
      lip.scale.x = 0.214 + stress * 0.084
      arm.rotation.z = -side * (0.175 + 0.072 * b + wave * 0.83)
      wrist.rotation.z = -side * (0.09 * b + wave * Math.sin(13 * t) * 0.59)
      legs.forEach((o, i) => (o.rotation.x = stride * 0.75 * Math.sin(t * 9 + PI * i * 0.86)))
    },
  }
}

function factory(scene, frame) {
  const still = group(scene),
    track = group(scene)
  scene.background = new T.Color(0x153249)
  scene.fog = new T.Fog(0x204a5e, 14, 35)
  box(still, 0x293847, 0, -0.16, 0, 94, 0.3, 39)
  for (let i = -8; i <= 8; i++) {
    const x = i * 3.1
    box(still, 0x395771, x, 4, -9, 0.66, 10, 2)
    cyl(still, brass, x + 1, 4, -9, 0.25, 11)
    for (let j = 0; j < 5; j++) box(still, j === 1 ? cream : teal, x, 3.5 + 0.84 * j, -7.91, 0.46, 0.16, 0.18)
    rod(still, steel, [x, 7, -9], [x + 2.2, 5.1, -9], 0.15)
    box(still, 0x5d7a89, x, -0.01, -1, 2.96, 0.061, 16)
    if (i % 2) {
      box(still, ink, x, 6.54, -2, 3.4, 0.38, 1.2)
      box(still, cream, x, 6.34, -2, 3.1, 0.12, 0.88)
    }
  }
  const workerRows = []
  for (let j = 0; j < 3; j++) {
    const row = group(scene)
    for (let i = -7; i <= 7; i++) {
      const x = i * 2.4
      const u = group(row, x, 1.9 + j, -4 - j * 1.42)
      const c = [0x73c8b2, 0xd19660, 0x8992d3][(i + j + 9) % 3]
      orb(u, c, 0, 0.226, 0, 0.556, 0.733, 0.45)
      for (const s of [-1, 1]) {
        orb(u, cream, 0.2 * s, 0.33, 0.414, 0.126, 0.167, 0.069)
        rod(u, c, [0, 0.01, 0], [s * 0.689, -0.461, 0.439], 0.157, 0.109)
      }
      cyl(u, brass, 0, 0.84, 0, 0.56, 0.118)
      box(still, steel, x, 1.19 + j, -3.36 - j * 1.42, 2.4, 0.41, 0.74)
      box(still, teal, x, 1.18 + j, -2.967 - j * 1.42, 1.92, 0.085, 0.051)
    }
    workerRows.push(batch(row, false))
    row.visible = frame === 835
  }
  for (let i = -12; i <= 12; i++) {
    const x = i * 1.34
    box(track, 0x6b93a1, x, 0.97, 1.37, 1.23, 0.24, 1.13)
    if (frame === 835 && i % 2) {
      gem(track, brass, x, 1.4, 1.42, 0.399)
      ring(track, cream, x, 1.4, 1.42, 0.422, 0.035)
    }
    box(still, ink, x, 0.61, 1.4, 1.35, 0.55, 1.04)
    box(still, i % 2 ? brass : teal, x, 0.64, 1.941, 0.896, 0.192, 0.071)
  }
  batch(still, false)
  batch(track, false)
  const left = actor(scene, -1, 0xde8864),
    right = actor(scene, 1, 0x72bba3),
    guest = actor(scene, 1, 0xbf7fb8, true)
  const a = artifact(scene, 37),
    b = artifact(scene, 49),
    c = artifact(scene, 51),
    mate = artifact(scene, 38),
    goal = artifact(scene, 52)
  const gleam = group(scene)
  for (let i = 0; i < 12; i++)
    box(gleam, i % 2 ? cream : teal, 0, 0, 0, 0.041, 3.71, 0.045).rotation.z = (PI * i) / 12
  batch(gleam, false)
  return (camera, t, beat, quiet) => {
    const move = quiet ? 0 : 1
    const reveal = frame === 837 ? step(9.1, 15, t) : frame === 838 ? 1 - step(3.1, 6.12, t) : 0
    const lock = step(2.65, 7.93, t),
      finish = step(9.6, 11.8, t)
    const tilt = frame === 835 ? 1 - step(2, 14, t) : 0
    lens(
      camera,
      (1.26 - tilt * 3.9) * tilt * move + reveal * 1.01,
      2.27 + 1.33 * tilt,
      -0.44,
      10.6 + tilt * 5.2 - reveal * (quiet ? 2.4 : 6.2),
      1.71 * tilt,
    )
    const beltTime = frame === 837 ? Math.min(4.91, t) : t
    track.position.x = ((1.26 * beltTime) % 2.68) * move
    workerRows.forEach((r, i) => {
      r.position.x = (i % 2 ? 1 : -1) * ((t * 0.62) % 2.4) * move
      r.position.y = 0.122 * Math.sin(5 * t + i) * move
    })
    left.root.position.set(-2.04, 0, 0.44)
    right.root.position.set(2.21, 0, 0.31)
    left.root.rotation.y = 0.23
    right.root.rotation.y = -0.251
    const enter = frame === 837 ? step(5.36, 8.54, t) : frame === 838 ? 1 : 0
    guest.root.visible = !!enter
    guest.root.position.set(6.21 - enter * 5.27, 0, 0.92)
    guest.root.scale.setScalar(0.84 + 0.14 * reveal)
    const strain = frame === 836 ? Math.sin(lock * PI) : frame === 838 ? Math.sin(finish * PI) : 0
    const wave = frame === 836 ? step(10.47, 11.46, t) - step(14, 15.12, t) : 0
    left.act(t, 0, strain + wave * 0.68, 0, wave)
    right.act(t, 0, strain, 0)
    guest.act(t, frame === 838 && t < 4.57 ? beat : 0, 0, Math.sin(enter * PI), 0.15)
    if (frame === 838) {
      const warp = (1 - step(3.3, 4.75, t)) * Math.sin(t * 9) * move * 0.112
      guest.body.scale.set(1 + warp, 1 - warp, 1)
      guest.body.rotation.z += warp
    }
    const x = frame === 836 ? 1 - lock : frame === 838 ? 1 - finish : 0
    const height = frame === 837 ? 1.7 + step(0.17, 2.6, t) * 1.3 : 1.72 + strain * 0.26
    for (const [i, q] of [a, b, c, goal].entries()) {
      q.visible = [
        frame === 836 && lock < 0.935,
        frame >= 836 && (frame < 838 || finish < 0.932),
        (enter > 0.18 && finish < 0.934) || (frame === 837 && enter > 0.18),
        frame === 838 && finish >= 0.932,
      ][i]
      if (!q.visible) continue
      q.position.set(
        i === 2
          ? frame === 837
            ? guest.root.position.x - 0.85
            : 1.15 * x
          : i === 3
            ? 0
            : (i === 0 || frame === 838 ? -1 : 1) * x * 0.91,
        i === 2 && frame === 837 ? 1.45 : i === 3 ? 2.17 + step(11.8, 13, t) * 0.52 : height,
        1.55,
      )
      q.rotation.set(0.15 * Math.sin(t), t * 0.67 * move, -0.16 + 0.28 * strain * Math.sin(t * 14))
      q.scale.setScalar(i === 3 ? 1.51 : i === 2 ? 0.91 : 1.04)
    }
    mate.visible = a.visible
    if (mate.visible) {
      mate.position.copy(b.position)
      mate.rotation.copy(b.rotation)
      b.visible = false
    }
    gleam.visible = goal.visible
    gleam.position.set(0, goal.position.y, 1.04)
    gleam.rotation.z = 0.38 * t * move
    gleam.scale.setScalar(0.49 + step(11, 12.7, t) * 0.73 + 0.167 * Math.sin(t * 4) * move)
  }
}

function desert(scene, frame) {
  const still = group(scene),
    seed = seeded(84593)
  const night = frame === 842
  scene.background = new T.Color(night ? 0x342751 : 0xfaaa67)
  scene.fog = new T.Fog(night ? 0x725480 : 0xffc277, 16, 65)
  const dunes = new T.PlaneGeometry(140, 130, 152, 128)
  dunes.rotateX(-PI / 2)
  function high(x, z) {
    const hump =
      0.86 * Math.sin(0.344 * x + 0.19 * z + 0.62 * Math.sin(z * 0.44)) +
      0.48 * Math.sin(z * 0.7 + 0.07 * x * x * 0.13)
    return hump + 0.187 * Math.cos(0.917 * x - 0.56 * z) + 0.7
  }
  const pos = dunes.attributes.position
  for (let j = 0; j < pos.count; j++) pos.setY(j, high(pos.getX(j), pos.getZ(j)))
  dunes.computeVertexNormals()
  const field = add(
    still,
    new T.Mesh(dunes, new T.MeshStandardMaterial({ color: night ? 0x885590 : 0xce693e, flatShading: true })),
  )
  field.userData.solo = true
  for (let i = 0; i < 111; i++) {
    const x = seed() * 70 - 29,
      z = seed() * 39 - 28
    gem(still, night ? 0x4e3a76 : 0x913e35, x, high(x, z), z, 0.16 + seed() * 0.6, 0.12 + seed() * 0.34, 0.31)
  }
  if (frame === 840 || frame === 843) {
    for (let k = 0; k < 38; k++) {
      const x = seed() * 14 - 7,
        z = -2 - seed() * 19
      const h = 1.8 + seed() * 4.31,
        r = 0.49 + seed() * 0.87
      cyl(still, k % 2 ? 0xf0af63 : 0xb75c47, x, h * 0.5 - 1, z, r, h + 2, 0.852 * r, 8)
      cyl(still, 0x5a4358, x, h - 0.236, z, r * 0.93, 0.47, r * 0.93, 8)
      orb(still, k % 2 ? 0x247a89 : brass, x, h, z, r * 0.91, r * 0.9, r * 0.91)
      if (k % 4 === 0) {
        cyl(still, brass, x, h + 1.55, z, 0.077, 2.67)
        orb(still, cream, x, h + 2.89, z, 0.208)
      }
    }
  }
  if (frame === 841) {
    orb(still, 0xc05640, 1, 0.31, -2.49, 3.13, 2.09, 2.5)
    for (let i = 0; i < 3; i++) gem(still, 0x753d3a, 0.89 + i * 0.3, 2.45, -2.5, 0.17, 0.35, 0.14)
    for (let i = 0; i < 6; i++) {
      const x = i * 0.721 - 2.57,
        z = -14 + i * 0.7
      const rod = box(still, 0x935447, x, high(x, z), z, 0.15, 1.44, 0.108)
      rod.rotation.z = -0.7 + i * 0.24
    }
  }
  if (night) {
    for (let i = 0; i < 25; i++) {
      const x = (i % 7) * 4 + seed() * 2 - 10,
        z = -1 - Math.floor(i / 7) * 5
      const h = seed() * 4 + 1.82,
        y = high(x, z)
      const pillar = group(still, x, y - 0.56, z)
      pillar.rotation.z = seed() * 0.41 - 0.23
      box(pillar, 0x272140, 0, h / 2, 0, 1.36, h, 1.18)
      gem(pillar, 0x485986, 0, h, 0, 1.01, 0.63, 0.891).rotation.y = 0.74
      for (let j = 0; j < 3; j++)
        box(
          pillar,
          j === 0 ? blue : 0x746d96,
          0,
          h - 0.48 - j * 0.365,
          0.606,
          0.48 - j * 0.065,
          0.056,
          0.062,
        ).rotation.z = 0.39 - j * 0.398
    }
    for (let i = 0; i < 93; i++)
      orb(still, cream, seed() * 71 - 32, 4 + seed() * 16, -32, 0.053 + seed() * 0.055)
  }
  const sun = orb(scene, night ? blue : '#fff2ad', 0, 0, 0, night ? 2.13 : 3.1)
  const dust = []
  for (let i = 0; i < 33; i++) {
    const mote = jewel(scene, i % 3 ? cream : light, 0, 0, 0, 0.036, 0.031, 0.032)
    dust.push([mote, seed() * 40, seed() * 5.1, seed() * 16 - 6])
  }
  batch(still, false)
  return (camera, t, beat, quiet) => {
    const u = quiet ? 0.5 : t / 20
    const x =
      frame === 840
        ? -2 + step(0.15, 0.79, u) * 25
        : frame === 841
          ? 1.48 * Math.sin(t * 0.49) * (quiet ? 0 : 1)
          : night
            ? -13 + u * 26
            : 4 - 4.9 * u
    const y = frame === 841 ? 2.78 : night ? 3.2 : 3.97
    const z = frame === 841 ? 14 - u * 25 : night ? 9 : 13 + u * 2.18
    const aim = frame === 840 ? x + u * 6 : frame === 841 ? -0.481 : night ? x + 0.12 : 0
    camera.position.set(x, y + 1.69, z)
    camera.lookAt(aim, y, z - 12)
    sun.position.set(x + (night ? -9 : 12), night ? 8.62 : 9.65, z - 36)
    for (const [m, a, b, c] of dust)
      m.position.set(x + ((a + t * (quiet ? 0.138 : 2.2)) % 40) - 20, b + Math.sin(a + t) * 0.26, z - 9 + c)
  }
}

function saloon(scene, frame) {
  const still = group(scene)
  scene.background = new T.Color(0x74344a)
  scene.fog = new T.Fog(0x8d454b, 12.5, 30)
  box(still, 0x51334e, 0, -0.24, 0, 46, 0.471, 36)
  for (let i = -14; i <= 14; i++) {
    box(still, i % 2 ? 0x723744 : 0x63354a, i, 0.018, 0, 0.974, 0.046, 25)
    box(still, 0x9a4e3f, i, 4, -9.61, 0.91, 8, 0.81)
    if (i % 4 === 0) {
      cyl(still, brass, i, 6.13, -5, 0.049, 5.47)
      cyl(still, 0xaa5156, i, 4.46, -5, 0.81, 0.52, 0.354)
      orb(still, cream, i, 4.13, -5, 0.24)
    }
  }
  for (const x of [-7.66, -5.64]) {
    box(still, brass, x, 2.1, -6, 0.32, 4.27, 0.32)
    box(still, ink, -6.65, 2, -6.03, 1.92, 4, 0.25)
  }
  box(still, cream, -6.65, 4.16, -6, 2.18, 0.165, 0.31)
  function table(x, z, r) {
    cyl(still, steel, x, 0.64, z, 0.21, 1.29)
    cyl(still, ink, x, 0.17, z, 0.588, 0.2)
    cyl(still, 0xa86743, x, 1.27, z, r, 0.21)
    cyl(still, brass, x, 1.347, z, r + 0.008, 0.059)
    for (let i = 0; i < 3; i++) cyl(still, 0x653f4a, x + 0.28 - i * 0.42, 1.382, z + 0.48, 0.164, 0.018)
  }
  table(0, 0, 1.59)
  const crowd = []
  for (const i of [-2, -1, 0, 1, 2]) {
    table(i * 3.83, -4.71, 1.213)
    for (const s of [-1, 1]) {
      const q = group(scene)
      orb(q, i % 2 ? 0x6fa3a7 : 0xab865e, 0, 1.54, 0, 0.71, 1.16, 0.58)
      for (const j of [-1, 1]) {
        orb(q, cream, j * 0.226, 1.919, 0.533, 0.112, 0.165, 0.031)
        rod(q, 0x768594, [0, 1.47, 0], [j * 0.26, 0.18, 0], 0.327, 0.145)
      }
      crowd.push({ q: batch(q, false), x: i * 3.83 + s * 1.29, z: -4.9 + s * 0.42, s })
    }
  }
  batch(still, false)
  const left = actor(scene, -1, 0xdb7463),
    right = actor(scene, 1, 0x69bdb6)
  const chairs = [-1, 1].map((s) => {
    const g = group(scene)
    box(g, brass, 0, 0.64, 0, 1.34, 0.22, 1.29)
    box(g, 0x593142, 0.62 * s, 1.35, 0, 0.17, 1.56, 1.29)
    for (const dx of [-1, 1]) for (const dz of [-1, 1]) cyl(g, steel, 0.53 * dx, 0.33, 0.49 * dz, 0.079, 0.67)
    return batch(g, false)
  })
  const weapon = artifact(scene, 60)
  const goods = [47, 1, 9, 33, 21, 3, 4, 2].map((k) => artifact(scene, k))
  const ray = box(scene, cream, 0, 1.78, 0, 6.8, 0.064, 0.064)
  return (camera, t, beat, quiet) => {
    const run = frame === 846 ? step(12.17, 16.58, t) : 0
    const flip = frame === 847 ? step(0.42, 1.87, t) : 0
    const up = frame === 848 ? step(0, 4.65, t) : 0
    const reach = frame === 847 ? step(4.93, 8.75, t) - step(10.85, 15.34, t) : 0
    const move = quiet ? 0 : 1
    const easing =
      frame === 845 ? 0 : frame === 846 ? step(0.11, 0.97, t) : frame === 848 ? 1 - step(13, 16, t) : 1
    const track = (frame === 847 ? 1 - step(2.6, 5.71, t) : run) * move
    lens(camera, -track * 2.86, 1.64 + 0.22 * easing, -0.28, 8.7 + track * 2.37 + reach * 0.83, 1.029)
    left.root.position.set(-2.03 - run * 3.06, -0.13 + 0.17 * easing, -0.028 - run * 0.72)
    if (frame === 847)
      left.root.position.set(
        -5.09 + 2.67 * flip,
        0.12 + Math.sin(flip * PI) * 2.23 * move,
        -0.75 + flip * 0.77,
      )
    if (frame === 848) left.root.position.set(-2.42 + up * 0.39, 0.17 * up - 0.13, 0)
    // Pivot around the torso. Keep the actor inside the frame, even on a slow machine.
    left.root.rotation.z =
      frame === 847 ? (quiet ? 0.96 : PI * 2 + 0.96) * flip : frame === 848 ? 0.96 * (1 - up) : 0
    left.root.rotation.y = 0.44 + run * 4.07
    right.root.position.set(2.09 - reach * 1.62, 0.17 * easing - 0.13, -0.294 - reach * 0.79)
    right.root.rotation.y = -0.41
    const slap =
      frame === 845
        ? step(7.27, 7.7, t) - step(7.72, 8, t)
        : frame === 846
          ? step(7.77, 8.53, t) - step(8.58, 8.78, t)
          : 0
    const who = frame === 848 || (frame < 847 && t < 5)
    left.act(t, who ? beat : 0, frame < 847 ? 0.81 : 0.11, Math.sin(run * PI), frame === 845 ? 0.34 : 0.11)
    right.act(t, !who && frame < 847 ? beat : 0, frame < 847 ? 0.72 : 0.1, 0, slap)
    right.body.rotation.z += 0.48 * reach
    chairs.forEach((q, i) => q.position.set((i ? 1 : -1) * (2.37 + 0.96 * easing), 0, -0.21))
    weapon.visible = frame === 847 || (frame === 846 && t > 8.6)
    weapon.position.set(0.59 - reach * 0.42, 1.98 + 0.39 * Math.sin(step(2.39, 4.23, t) * PI), 0.61)
    weapon.scale.setScalar(0.86)
    weapon.rotation.z = PI / 2
    ray.visible = frame === 847 && between(t, 0.33, 0.59)
    ray.position.x = -2.03
    for (const [i, o] of goods.entries()) {
      const go = frame === 847 ? step(0.55 + i * 0.047, 1.973 + i * 0.124, t) : frame === 848 ? 1 : 0
      o.visible = i === 0 || go > 0
      let x = -4.77 + (i === 0 ? 4.24 : Math.sin(i * 4.41) * 2.89) * go
      let z = 0.65 + go * (1.39 + 0.66 * Math.cos(i * 2.4))
      let y = 1.73 - 1.4 * go + Math.sin(PI * go) * (2.11 + i * 0.092) * move
      if (frame < 847) {
        x = left.root.position.x + 1.24
        y = 1.81 + 0.124 * Math.sin(5 * t)
      }
      const collect = frame === 847 ? step(7.56, 9.12, t) : frame === 848 ? 1 : 0
      if (i === 0 && collect) {
        x += (right.root.position.x - 0.91 - x) * collect
        y += 1.32 * collect
        z -= 1.52 * collect
      }
      o.position.set(x, y, z)
      o.scale.setScalar((i ? 0.481 : 0.692) * (frame === 848 && i ? 1 - step(i * 0.48, 2 + i * 0.48, t) : 1))
      o.rotation.set(0.24, 2.68 * go + i, 0.31 + go * PI * move)
    }
    crowd.forEach(({ q, x, z, s }, i) => {
      const busy = frame === 848 ? Math.sin(step(i * 0.11, 5 + i * 0.38, t) * PI) : 0
      q.position.set(x + (-3 - x) * busy, 0.133 * Math.sin(t * 3 + i) + busy * 0.24, z + 5.35 * busy)
      q.rotation.z = s * (0.21 + 0.151 * Math.sin(4 * t + i) * move)
    })
  }
}

// One offscreen pass at 24 fps while the hall is occupied. Releasing the set
// also releases its depth attachment, cast instances and screen material.
export function projector(root, screening) {
  const frame = screening?.frame
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(40, 16 / 9, 0.1, 94)
  const small = innerWidth < 700
  const target = new T.WebGLRenderTarget(small ? 576 : 960, small ? 324 : 540, { depthBuffer: true })
  target.texture.colorSpace = T.LinearSRGBColorSpace
  const uniforms = {
    picture: { value: target.texture },
    clock: { value: 0 },
    opening: { value: 1 },
    white: { value: 0 },
  }
  const screen = add(
    root,
    new T.Mesh(
      new T.PlaneGeometry(14.13, 7.95),
      new T.ShaderMaterial({
        uniforms,
        vertexShader: `varying vec2 at;
        void main(){
          at=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
        fragmentShader: `uniform sampler2D picture;
        uniform float clock, opening, white;
        varying vec2 at;
        void main(){
          vec2 pivot=at-.5;
          float r=length(pivot);
          float gate=1.-smoothstep(opening-.032,opening,r);
          float flake=fract(sin(dot(floor(at*vec2(760.,420.)),vec2(19.231,2.98))+clock)*4849.9);
          vec3 color=texture2D(picture,at).rgb;
          color=mix(color*1.115,vec3(1.,.89,.66),white);
          color*=1.04-r*r*.69+.026*cos(at.y*892.)+flake*.031;
          gl_FragColor=vec4(mix(vec3(.025,.018,.055),color,gate),1.);
          #include <colorspace_fragment>
        }`,
      }),
    ),
    0,
    5.533,
    -10.86,
  )
  screen.userData.solo = true
  screen.name = 'movie-' + (frame ?? 'iris')
  screen.userData.release = () => {
    target.dispose()
    destroy(scene)
  }
  const captions = subtitles(screening)
  add(scene, new T.HemisphereLight(0xffefde, 0x879ec4, 1.85))
  add(scene, new T.DirectionalLight(0xffdeb3, 2.23), -7, 10, 8)
  add(scene, new T.DirectionalLight(0xaac6ff, 1.4), 5, 2, -6)
  const set = !frame
    ? null
    : frame < 840
      ? factory(scene, frame)
      : frame < 845
        ? desert(scene, frame)
        : saloon(scene, frame)
  if (!frame) {
    scene.background = new T.Color(0xbb9268)
    lens(camera, 0, 0, 0, 10)
    for (let i = 0; i < 4; i++) ring(scene, i % 2 ? cream : ink, 0, 0, 0, 1.87 + i * 0.48, 0.04)
    box(scene, ink, 0, 0, 0, 15, 0.04, 0.01)
    box(scene, ink, 0, 0, 0, 0.04, 9, 0.01)
  }
  let last = -1
  return (renderer, t, beat = 0, quiet = false) => {
    const stamp = Math.floor(t * (quiet ? 12 : 24))
    if (stamp !== last) {
      last = stamp
      set?.(camera, t, beat, quiet)
      uniforms.clock.value = quiet ? 0 : stamp
      uniforms.opening.value = frame ? 0.79 : step(0.57, 3.75, t) * 0.766
      uniforms.white.value =
        frame === 843 ? 0.89 * step(18.72, 19.63, t) : frame && t < 0.41 ? 0.34 * (1 - step(0, 0.4, t)) : 0
      const previous = renderer.getRenderTarget()
      const shadow = renderer.shadowMap.enabled
      try {
        renderer.shadowMap.enabled = false
        renderer.setRenderTarget(target)
        renderer.render(scene, camera)
      } finally {
        renderer.setRenderTarget(previous)
        renderer.shadowMap.enabled = shadow
      }
    }
    return captions.find((c) => between(t, c.start, c.end))
  }
}
