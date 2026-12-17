import * as T from './three.js'
import { PI, tau, group, orb, gem, jewel, rod, ring, box, cyl, seeded, batch, add } from './forms.js'
import { ease, envelope } from './acting.js'
import { port } from './port.js'

// Miniatures appear only to the thinker. Each is a small scene built in
// front of the night sky. The edge and the moving subject have real depth.
const apricot = '#ffb56f',
  ice = '#7ff8f1',
  gold = '#ffe5a1',
  paper = '#fff6da',
  iris = '#ce9dff'
const shadow = '#101632',
  cobalt = '#284a7e',
  bronze = 0xd49953,
  teal = 0x248286
const sight = new T.Vector3()
function sky(root, zenith, horizon) {
  const disc = new T.CircleGeometry(1.005, 80)
  const color = []
  for (let i = 0; i < disc.attributes.position.count; i++) {
    const y = disc.attributes.position.getY(i)
    const c = new T.Color(zenith).lerp(new T.Color(horizon), 0.5 - 0.5 * y)
    color.push(...c.toArray())
  }
  disc.setAttribute('color', new T.Float32BufferAttribute(color, 3))
  const plane = add(root, new T.Mesh(disc, new T.MeshBasicMaterial({ vertexColors: true })))
  plane.userData.solo = true
}
function windowFrame(root, kind) {
  const sand = kind === 'statues'
  const lower =
    kind === 'port'
      ? '#fe7053'
      : kind === 'tower'
        ? '#eb6155'
        : sand
          ? '#ffc276'
          : kind === 'hunter'
            ? '#9b3364'
            : '#353268'
  const field = group(root, 0, 0, -0.37)
  sky(field, kind === 'port' ? '#242055' : sand ? '#493057' : '#070d2d', lower)
  const rim = group(field)
  ring(rim, shadow, 0, 0, 0, 1.019, 0.058)
  ring(rim, gold, 0, 0, 0.051, 1.035, 0.014)
  ring(rim, ice, 0, 0, 0.042, 0.96, 0.007)
  const rnd = seeded(141)
  for (let i = 0; i < 53; i++) {
    const a = rnd() * tau,
      r = Math.sqrt(rnd()) * 0.905
    const x = Math.sin(a) * r,
      y = Math.cos(a) * r
    const big = i % 11 === 2
    orb(rim, big ? gold : paper, x, y, 0.014, big ? 0.016 : 0.005 + rnd() * 0.006)
    if (big) box(rim, gold, x, y, 0.012, 0.008, 0.078, 0.006)
  }
  batch(rim, false)
  const dial = group(field)
  for (let i = 0; i < 36; i++) {
    const t = (tau * i) / 36
    if (i % 9 === 0) jewel(dial, apricot, 1.066 * Math.cos(t), 1.066 * Math.sin(t), 0.05, 0.052, 0.052, 0.06)
    else
      box(
        dial,
        i % 3 === 0 ? gold : iris,
        Math.cos(t),
        Math.sin(t),
        0.035,
        0.021,
        i % 3 === 0 ? 0.077 : 0.032,
        0.012,
      ).rotation.z = t + PI / 2
  }
  batch(dial, false)
  return dial
}
function tower(stage) {
  const moon = group(stage, -0.384, 0.311, -0.297)
  orb(moon, gold, 0, 0, 0, 0.323, 0.323, 0.015)
  ring(moon, apricot, 0, 0, 0.016, 0.373, 0.009)
  const base = group(stage, 0, -0.002, -0.12)
  cyl(base, shadow, 0, -0.096, 0, 0.27, 1.19, 0.164, 8)
  cyl(base, '#080e22', 0, -0.72, 0, 0.361, 0.18, 0.267, 8)
  for (let i = 0; i < 8; i++) {
    const q = group(base)
    q.rotation.y = (tau * i) / 8
    rod(q, '#475177', [0, -0.68, 0.277], [0, 0.49, 0.165], 0.021, 0.014)
    for (let j = 0; j < 4; j++)
      box(
        q,
        j === 1 && i % 2 === 0 ? gold : '#5497ac',
        0,
        -0.47 + j * 0.15,
        0.258 - j * 0.014,
        0.068,
        0.053,
        0.02,
      )
  }
  for (const h of [0.281, 0.34, 0.513]) cyl(base, '#d5c3a4', 0, h, 0, 0.263, 0.032, 0.24, 12)
  cyl(base, '#0e2136', 0, 0.421, 0, 0.221, 0.177, 0.221, 12)
  cyl(base, shadow, 0, 0.594, 0, 0.212, 0.141, 0.081, 12)
  rod(base, gold, [0, 0.625, 0], [0, 0.871, 0], 0.015)
  batch(base, false)
  const mirror = group(base, 0, 0.424, 0)
  for (let i = 0; i < 12; i++) {
    const q = group(mirror)
    q.rotation.y = (i * tau) / 12
    box(q, i % 3 === 0 ? paper : i % 3 === 1 ? '#7db8ec' : ice, 0, 0, 0.228, 0.104, 0.119, 0.028)
  }
  batch(mirror, false)
  const tip = jewel(base, ice, 0, 0.858, 0, 0.036, 0.064, 0.036)
  const clouds = []
  for (let i = 0; i < 4; i++) {
    const q = group(stage, (i % 2 ? 1 : -1) * (0.438 + (i >> 1) * 0.062), -0.49 + 0.226 * i, -0.274)
    for (let j = 0; j < 3; j++)
      orb(q, '#ffd3af', j * 0.087 - 0.09, 0.025 * (j % 2), 0, 0.176 - j * 0.019, 0.014 + j * 0.005, 0.01)
    batch(q, false)
    clouds.push(q)
  }
  return (t) => {
    base.rotation.set(0.077, 0.33 + t * 1.51, 0)
    mirror.rotation.y = t * 4.35
    tip.scale.set(0.047, 0.069, 0.036).multiplyScalar(0.955 + 0.28 * Math.sin(t * tau * 2))
    clouds.forEach((q, i) => (q.position.x = (i % 2 ? 1 : -1) * (0.46 + 0.069 * Math.sin(4 * t + i))))
  }
}
function coils(stage) {
  const tunnel = group(stage, 0, 0, -0.18)
  for (let i = 0; i < 5; i++) {
    const r = 0.794 - i * 0.117
    ring(tunnel, i % 2 === 0 ? cobalt : '#7175a1', 0, 0.026 * i, -i * 0.032, r, 0.018)
    for (const s of [-1, 1]) box(tunnel, apricot, s * 0.899 * r, -0.212 + r * 0.157, 0, 0.039, 0.085, 0.041)
  }
  for (const s of [-1, 1])
    rod(tunnel, '#acacdd', [s * 0.15, -0.077, -0.126], [s * 0.56, -0.625, 0], 0.018, 0.021)
  cyl(tunnel, teal, -0.492, -0.16, 0.044, 0.048, 0.345, 0.207, 9)
  ring(tunnel, ice, -0.492, 0.013, 0.044, 0.207, 0.018, true)
  box(tunnel, '#1c2947', 0.435, -0.28, 0.071, 0.255, 0.265, 0.122)
  for (let j = 0; j < 3; j++)
    box(tunnel, j === 0 ? gold : ice, 0.366 + j * 0.068, -0.23, 0.15, 0.041, 0.058, 0.023)
  batch(tunnel, false)
  const loops = []
  for (let j = 0; j < 4; j++) {
    const q = group(stage, 0, -0.268 + j * 0.161, 0.126)
    const dark = ring(q, '#6c83b8', 0, 0, 0, 0.27, 0.021, true)
    const lit = ring(q, gold, 0, 0, 0, 0.272, 0.026, true)
    const dot = orb(q, ice, 0.27, 0, 0, 0.046)
    loops.push({ q, lit, dark, dot })
  }
  return (t) => {
    tunnel.rotation.z = 0.052 * Math.cos(t * 4)
    loops.forEach(({ q, lit, dark, dot }, i) => {
      q.rotation.x = 0.68
      const a = t * tau * 1.61 + i * 0.9
      dot.position.set(0.263 * Math.sin(a), 0, 0.263 * Math.cos(a))
      lit.visible = t > 0.055 + i * 0.105
      dark.visible = !lit.visible
      q.position.y = -0.289 + i * 0.186 + 0.018 * Math.sin(4 * t + i)
    })
  }
}
function probe(stage) {
  const irisFrame = group(stage, 0, 0, -0.15)
  for (let i = 0; i < 20; i++) {
    const a = (tau * i) / 20
    const u = group(irisFrame)
    u.rotation.z = a
    jewel(u, i % 2 ? teal : 0x8675b5, 0, 0.496, 0, 0.103, 0.309, 0.108)
    orb(u, i % 2 ? ice : gold, 0, 0.825, 0, 0.025)
  }
  ring(irisFrame, iris, 0, 0, 0.074, 0.653, 0.009)
  batch(irisFrame, false)
  const eye = group(stage)
  orb(eye, paper, 0, 0, 0, 0.401, 0.313, 0.132)
  ring(eye, apricot, 0, 0, 0.065, 0.365, 0.027).scale.y *= 0.81
  const pupil = group(eye, 0, 0, 0.124)
  orb(pupil, shadow, 0, 0, 0, 0.156, 0.166, 0.075)
  ring(pupil, ice, 0, 0, 0.039, 0.145, 0.02)
  orb(pupil, iris, 0.046, 0.049, 0.077, 0.032)
  const arc = group(stage, 0, 0, 0.233)
  for (let i = -1; i <= 1; i++) jewel(arc, i === 0 ? gold : ice, 0.179 * i, -0.562, 0, 0.041, 0.082, 0.052)
  return (t) => {
    irisFrame.rotation.z = t * 1.5
    pupil.position.x = 0.103 * Math.sin(t * 9)
    eye.scale.y = 0.17 + 0.83 * ease(0.01, 0.252, t)
    arc.rotation.z = t * 1.57 - 0.72
  }
}
function hunter(stage) {
  const hunter = group(stage, 0.277, 0.17, -0.046)
  const jaws = []
  for (const s of [-1, 1]) {
    const jaw = group(hunter)
    jaw.scale.y = s
    orb(jaw, 0xb8d8e5, 0, 0.176, 0, 0.389, 0.188, 0.286)
    if (s > 0) orb(jaw, shadow, -0.14, 0.132, 0.24, 0.155, 0.066, 0.025)
    if (s > 0) orb(jaw, '#ff7944', -0.154, 0.132, 0.271, 0.057, 0.032, 0.017)
    for (let i = 0; i < 5; i++) cyl(jaw, paper, -0.277 + i * 0.118, 0.008, 0.08, 0.008, 0.131, 0.054, 5)
    if (s > 0) {
      rod(jaw, ice, [0.08, 0.23, 0], [0.17, 0.583, 0], 0.016)
      orb(jaw, apricot, 0.17, 0.584, 0, 0.057)
    }
    jaws.push(jaw)
  }
  const prey = group(stage, -0.347, -0.219, 0.062)
  cyl(prey, 0xe5a96e, 0, 0, 0, 0.104, 0.422)
  box(prey, teal, 0, -0.234, 0, 0.244, 0.241, 0.244)
  ring(prey, ice, 0, 0.126, 0, 0.112, 0.016, true)
  batch(prey, false)
  return (t) => {
    const lunge = ease(0.39, 0.63, t) * (1 - ease(0.75, 1, t))
    hunter.position.set(0.305 - 0.39 * lunge, 0.177 - 0.238 * lunge, 0.127 * lunge)
    hunter.rotation.z = 0.45
    jaws.forEach((q, i) => (q.rotation.z = (i ? -1 : 1) * (0.16 + 0.259 * Math.sin(PI * t) - 0.304 * lunge)))
    prey.rotation.set(0.27, t * 2, -0.51 + 0.86 * t)
    prey.position.x = -0.386 + 0.086 * Math.sin(5 * t)
    prey.scale.setScalar(1 - 0.71 * lunge)
  }
}
function statues(stage) {
  const mesa = group(stage, 0, -0.194, -0.159)
  orb(mesa, gold, -0.291, 0.542, -0.121, 0.3, 0.3, 0.02)
  for (let j = 0; j < 3; j++) {
    const q = orb(
      mesa,
      ['#a24253', '#dd7258', '#fcad68'][j],
      0,
      0.153 - j * 0.205,
      -0.064 + j * 0.065,
      0.89 - 0.086 * j,
      0.166,
      0.056,
    )
    q.rotation.z = j === 0 ? -0.084 : 0.125
  }
  batch(mesa, false)
  const row = group(stage, -0.04, -0.209, 0.051)
  for (let i = 0; i < 4; i++) {
    const q = group(row, (i - 1.5) * 0.33, i * 0.095 - 0.139, 0.181 - 0.118 * i)
    q.scale.setScalar(1 - i * 0.074)
    cyl(q, 0x363452, 0, 0.192, 0, 0.141, 0.43, 0.089, 7)
    box(q, 0x222e4c, 0, 0.436, 0, 0.182, 0.184, 0.151)
    box(q, ice, 0, 0.427, 0.081, 0.109, 0.036, 0.012)
    box(q, gold, 0, 0.531, 0, 0.224, 0.036, 0.178)
    jewel(q, apricot, 0, 0.175, 0.114, 0.045, 0.076, 0.039)
    cyl(q, 0xe58b6f, 0, 0, 0, 0.151, 0.067, 0.151, 8)
  }
  batch(row, false)
  const trail = Array.from({ length: 10 }, (_, i) => orb(stage, gold, 0, 0, 0.227, 0.018))
  return (t) => {
    row.rotation.y = -0.39 + 0.58 * t
    trail.forEach((q, i) => {
      const n = i / 10
      q.position.set(0.235 - n * 0.77, -0.638 + 0.16 * n + 0.026 * Math.cos(i * 0.77), 0.221)
      q.visible = n < t * 1.51
    })
  }
}
function portal(stage, focused) {
  const distance = group(stage, 0, 0.01, -0.169)
  ring(distance, ice, 0, 0, 0, 0.713, 0.023)
  ring(distance, iris, 0, 0, 0.013, 0.611, 0.012)
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12
    jewel(distance, gold, 0.743 * Math.cos(a), 0.743 * Math.sin(a), 0.028, 0.032, 0.032, 0.019)
  }
  batch(distance, false)
  const echoes = Array.from({ length: focused ? 1 : 3 }, (_, i) => {
    const q = group(stage)
    const body = focused ? paper : '#565785'
    cyl(q, focused ? teal : body, 0, -0.235, 0, 0.257, 0.352, 0.207, 10)
    orb(q, body, 0, 0.107, 0, 0.318)
    orb(q, shadow, 0, 0.102, 0.158, 0.287, 0.189, 0.18)
    orb(q, ice, 0.072, 0.164, 0.315, 0.071, 0.024, 0.012)
    for (const s of [-1, 1]) cyl(q, gold, 0.307 * s, 0.108, 0, 0.069, 0.168)
    box(q, ice, 0, -0.259, 0.244, 0.099, 0.046, 0.028)
    if (!focused) q.scale.setScalar(0.52)
    batch(q, false)
    return q
  })
  return (t) => {
    distance.rotation.z = 0.88 * t
    echoes.forEach((q, i) => {
      q.rotation.y = 0.473 * Math.sin(t * 4 + i)
      if (!focused) {
        const a = (i * tau) / 3 + t * 4
        q.position.set(0.412 * Math.sin(a), 0.116 * Math.sin(5 * t + i), 0.157 * Math.cos(a))
      }
    })
  }
}
function particles(stage) {
  const gate = group(stage, 0, 0.029, -0.231)
  for (const s of [-1, 1]) {
    box(gate, ice, s * 0.38, 0, 0, 0.055, 1.03, 0.056)
    box(gate, apricot, 0, s * 0.49, 0, 0.711, 0.05, 0.058)
  }
  box(gate, '#090f26', 0, 0, -0.045, 0.746, 0.987, 0.03)
  batch(gate, false)
  const rnd = seeded(351)
  const dots = Array.from({ length: 34 }, (_, i) => {
    const m = orb(stage, i % 2 ? ice : paper, 0, 0, 0, 0.027)
    return { m, s: i % 2 ? 1 : -1, y: rnd() - 0.5, a: rnd() * tau }
  })
  return (t) => {
    gate.scale.setScalar(0.063 + 0.93 * ease(0.384, 0.81, t))
    dots.forEach(({ m, s, y, a }, i) => {
      const f = ease(0.023 + 0.17 * Math.sin(a), 0.49, t)
      const r = ease(0.479, 0.88, t)
      m.position.set(
        s * 0.63 * (1 - f) + 0.595 * Math.cos(a) * r,
        0.1 * Math.sin(i + t * 14) + y * (0.75 + 0.48 * r),
        0.12 * Math.cos(a + 7 * t),
      )
      m.scale.setScalar(0.01 + 0.037 * (1 - f) + 0.024 * (1 - r))
    })
  }
}
function cubes(stage, kind) {
  const dancers = kind === 'dancers',
    stars = kind === 'stars'
  function frame(size, tint) {
    const c = group(stage)
    c.scale.setScalar(size)
    for (let i of [-1, 1])
      for (let j of [-1, 1]) {
        box(c, tint, 0, i, j, 2, 0.041, 0.041)
        box(c, tint, i, 0, j, 0.041, 2, 0.041)
        box(c, tint, i, j, 0, 0.041, 0.041, 2)
        jewel(c, paper, i, j, 1, 0.078)
      }
    batch(c, false)
    return c
  }
  const center = frame(0.4, stars ? '#75bfff' : dancers ? gold : ice)
  const left = frame(0.137, iris),
    right = frame(0.15, stars ? '#75bfff' : apricot)
  const field = group(stage)
  if (dancers) {
    for (let i = 0; i < 2; i++) {
      const q = group(field, (i ? 1 : -1) * 0.176, 0.06, 0.08)
      orb(q, i ? ice : iris, 0, 0.11, 0, 0.116, 0.089, 0.09)
      orb(q, shadow, 0, 0.114, 0.064, 0.081, 0.038, 0.058)
      cyl(q, i ? teal : bronze, 0, -0.054, 0, 0.086, 0.149, 0.062, 7)
      for (const s of [-1, 1]) {
        rod(q, gold, [0, -0.068, 0], [s * 0.118, 0.082, 0], 0.02)
        rod(q, paper, [0, -0.094, 0], [s * 0.091, -0.238, 0], 0.022)
      }
      batch(q, false)
    }
  } else {
    const sun = orb(field, stars ? '#96ecff' : gold, 0, 0, 0, 0.103)
    for (let i = 0; i < 3; i++)
      ring(field, i === 1 ? ice : iris, 0, 0, 0, 0.163 + 0.086 * i, 0.009).rotation.x = 0.757 + 0.193 * i
    const rnd = seeded(396)
    for (let i = 0; i < 45; i++) {
      const a = 0.36 * i,
        r = 0.076 + i * 0.006
      orb(
        field,
        i % 2 ? paper : ice,
        r * Math.cos(a),
        rnd() * 0.053 - 0.027,
        r * Math.sin(a),
        0.008 + rnd() * 0.017,
      )
    }
    sun.scale.multiplyScalar(stars ? 1.57 : 1)
    batch(field, false)
  }
  const beam = stars
    ? Array.from({ length: 8 }, (_, i) => {
        const q = group(stage)
        q.rotation.z = (i * tau) / 8
        return box(q, '#75d6ff', 0, 0.561, 0, 0.024, 0.503, 0.023)
      })
    : []
  return (t) => {
    center.rotation.set(0.455 + 0.157 * Math.sin(t * 6), 0.265 + t * 1.01, 0.202)
    for (const [i, q] of [left, right].entries()) {
      const a = i * PI - 0.31 + t * 1.131
      q.position.set(Math.cos(a) * 0.721, Math.sin(a) * 0.671, 0.134 * Math.cos(7 * t))
      q.rotation.set(0.433 + t, t * 1.7, t * 0.68)
    }
    if (dancers)
      field.children.forEach((q, i) => {
        const a = i * PI + t * tau * 3
        q.position.y = 0.017 + 0.067 * Math.sin(a)
        q.rotation.z = 0.41 * Math.cos(a)
      })
    else field.rotation.set(0.43 + 0.184 * t, t * 2.5, 0.282)
    for (const q of beam) {
      const reach = 0.29 + 0.71 * Math.sin(t * 8) ** 2
      q.scale.y = 0.51 * reach
      q.position.y = 0.865 - 0.25 * reach
    }
  }
}

export function vision(root, kind, quiet) {
  const lens = group(root)
  lens.name = 'Vision'
  const dial = windowFrame(lens, kind)
  const builders = {
    port,
    coils,
    tower,
    probe,
    particles,
    galaxies: cubes,
    dancers: cubes,
    stars: cubes,
    hunter,
    statues,
    haze: (q) => portal(q, false),
    contact: (q) => portal(q, true),
  }
  const subject = group(lens)
  subject.matrixAutoUpdate = false
  const scene = builders[kind](subject, kind)
  lens.traverse((o) => {
    o.castShadow = o.receiveShadow = false
  })
  const q = new T.Quaternion()
  const panel = document.querySelector('dialog')
  const rect = {}
  return (p, eye, origin, hidden, side, seconds) => {
    const memory = seconds !== undefined
    const a = memory
      ? quiet
        ? 1
        : ease(0, 0.514, seconds)
      : ease(0.115, 0.279, p) * (1 - ease(0.795, 0.923, p))
    const dock = panel?.open && panel.dataset.page === 'thought' && panel.querySelector('#thoughtOrb')
    const permitted = !hidden && (!panel?.open || !!dock)
    lens.visible = permitted && a > 0.008
    if (!lens.visible) return permitted && (memory || p < 0.5) ? rect : undefined
    // Grow from the object, leaving the controls and face unobstructed in
    // either view. Narrow windows need the scene above the helmet.
    const tall = eye.aspect < 1.02
    const depth = 0.21
    const half = depth * Math.tan((eye.fov * PI) / 360)
    let radius = half * (tall ? Math.min(0.237, eye.aspect * 0.575) : 0.365)
    const x = tall ? 0 : side * Math.min(0.575 * eye.aspect, 0.81),
      y = tall ? 0.463 : 0.31
    if (dock) {
      // The rim sits a third of a radius behind the miniature's origin.
      // Project its physical diameter into the space just above the passage,
      // including camera offsets, safe areas and live changes of orientation.
      const b = dock.getBoundingClientRect()
      const f = (innerHeight * depth * 0.5) / half
      const size = b.width * 0.49
      radius = (size * depth) / (1.09 * f - size * 0.32)
      lens.position
        .set(((b.left + b.width / 2) / innerWidth) * 2 - 1, 1 - ((b.top + b.height / 2) / innerHeight) * 2, 0)
        .applyMatrix4(eye.projectionMatrixInverse)
      lens.position.multiplyScalar(-(depth + 0.32 * radius) / lens.position.z)
      lens.position.z = -depth
      rect.left = b.left
      rect.right = b.right
      rect.top = b.top
      rect.bottom = b.bottom
    } else lens.position.set(x * half, y * half, -depth)
    // The lens sits off the optical axis. Align its local depth with the
    // ray through the centre of the rim so near objects stay inside it.
    // This also accounts for the shifted projection beside an open sheet.
    if (dock) {
      const x = -lens.position.x / (depth + 0.32 * radius)
      const y = -lens.position.y / (depth + 0.32 * radius)
      subject.matrix.set(1, 0, x, x * 0.32, 0, 1, y, y * 0.32, 0, 0, 1, 0, 0, 0, 0, 1)
      subject.matrixWorldNeedsUpdate = true
    }
    lens.position.applyQuaternion(eye.quaternion).add(eye.position)
    if (!quiet) {
      sight.copy(origin).sub(eye.position).applyQuaternion(q.copy(eye.quaternion).invert())
      sight
        .multiplyScalar(-depth / Math.min(-0.25, sight.z))
        .applyQuaternion(eye.quaternion)
        .add(eye.position)
      lens.position.lerp(sight, 1 - a)
    }
    lens.quaternion.copy(eye.quaternion)
    lens.scale.setScalar(radius * (quiet ? 1 : a))
    const t = quiet
      ? 0.577
      : memory
        ? 0.86 * ease(0, 3.55, seconds) + 0.061 * Math.sin(seconds * 1.31)
        : ease(0.137, 0.889, p)
    dial.rotation.z = 0.67 * t
    scene(t, seconds, quiet)
    if (dock) return rect
    const r = (radius / half) * innerHeight * 0.585
    const cx = innerWidth * 0.5 + x * innerHeight * 0.5
    const cy = innerHeight * (1 - y) * 0.5
    rect.left = cx - r
    rect.right = cx + r
    rect.top = cy - r
    rect.bottom = cy + r
    return rect
  }
}
