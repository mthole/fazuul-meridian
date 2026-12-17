import * as T from './three.js'
import { group, box, cyl, orb, jewel, gem, ring, batch, tau, PI, rod } from './forms.js'
import { ease, envelope } from './acting.js'
import { halo, cloud, tracer, streak } from './light.js'
import { artifact } from './relic.js'

// Recitals are separate from hand gestures. The loudness contour comes
// from the decoded recording. Muted pilots get a softer, silent rhythm.
const V = (x, y, z) => new T.Vector3(x, y, z)
const ice = '#a1fbff',
  ivory = '#fff1ca'
const inks = ['#ffcb70', '#83f0fa', '#f6aeff', '#fff4ba']
function resonance(root, clip) {
  const field = group(root)
  field.name = 'Stone voice'
  const color = inks[Number(clip.at(-1)) - 1]
  const mouth = Array.from({ length: 7 }, (_, i) =>
    box(field, color, (i - 3) * 0.116, 0, 0, 0.054, 0.12, 0.032),
  )
  const eyes = [-1, 1].map((s) => orb(field, color, s * 0.559, 0.527, 0.027, 0.181, 0.075, 0.034))
  const waves = Array.from({ length: 3 }, () => ring(field, color, 0, 0, 0, 1, 0.012))
  const glow = halo(field, color)
  glow.position.z = 0.032
  const script = group(field)
  // Trace the two outside strands of the carving as sound travels up
  // from the foot. These strokes carry no writing or extra puzzle data.
  for (const s of [-1, 1]) {
    const points = Array.from({ length: 10 }, (_, i) => [
      s * (0.32 + i * 0.064),
      -0.25 - 0.128 * i,
      -0.08 - 0.033 * i,
    ])
    for (let i = 0; i < points.length - 1; i++)
      rod(script, i % 3 === 2 ? ivory : color, points[i], points[i + 1], 0.017)
    for (let i = 1; i < points.length; i += 2) jewel(script, ivory, ...points[i], 0.051, 0.081, 0.039)
  }
  batch(script, false)
  return ({ anchor, site }, t, b, env, quiet) => {
    if (anchor) {
      anchor.getWorldPosition(field.position)
      anchor.getWorldQuaternion(field.quaternion)
    } else field.position.copy(site)
    glow.scale.setScalar(env * (1.16 + 1.54 * b))
    for (let i = 0; i < 7; i++) {
      const lift = 0.21 + 0.79 * Math.abs(Math.cos((i - 3) * 0.43 + (quiet ? 0 : t * 2.5)))
      mouth[i].scale.y = env * (0.082 + (0.135 + 0.38 * b) * lift)
    }
    for (const eye of eyes) eye.scale.set(0.194 * env, (0.067 + 0.092 * b) * env, 0.04)
    script.visible = env > 0.1
    script.scale.setScalar(0.91 + 0.09 * env)
    waves.forEach((wave, i) => {
      const u = (t * 0.76 + i / 3) % 1
      const size = env * envelope(u, 0.17, 0.66) * (1 + b * 0.23)
      wave.visible = !quiet && size > 0.03
      wave.position.z = u * 1.88
      wave.scale.set((0.24 + 1.04 * u) * size, (0.16 + 0.94 * u) * size, size)
    })
  }
}
// A tapered tongue of fire hugs the glass instead of cutting through the
// solid sphere. Share its edge vertices from base to tip, with a hot seam
// up the middle. Only these few points move as the voice rises and falls.
function flame(field, side) {
  const segments = 16
  const geometry = new T.BufferGeometry()
  const vertices = new T.BufferAttribute(new Float32Array(9 * (segments + 1)), 3)
  const colors = [],
    indices = []
  const ember = new T.Color('#ff5931'),
    tip = new T.Color('#ffae4b')
  const heat = new T.Color(side ? '#ffbc5b' : '#fffad7')
  for (let i = 0; i <= segments; i++) {
    const u = i / segments
    const edge = ember.clone().lerp(tip, u)
    colors.push(
      ...edge.toArray(),
      ...heat
        .clone()
        .lerp(tip, u * u)
        .toArray(),
      ...edge.toArray(),
    )
    if (i < segments)
      for (let j = 3 * i; j < 3 * i + 2; j++) indices.push(j, j + 1, j + 3, j + 3, j + 1, j + 4)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('position', vertices.setUsage(T.DynamicDrawUsage))
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  mesh.userData.solo = true
  mesh.frustumCulled = false
  field.add(mesh)
  return (t, b, env) => {
    const phase = t * 4.1 + side * 1.74
    const height = (side ? 2.46 : 3.28) + 0.51 * b + 0.17 * Math.cos(phase)
    for (let i = 0; i <= segments; i++) {
      const u = i / segments,
        y = -1.66 + height * u
      const center = side * (0.22 + 0.51 * Math.sin(2.6 * u)) + Math.sin(phase - u * 7.8) * u * 0.31
      const r = Math.sqrt(Math.sin(PI * u)) * (1 - u * 0.47) * (0.94 + 0.15 * Math.sin(10 * u - phase)) * env
      const width = r * (side ? 0.32 : 0.66) * (1 + 0.49 * b)
      for (let j = -1; j <= 1; j++) {
        const x = center + width * j
        const z =
          Math.sqrt(Math.max(0.08, 6.17 - x * x - y * y)) + (side ? 0.026 : 0.074) + (!j ? 0.087 * r : 0)
        vertices.setXYZ(3 * i + j + 1, x, y, z)
      }
    }
    vertices.needsUpdate = true
    mesh.visible = env > 0.01
  }
}
function fire(root) {
  const field = group(root)
  field.name = 'Orb flames'
  const core = halo(field, '#ff8a35')
  core.position.set(0, -0.59, 2.68)
  const tongues = [-1, 1, 0].map((side) => flame(field, side))
  const sparks = Array.from({ length: 11 }, (_, i) => jewel(field, i % 3 ? ivory : '#ffb848', 0, 0, 0, 0.05))
  const corona = ring(field, '#ffdd8d', 0, 0, 0.018, 1, 0.013)
  return ({ eye, site }, t, b, env) => {
    field.position.copy(site)
    field.lookAt(eye.position)
    core.scale.setScalar((1.95 + 1.58 * b) * env)
    corona.scale.setScalar((2.43 + b * 0.1) * env)
    for (const draw of tongues) draw(t, b, env)
    sparks.forEach((q, i) => {
      const a = i * 2.4 + t * 0.82
      const u = (i * 0.319 + t * 0.41) % 1
      const x = Math.sin(a) * (0.65 + Math.sin(u * PI) * 0.84)
      const y = -1.3 + 3.48 * u
      q.position.set(x, y, Math.sqrt(Math.max(0.12, 6.31 - x * x - y * y)) + 0.11)
      const size = env * envelope(u, 0.17, 0.71)
      q.scale.set(size * 0.042, size * (0.106 + 0.056 * b), size * 0.042)
      q.rotation.z = Math.sin(a) * 0.31
    })
  }
}

function whisper(root) {
  const threads = Array.from({ length: 4 }, (_, i) => tracer(root, i === 0 ? ivory : i % 2 ? ice : '#ccaaff'))
  const tip = halo(root, ice)
  const letters = Array.from({ length: 7 }, () => orb(root, ivory, 0, 0, 0, 0.025))
  return ({ actor, eye, site }, t, b, env, quiet) => {
    const first = !actor.root.visible
    const at = (x, y, z) =>
      first
        ? V(x * 0.44, (y - 1.78) * 0.4, -0.91 + z * 0.17)
            .applyQuaternion(eye.quaternion)
            .add(eye.position)
        : V(x, actor.zleen ? y * 0.73 : y, z)
            .applyQuaternion(actor.root.quaternion)
            .add(actor.root.position)
    const ear = at(0.473, 1.95, -0.02)
    const entry = first ? at(1.11, 2.39, -0.24) : site
    for (let i = 0; i < threads.length; i++) {
      const u = quiet ? 0.75 : i === 0 ? Math.min(1.6, t * 1.44) : (t * 0.54 + 0.17 * i) % 1
      const x =
        i === 0
          ? entry
          : at((i % 2 ? 1 : -1) * (1.23 + 0.37 * Math.sin(t + i)), 2.19 + 0.36 * Math.cos(t + i), -0.91)
      threads[i](
        x,
        ear,
        i === 0 ? 0.71 : 0.37,
        u,
        env * (first ? 0.014 : 0.034) * (i === 0 ? 1.5 : 1 - ease(0.25, 1.06, t)),
        0.53,
      )
    }
    tip.position.copy(ear)
    tip.scale.setScalar(env * (0.44 + 0.65 * b) * (first ? 0.54 : 1))
    for (const [i, o] of letters.entries()) {
      const f = i / 6
      o.position.copy(at(0.582 + 0.61 * f, 1.936 + 0.1 * Math.sin(f * PI), -0.06))
      const r = env * (first ? 0.011 : 0.026)
      o.scale.set(r, r * (1 + 6 * b * (0.5 + 0.5 * Math.cos(f * 6.4 + t * 7))), r)
    }
  }
}
export function recitalEffect(root, m, quiet) {
  const { clip, delay, end } = m.vocal
  const render =
    clip === 'oracle' ? fire(root) : clip.startsWith('echo') ? whisper(root) : resonance(root, clip)
  let strength = 0
  return (frame) => {
    const { elapsed, beat } = frame
    const t = quiet ? 0.8 : elapsed
    const env = ease(0, 0.42, elapsed) * (1 - ease(end - 1.47, end - 0.02, elapsed))
    const sample = beat ?? 0.22 + 0.11 * Math.sin(t * 3.4) + 0.09 * Math.cos(t * 7.3)
    strength += (sample - strength) * (sample > strength ? 0.72 : 0.27)
    render(frame, t, quiet ? 0.31 : strength * ease(delay - 0.23, delay, elapsed), env, quiet)
  }
}

// The item is gone before the performance starts. Only a pack update
// contains a model and slot. Nearby players see the field, never its prey.
const lossColors = { steam: '#89f2ff', beam: '#cfff86', wongum: '#d4bcff', cloak: '#ffda81' }
export function lossEffect(root, m, quiet) {
  const { cause } = m
  const color = lossColors[cause]
  const model = Number.isInteger(m.k) ? artifact(root, m.k) : null
  root.name = 'Loss · ' + cause
  const at = V(),
    right = V(),
    to = V()
  const flash = halo(root, color)
  const dust = cloud(root, color)
  const steam = cause === 'steam',
    beam = cause === 'beam',
    swallow = cause === 'wongum'
  const shaft = beam ? cyl(root, '#d2ff9c', 0, 0, 0, 1, 1, 1, 8) : null
  const puffs = steam ? Array.from({ length: 8 }, () => halo(root, '#d8faff')) : []
  const rings = Array.from({ length: swallow ? 4 : 2 }, (_, i) =>
    ring(root, i ? color : ivory, 0, 0, 0, 1, 0.026, beam),
  )
  const arms = []
  if (cause === 'cloak') {
    for (let i = 0; i < 3; i++) {
      const arm = group(root)
      for (let j = 0; j < 7; j++) {
        const path = (u) => [0.15 + u * 0.71, -0.88 + 1.24 * u, 0.17 * Math.sin(u * PI)]
        rod(arm, j % 2 ? color : ivory, path(j / 7), path((j + 1) / 7), 0.058 - (0.042 * j) / 7)
      }
      gem(arm, color, 0.86, 0.36, 0, 0.075, 0.125, 0.07)
      batch(arm, false)
      arms.push(arm)
    }
  }
  // A timer and a detector can consume three objects on one step. Use
  // separate positions even if all three old slot numbers were odd.
  const many = m.count > 1
  const lane = many ? (m.index * 2) / (m.count - 1) - 1 : m.slot == null || m.slot % 2 === 0 ? 1 : -1
  const raised = many && Math.abs(lane) < 0.5
  return ({ actor, eye, first, site, p }) => {
    const halfHeight = 0.93 * Math.tan((eye.fov * PI) / 360)
    const halfWidth = halfHeight * eye.aspect
    const size = first
      ? Math.min(0.37, halfWidth * (many ? 0.63 : 1.03))
      : (actor.zleen ? 0.8 : 1) * (many ? 0.79 : 1)
    const t = quiet ? 0.39 : p
    const draw = envelope(p, 0.13, 0.86)
    const rising = ease(0.04, 0.42, t)
    const lost = ease(0.39, 0.67, t)
    if (first) {
      const x = lane * Math.min(0.29, halfWidth * (many ? 0.53 : 0.26))
      const y = halfHeight * ((raised ? 0.23 : -0.07) - 0.12 * (1 - rising))
      at.set(x, y, -0.93).applyQuaternion(eye.quaternion).add(eye.position)
    } else {
      right.setFromMatrixColumn(eye.matrixWorld, 0)
      at.copy(actor.root.position).addScaledVector(right, lane * (0.56 + 0.35 * rising) * size)
      at.y += (0.87 + rising * 0.54 + (raised ? 1.86 : 0)) * size
    }
    if (model) {
      model.position.copy(at)
      model.rotation.set(0.24, t * (swallow ? 6.2 : 1.82), 0.15)
      model.scale.setScalar(0.76 * size * draw * (1 - lost))
      if (beam) model.scale.y *= 1 - lost
      model.visible = lost < 0.999
    }
    const peak = envelope(t, 0.46, 0.47)
    flash.position.copy(at)
    flash.scale.setScalar((quiet ? 0.49 : 0.29 + 1.49 * peak) * size * draw)
    const span = (quiet ? 0.34 : 1) * size * draw
    dust(
      at,
      ease(0.32, 1, t),
      steam ? 'launch' : swallow ? 'orbit' : 'sparks',
      span * (steam ? 0.44 : swallow ? 1.05 : 0.95),
    )
    if (beam) {
      to.copy(at)
      to.y += (0.43 - 0.91 * ease(0.14, 0.62, t)) * size
      const source = site ?? V(at.x, at.y + 3, at.z)
      streak(shaft, source, to, (quiet ? 0.009 : 0.031) * envelope(t, 0.33, 0.48) * size * draw)
    }
    puffs.forEach((o, i) => {
      const f = Math.min(1, Math.max(0, (t - 0.23 - 0.035 * i) * 1.94))
      o.position.copy(at)
      o.position.y += 1.33 * f * size
      o.position.x += Math.sin(f * 6 + i * 0.69) * 0.211 * size
      o.scale.setScalar((0.24 + 0.53 * f) * Math.sin(PI * f) * span)
    })
    arms.forEach((q, i) => {
      q.position.copy(first ? at : actor.root.position)
      if (!first) q.position.y += 1.22 * size
      q.rotation.y = (i * tau) / 3 + 1.41 * t
      q.rotation.z = 0.44 * (1 - rising) + 0.927 * lost
      q.scale.setScalar((1 - ease(0.46, 0.655, t)) * size * draw)
    })
    rings.forEach((q, i) => {
      const w = swallow ? t : 0.1 + t - i * 0.097
      const progress = ease(0.25, 0.95, w)
      q.position.copy(at)
      if (!beam) q.quaternion.copy(eye.quaternion)
      if (beam) q.position.y += (0.43 - 0.91 * ease(0.14, 0.62, t) + 0.1 * i) * size
      if (swallow) {
        q.rotateX(0.48 * Math.cos(w * 8 + i))
        q.rotateY(0.76 * Math.sin(w * 8 + i))
      }
      const r = swallow
        ? (0.48 + i * 0.104) * (1 - ease(0.33, 0.66 + 0.042 * i, t))
        : beam
          ? 0.421 * (1 - ease(0.49, 0.74, t))
          : (0.13 + progress * 0.94) * envelope(w, 0.46, 0.62)
      q.scale.setScalar(span * r)
    })
  }
}
