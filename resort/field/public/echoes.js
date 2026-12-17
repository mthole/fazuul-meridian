import * as T from './three.js'
import {
  add,
  group,
  box,
  cyl,
  gem,
  rod,
  orb,
  ring,
  brass,
  steel,
  ink,
  tau,
  PI,
  batch,
  seeded,
} from './forms.js'
import { ease, envelope } from './acting.js'
import { halo, streak } from './light.js'
import { glass } from './atelier.js'
import { anchor } from './labels.js'
const vec = (...xyz) => new T.Vector3(...xyz)
const colors = {
  0: '#ffab76',
  3: '#eabaee',
  7: '#8effd5',
  13: '#ffac66',
  24: '#97eafc',
  25: '#ffe18a',
  26: '#a5ebff',
  33: '#acfff2',
  39: '#92ffca',
  41: '#90cdff',
  45: '#e198ff',
  53: '#ef96fe',
  66: '#aad2fc',
}

// The subtitle belongs to the sound source. Use its actual screen position
// and the same collision solver as names, bubbles and loose objects.
function subtitles(parent, outcome, color) {
  if (!outcome.lines) return
  const node = document.createElement('div')
  node.className = 'subtitle'
  node.setAttribute('aria-live', 'polite')
  node.dataset.device = outcome.name
  node.style.setProperty('--light', color)
  node.hidden = true
  document.getElementById('tags').append(node)
  parent.userData.release = () => node.remove()
  let previous
  const pos = vec()
  return (at, eye, t, first) => {
    const part = outcome.lines.findLast(([start]) => t >= outcome.delay + start)
    node.hidden = !(part && t < outcome.end - 0.24)
    if (node.hidden) return
    if (part !== previous) {
      node.textContent = part[1]
      previous = part
    }
    pos.copy(at)
    pos.y += first ? 0.247 : 0.62
    pos.project(eye)
    const back = pos.z > 1 || pos.z < 0
    const x = back ? 0.5 : Math.min(0.863, Math.max(0.137, 0.5 + 0.5 * pos.x))
    const y = back ? 0.349 : Math.min(0.704, Math.max(0.214, 0.5 - 0.5 * pos.y))
    anchor(node, x * innerWidth, y * innerHeight, pos.z)
  }
}
function cable(root) {
  const parts = Array.from({ length: 13 }, () => cyl(root, '#ffd27e', 0, 0, 0, 1, 1, 1, 6))
  const jack = orb(root, brass, 0, 0, 0, 0.061)
  return (a, b, f, s) => {
    let prior = a
    for (const [i, o] of parts.entries()) {
      const t = (f * (i + 1)) / parts.length
      const next = a.clone().lerp(b, t)
      next.y -= Math.sin(t * PI) * s * 0.25
      streak(o, prior, next, 0.014 * s * f)
      prior = next
    }
    jack.position.copy(prior)
    jack.scale.setScalar(f * 0.068 * s)
  }
}
function bubble(root, hue) {
  const shell = group(root)
  orb(shell, glass(hue, 0.128, true), 0, 0, 0, 1)
  for (let i = -2; i <= 2; i++) {
    const y = i * 0.338
    ring(shell, glass(hue, 0.45, true), 0, y, 0, Math.sqrt(1 - y * y), 0.006, true)
  }
  for (let i = 0; i < 5; i++) ring(shell, glass(hue, 0.32, true), 0, 0, 0, 1, 0.004).rotation.y = (i * PI) / 5
  return (at, amount, beat, t) => {
    shell.position.copy(at)
    shell.rotation.y = t * 0.28
    shell.scale.setScalar(amount * (1.86 + beat * 0.11))
  }
}
function consoleLights(root) {
  const surface = group(root),
    panel = group(root)
  box(panel, ink, 0, 0, 0, 1.784, 0.731, 0.16)
  box(panel, brass, 0, -0.26, 0.095, 1.71, 0.036, 0.02)
  for (let i = 0; i < 127; i++) {
    const a = i * 2.399963
    const y = (i / 127) * 2 - 1,
      r = Math.sqrt(1 - y * y)
    orb(
      surface,
      i % 4 ? '#94ffe6' : '#ffd884',
      Math.sin(a) * r * 0.73,
      y * 0.73,
      Math.cos(a) * r * 0.73,
      0.021,
    )
  }
  const lamp = []
  for (let i = 0; i < 4; i++) {
    const x = -0.63 + 0.42 * i
    ring(panel, brass, x, 0, 0.132, 0.164, 0.018)
    orb(panel, steel, x, 0, 0.107, 0.14, 0.14, 0.067)
    lamp.push(orb(panel, '#bffdf4', x, 0, 0.163, 0.14, 0.14, 0.064))
  }
  batch(surface, false)
  return (pos, eye, t, h, s) => {
    for (const g of [surface, panel]) {
      g.position.copy(pos)
      g.quaternion.copy(eye.quaternion)
    }
    surface.rotation.y += t * 0.47
    surface.scale.setScalar(h * s * (1 - ease(2.2, 2.92, t)))
    panel.scale.setScalar(h * s * ease(2.47, 3.18, t))
    for (const [i, q] of lamp.entries()) q.visible = i === 0 && t >= 4.09
  }
}
function particles(parent, count, hue, radius) {
  const geo = new T.BufferGeometry()
  const xyz = new T.BufferAttribute(new Float32Array(count * 3), 3)
  geo.setAttribute('position', xyz)
  const dots = add(
    parent,
    new T.Points(
      geo,
      new T.PointsMaterial({
        color: hue,
        transparent: true,
        opacity: 0.91,
        size: radius,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  )
  dots.frustumCulled = false
  dots.userData.solo = true
  return { xyz, dots }
}
// The green band is consumed. Its sparks converge on two shapes, including
// the hole through the cube. They never appear in the actual floor array.
function figures(root, quiet) {
  const rand = seeded(33),
    pieces = group(root),
    cube = group(pieces, -0.719),
    lobes = group(pieces, 0.719)
  const hue = '#abfff0'
  const { xyz, dots } = particles(pieces, 380, hue, 0.036)
  const paths = []
  for (let i = 0; i < xyz.count; i++) {
    const side = i & 1
    const theta = rand() * tau
    const v = rand() * 2 - 1,
      w = Math.sqrt(1 - v * v)
    const dir = vec(Math.cos(theta) * w, v, Math.sin(theta) * w)
    const corner = vec(rand() > 0.5 ? 0.44 : -0.44, rand() > 0.5 ? 0.44 : -0.44, rand() > 0.5 ? 0.44 : -0.44)
    corner.setComponent(i % 3, rand() * 0.88 - 0.44)
    const a = ((i % 3) * tau) / 3
    const to = side
      ? dir
          .clone()
          .multiplyScalar(0.29)
          .add(vec(0.719 + Math.sin(a) * 0.295, Math.cos(a) * 0.295, 0))
      : corner.add(vec(-0.719, 0, 0))
    paths.push([dir.multiplyScalar(0.6 + rand() * 1.44), to, rand()])
  }
  const trans = glass('#6cf5ee', 0.246, true)
  for (const s of [-1, 1]) {
    box(cube, trans, s * 0.343, 0, 0, 0.21, 0.887, 0.855)
    box(cube, trans, 0, s * 0.344, 0, 0.477, 0.213, 0.855)
    ring(cube, hue, 0, 0, s * 0.45, 0.236, 0.021)
    for (const u of [-1, 1]) {
      box(cube, hue, 0.44 * s, 0.44 * u, 0, 0.019, 0.019, 0.9)
      box(cube, hue, 0.44 * s, 0, 0.44 * u, 0.019, 0.91, 0.019)
      box(cube, hue, 0, 0.44 * s, 0.44 * u, 0.9, 0.019, 0.019)
    }
  }
  for (let j = 0; j < 3; j++) {
    const a = (j * tau) / 3,
      x = 0.295 * Math.sin(a),
      y = 0.295 * Math.cos(a)
    orb(lobes, trans, x, y, 0, 0.316)
    ring(lobes, hue, x, y, 0, 0.303, 0.018)
    orb(lobes, '#faffcf', x - 0.09, y + 0.104, 0.271, 0.044)
  }
  batch(cube, false)
  const n = vec(),
    kick = vec()
  return (center, start, s, eye, t, hold) => {
    if (t <= 0.66) {
      pieces.visible = false
      return
    }
    pieces.visible = true
    pieces.position.copy(start).lerp(center, ease(0.66, 1.94, t))
    pieces.quaternion.copy(eye.quaternion)
    pieces.scale.setScalar(s * hold)
    const reveal = ease(1.92, 2.68, t)
    cube.scale.setScalar(reveal)
    lobes.scale.setScalar(reveal)
    const angle = quiet ? 0 : Math.sin((t - 2.7) * 1.6) * 0.355
    cube.rotation.y = angle
    lobes.rotation.z = -angle
    kick.set(0, 0, 0)
    for (let i = 0; i < paths.length; i++) {
      const [from, to, delay] = paths[i]
      const pull = ease(1.06 + delay * 0.65, 2.19 + delay * 0.76, t)
      n.copy(kick)
        .lerp(from, ease(0.66, 0.98 + delay * 0.38, t) * (quiet ? 0.27 : 1))
        .lerp(to, pull)
      if (!quiet) n.y += 0.123 * (1 - pull) * Math.sin(delay * 36 + t * 6)
      xyz.setXYZ(i, n.x, n.y, n.z)
    }
    xyz.needsUpdate = true
    dots.material.size = 0.029 * s
    dots.material.opacity = (1 - reveal * 0.88) * (1 - ease(3.17, 5.18, t))
  }
}

function pinpoints(parent) {
  const rand = seeded(53),
    stars = group(parent)
  const { xyz } = particles(stars, 180, '#d9f2ff', 0.039)
  for (let j = 0; j < xyz.count; j++)
    xyz.setXYZ(j, (rand() - 0.5) * 6, (rand() - 0.5) * 4, rand() * 0.88 - 1.09)
  const arcs = ['#ff5356', '#549eff', '#d984ff'].map((c, i) => {
    const band = ring(stars, c, 0, 0, 0, 1, 0.026)
    const target = vec(
      ...[
        [-1.32, 0.57, -0.93],
        [0.94, -0.72, -0.79],
        [1.02, 0.87, -1.23],
      ][i],
    )
    const star = halo(stars, c)
    star.position.copy(target)
    return { band, target, star }
  })
  return (at, eye, t, s, amount) => {
    stars.position.copy(at)
    stars.quaternion.copy(eye.quaternion)
    stars.scale.setScalar(s * amount)
    for (const [i, { band, target, star }] of arcs.entries()) {
      const f = (t - 0.84 - i * 1.9) / 1.86,
        v = ease(0.08, 0.59, f)
      band.visible = f > 0 && f < 1
      band.position.copy(target).multiplyScalar(v)
      band.rotation.x = (1 - v) * 1.23
      band.scale.setScalar((1.09 - 0.94 * v) * envelope(f, 0.09, 0.91))
      star.scale.setScalar(0.36 + 0.73 * envelope(f, 0.39, 0.62))
    }
  }
}
function song(parent, color) {
  const notes = Array.from({ length: 4 }, () => {
    const n = group(parent)
    orb(n, color, -0.061, 0, 0, 0.079, 0.057, 0.043).rotation.z = 0.35
    rod(n, color, [0, 0, 0], [0, 0.285, 0], 0.021)
    rod(n, color, [0, 0.268, 0], [0.128, 0.214, 0], 0.038, 0.022)
    return n
  })
  return (at, eye, t, s) => {
    for (const [i, n] of notes.entries()) {
      const u = (t * 0.73 + i * 0.25) % 1
      n.quaternion.copy(eye.quaternion)
      n.rotateZ(0.347 * Math.sin(t * 3 + i))
      n.position
        .set((i % 2 ? 1 : -1) * (0.471 + u * 0.344), 0.02 + u * 0.83, 0)
        .multiplyScalar(s)
        .applyQuaternion(eye.quaternion)
        .add(at)
      n.scale.setScalar(envelope(u) * s)
    }
  }
}

export function reenact(root, m, primary, quiet) {
  const { k, outcome: scene } = m,
    hue = colors[k]
  const parts = group(root)
  parts.visible = false
  const caption = subtitles(parts, scene, hue)
  const drawWire = k === 24 ? cable(parts) : null
  const globe = k === 41 ? bubble(parts, hue) : null
  const consoleScene = k === 26 ? consoleLights(parts) : null
  const sparks = k === 33 ? figures(parts, quiet) : null
  const stars = k === 53 ? pinpoints(parts) : null
  const music = k === 45 ? song(parts, '#ffbdff') : null
  const glow = halo(parts, hue),
    waves = []
  const waveRoot = group(parts)
  if (k !== 33 && k !== 26 && k !== 53 && k !== 0) {
    for (let j = 0; j < 3; j++)
      waves.push(ring(waveRoot, glass(hue, 0.62 - j * 0.08, true), 0, 0, 0, 1, 0.018))
  }
  const pos = vec(),
    hover = vec(),
    end = scene.end
  const facing = new T.Quaternion()
  return ({ t, p, eye, actor, first, local, s, beat, side = 1 }) => {
    const start = k === 33 ? 0.66 : m.what === 'kick' ? 0.936 : 0.686
    if (t < start) return
    parts.visible = true
    const phase = quiet ? 0 : t,
      done = ease(end - 0.59, end, t)
    const h = ease(start, start + 0.36, t) * (1 - done)
    const power = quiet ? 0.18 : (beat ?? 0.33 + 0.295 * Math.sin(phase * 16.41))
    const pulse = quiet ? 0 : Math.sin(phase * 4.56)
    const size = first ? 0.84 : 1
    // Keep the actual kicked / pressed model. It settles into the empty
    // space beside the helmet and compresses in sync with the recording.
    if (first) {
      hover
        .set((k === 24 ? 0.19 : 0.036) * side, 0.02 + 0.021 * pulse, -1.29)
        .applyQuaternion(eye.quaternion)
        .add(eye.position)
    } else {
      const roll = k === 24 ? 1.109 : k === 33 || k === 26 || k === 53 ? 0 : 0.85
      hover
        .set(roll * side, 0, 0)
        .applyQuaternion(eye.quaternion)
        .add(actor.root.position)
      hover.y =
        actor.root.position.y +
        (actor.zleen ? -0.46 : 0) +
        (roll === 0 ? 2.89 : k === 24 ? 1.69 : 2.497) +
        0.068 * pulse
    }
    // Above the half-height rails in first-person shots, a full-width
    // hologram should still fit into a phone in portrait orientation.
    const fit = first ? Math.min(0.625, eye.aspect * 0.427) : Math.min(0.95, eye.aspect * 1.74)
    // Protect the projection from unrelated pickup labels. Priority is
    // transient and ends with this effect, even if a room refreshes.
    function bounds(v, rx, ry) {
      const point = v.clone().project(eye)
      if (point.z > 1 || point.z < 0) return
      const ratio =
        (innerHeight * 0.5 * eye.projectionMatrix.elements[5]) / Math.max(0.1, v.distanceTo(eye.position))
      const x = (0.5 + 0.5 * point.x) * innerWidth,
        y = (0.5 - 0.5 * point.y) * innerHeight
      return { left: x - rx * ratio, right: x + rx * ratio, top: y - ry * ratio, bottom: y + ry * ratio }
    }
    if (sparks) {
      sparks(hover, local(0.31, first ? 0.971 : 0.68, -0.976), fit, eye, t, 1 - done)
      return bounds(hover, fit * 1.65, fit * 0.85)
    }
    const rise = ease(m.what === 'kick' ? 0.605 : 0.552, 0.876, p)
    pos.copy(primary.position).lerp(hover, rise)
    if (!first && !quiet) pos.y += 0.13 * Math.sin(rise * PI)
    primary.position.copy(pos)
    if (primary.speaker) {
      primary.speaker.position.z = 0.365 + power * 0.033
      for (const [i, bulb] of primary.level.entries()) bulb.visible = power >= i * 0.168
    }
    const expand = (k === 25 || k === 13 ? power * 0.22 : power * 0.047) * rise
    const small = first ? 0.387 : 0.833
    const amount = (primary.scale.x * (1 - rise) + small * rise) * (1 - done)
    const display = stars || consoleScene ? 1 - ease(1.1, 1.62, t) : 1
    primary.visible = display * amount > 0.002
    primary.scale.set(amount * (1 - expand * 0.52), amount * (1 + expand), amount).multiplyScalar(display)
    facing.copy(eye.quaternion)
    if (k === 0)
      facing.multiply(
        new T.Quaternion().setFromEuler(new T.Euler(0, pulse, 0.6 * Math.sin(phase * 16) * (1 - done))),
      )
    else
      facing.multiply(
        new T.Quaternion().setFromEuler(
          new T.Euler(0.087, 0.313 * pulse, (k === 25 ? -0.363 : 0.114) + 0.063 * pulse),
        ),
      )
    primary.quaternion.slerp(facing, rise)
    glow.position.copy(pos)
    glow.scale.setScalar(display * (k === 45 || k === 41 ? 2.68 : 1.64) * amount * h * (0.76 + power * 0.49))
    waveRoot.position.copy(pos)
    waveRoot.quaternion.copy(eye.quaternion)
    for (const [j, q] of waves.entries()) {
      const f = (phase * 1.37 + j / 3) % 1
      const radius = amount * h * (0.529 + f * 0.621) * (0.94 + 0.14 * power)
      q.scale.set(radius, radius * (k === 66 ? 0.32 : 1), 1)
      q.visible = quiet ? j === 1 : f < 0.87 && (j === 0 || power > 0.141)
    }
    drawWire?.(
      pos,
      first ? local(side * 0.635, 1.86, -0.15) : local(side * 0.48, 1.93, 0.019),
      ease(0.72, 1.15, t) * (1 - ease(2.03, 2.71, t)),
      s,
    )
    globe?.(first ? eye.position : local(0, 1.18, 0), h, power, phase)
    consoleScene?.(pos, eye, t, h, fit)
    stars?.(pos, eye, t, fit, h)
    music?.(pos, eye, phase, h * (first ? 0.399 : size))
    caption?.(pos, eye, t, first)
    const radius = stars || consoleScene ? fit * 1.2 : amount * 0.946
    return bounds(pos, radius, radius)
  }
}
