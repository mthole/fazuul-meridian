import { group, box, gem, ring, batch, tau, PI } from './forms.js'
import { halo, pool, glass } from './atelier.js'
import { amber, sky, mint, pearl, many, vec, ease, swell, pulse, unit } from './stagecraft.js'
import { starColors, starPoints } from './fixtures.js'
import { goldRate, shellRate, orbitRate, starBeats, channelBeats, pipeNote, notesAt } from './acoustics.js'

// Local ambience uses the room clock, never a global timer. Nothing here
// advances a puzzle or depends on its answer. Each entry runs in the active
// room only, even if the geometry for a whole neighborhood is resident.
const forest = ['pollen', 8.69, 0.88]
const calls = ['canopy', 9.76, 0.91]
const spark = ['singe', 6.77, 0.63]
const settings = {
  6: forest,
  19: forest,
  12: calls,
  25: calls,
  64: ['chill', 12.2, 0.98],
  137: ['undertow', 3.97, 0.93],
  284: ['sheltered', 7.81, 0.93],
  289: ['lagoon', 4.4, 0, 4.33],
  293: ['rumble', 2.26, 0.54],
  299: ['ozone', 6.73, 0.76],
  305: ['solvent', 8.31, 0, 4.51],
  310: spark,
  311: spark,
  312: spark,
  313: ['golden', tau / goldRate, 0.85],
  314: ['choral', 5.88, 1],
  315: ['starcall', 7.87, 1],
  317: ['channels', 3.86, 0.86],
  325: ['glimmer', 5.55, 0, 2.94],
  328: ['refraction', 5.83, 0, 5.74],
  329: ['spectrum', 7.67, 0.75],
  332: ['incense', 12.66, 0, 12.67],
  347: ['ceiling', 6.36, 0, 6.34],
  351: ['shell', tau / shellRate, 0.88],
}
// Start the sound one attack before the *model's* next crest. Re-lock to
// the same period after every phrase, including after a tab was suspended.
function before(t, period, offset) {
  return Math.ceil((t + 0.03 - offset) / period) * period + offset
}
export function atmosphere(room, t, due, active, start, avatars) {
  const id = room.id
  const schedule = settings[id]
  if (!schedule) return
  const [cue, period, gain, span] = schedule
  if (id === 314) {
    let count = 0
    for (const a of avatars.values()) {
      if (!a.contact || a.p.afar || a.obscured || a.ghost) continue
      const key = 'foot-' + a.p.id + '-' + a.contact.foot
      if (active.size < 15 || active.has(key))
        start({ cue: 'tufts', span: 1.16, silent: true, contact: a.contact, room: id }, key)
      if (++count === 6) break
    }
  }
  const phase = cue === 'golden' ? -1.192 : cue === 'shell' ? period / 4 - 1.226 : null
  if (!due.has(cue)) due.set(cue, phase == null ? t + 0.392 : before(t, period, phase))
  if (cue === 'singe' && active.has('pulses')) {
    due.set(cue, t + 2.11)
    return
  }
  if (t < due.get(cue)) return
  const phrase = due.get('bar') || 0
  due.set('bar', phrase + 1)
  const gap = ['channels', 'singe', 'ozone', 'canopy', 'pollen', 'sheltered'].includes(cue)
    ? Math.sin(phrase * 4.64) * 1.153
    : 0
  due.set(cue, phase == null ? t + period + gap : before(t + period / 2, period, phase))
  const m = { cue, room: id, ambient: true, gain, silent: !gain, span, phrase }
  if (cue === 'rumble') {
    const cab = room.device.cab
    m.near = cab && (cab.at === id || cab.to === id)
    if (m.near) m.gain = cab.phase === 'moving' ? 0.96 : 0.71
    if (cab && !m.near) m.gain = 0.29
  }
  start(m)
}

function staticField({ root, actor, local, quiet }) {
  const board = group(root, -8.526, 2.528, -5.01)
  board.rotation.y = PI / 2
  const glow = halo(board, 0, 0, 0.03, amber, 3, 1.65, 0.43)
  const stripes = many(5, (i) => box(board, i % 2 ? amber : mint, 0, i * 0.197 - 0.4, 0, 2.23, 0.053, 0.03))
  const field = group(root)
  field.position.copy(actor.root.position).sub(root.position)
  const dust = many(quiet ? 8 : 22, (i) => {
    const a = i * 2.399
    const o = box(field, i % 3 ? mint : pearl, 0.63 * Math.sin(a), 0, 0.63 * Math.cos(a), 0.134, 0.024, 0.032)
    o.rotation.y = a
    return o
  })
  const coil = ring(field, glass(mint, 0.45, true), 0, 0.122, 0, 0.7, 0.021, true)
  return {
    point: local(-8.526, 2.53, -5.01),
    draw(t) {
      const f = swell(0.105, 1.29, t)
      glow.scale.set(3.63 * f, 2.6 * f, 1)
      stripes.forEach((o, i) => {
        const k = swell(0.056 * i, 1.01 + 0.071 * i, t)
        o.scale.x = 2.08 * k
        o.position.x = quiet ? 0 : 0.25 * (1 - k) * Math.sin(i * 13 + t * 17)
      })
      dust.forEach((o, i) => {
        const u = unit((t - 0.17 - (i % 7) * 0.086) / 1.19)
        o.position.y = 0.134 + (quiet ? 0.364 : 1.94) * u
        o.scale.x = (0.058 + (i % 4) * 0.061) * Math.sin(PI * u)
      })
      pulse(coil, 1.74 * swell(0.104, 1.39, t))
      coil.position.y = 0.079 + (quiet ? 0.16 : 0.54) * f
    },
  }
}

function pollen({ root, actor, quiet }) {
  const q = group(root)
  q.position.copy(actor.root.position).sub(root.position)
  q.rotation.y = actor.root.rotation.y
  const grains = many(quiet ? 9 : 24, (i) =>
    i % 5 === 0
      ? gem(q, i % 2 ? 0x9bbc5e : 0x94ccb2, 0, 0, 0, 0.079, 0.023, 0.146)
      : halo(q, 0, 0, 0, i % 2 ? '#ffd55f' : '#d2ff86', 0.13, 0.13, 0.95),
  )
  const from = q.localToWorld(vec(-2.21, 0.38, 0))
  return {
    point: from,
    target: q.localToWorld(vec(2.63, 0.71, -1.04)),
    draw(t) {
      grains.forEach((o, i) => {
        const u = unit((t - ((i * 7) % 13) * 0.064) / 2.72)
        const k = Math.sin(PI * u)
        const phase = i * 3.7 + u * 6.4
        o.position.set(
          (u - 0.5) * (quiet ? 1.4 : 5.32) + Math.cos(phase) * 0.37,
          0.142 + (i % 4) * 0.049 + (0.32 + 0.33 * Math.sin(phase)) * k,
          -0.67 - (i % 3) * 0.53 + 0.57 * Math.sin(phase),
        )
        if (i % 5 === 0) {
          o.scale.set(0.073 * k, 0.027 * k, 0.182 * k)
          o.rotation.set(phase, 0.56, phase * 0.641)
        } else o.scale.setScalar((0.117 + (i % 3) * 0.066) * k)
      })
    },
  }
}

// These are reflections beside the helmet or sleeve, never extra copies of
// the pilot. They follow the hand through a change of pose, suit or scale.
// Anchor low-contrast reflections to the edge of a first-person visor.
function visor(o, eye, root, x, y, w, h) {
  const d = 0.193
  const height = (2 * d * Math.tan((eye.fov * PI) / 360)) / eye.zoom
  const width = height * eye.aspect
  eye.localToWorld(o.position.set(x * width, y * height, -d))
  o.position.sub(root.position)
  o.scale.set(w * width, h * height, 1)
}
function sleeve({ root, m, quiet, actor, eye }) {
  const spark = m.cue === 'singe'
  const color = spark ? '#ffbc63' : mint
  const lights = many(spark ? 1 : 4, (i) =>
    halo(root, 0, 0, 0, i % 2 ? sky : color, 1, 1, spark ? 0.86 : 0.43),
  )
  const sparks = spark
    ? many(quiet ? 2 : 7, (i) => box(root, i % 2 ? color : pearl, 0, 0, 0, 0.026, 0.106, 0.019))
    : []
  const arm = m.phrase % 2
  const origin = vec()
  return {
    point: actor.root.position.clone(),
    draw(t, b, art, a) {
      const k = spark ? swell(0.035, 0.74, t) ** 2 : swell(0.01, 4.14, t)
      for (const o of sparks) o.visible = a.root.visible
      if (!a.root.visible) {
        lights.forEach((o, i) => {
          const side = (spark ? arm : i % 2) ? 1 : -1
          const f = spark ? 0.58 : 0.66 + 0.29 * Math.sin(i + 2 * t)
          visor(o, eye, root, 0.49 * side, i < 2 ? -0.438 : -0.283, 0.274 * k * f, 0.548 * k * f)
        })
        return
      }
      for (const [i, o] of lights.entries()) {
        const limb = a.elbows[spark ? arm : i % 2] || a.body
        const f = spark ? 1 : 0.68 + 0.27 * Math.cos(4 * t + i)
        limb.localToWorld(origin.set(0, 0.14 * Math.cos(i + 2 * t), 0.097))
        o.position.copy(origin.sub(root.position))
        o.scale.set(1.02 * k * f, 1.38 * k * f, 1)
      }
      sparks.forEach((o, i) => {
        const u = unit((t - 0.083) / (0.51 + (i % 4) * 0.141))
        const theta = i * 2.403
        const d = (quiet ? 0.134 : 0.776) * u
        o.position.copy(origin).add(vec(d * Math.cos(theta), d * 1.37 - 1.7 * u * u, d * Math.sin(theta)))
        o.rotation.set(u * 4.37, i, u * 3.16 + i)
        o.scale.y = 0.173 * Math.sin(u * PI)
      })
    },
  }
}
function chill({ root, actor, eye, quiet }) {
  const breath = many(5, (i) => halo(root, 0, 0, 0, '#bcf4ff', 1, 1, 0.29))
  const haze = many(4, (i) => halo(root, 0, 0, 0, '#d1f5ff', 1, 1, 0.273, true))
  return {
    point: actor.root.position.clone(),
    draw(t, b, art, a) {
      // Keep condensation at the outer corners in both views. A short
      // distance from the eye keeps the glow in front of scenery.
      const size = swell(0, 2.408, t)
      haze.forEach((o, i) =>
        visor(
          o,
          eye,
          root,
          (i % 2 ? 1 : -1) * 0.481,
          i < 2 ? -0.482 : -0.347,
          0.493 * size,
          (i < 2 ? 0.71 : 0.429) * size,
        ),
      )
      breath.forEach((o, i) => {
        const u = unit((t - i * 0.135) / 1.89)
        const k = Math.sin(PI * u) * 0.78
        o.visible = a.root.visible
        a.head.localToWorld(
          o.position.set(
            (i % 2 ? 1 : -1) * (0.24 + u * 0.19),
            0.19 * u - 0.083,
            -0.495 - (quiet ? 0.196 : 0.792) * u,
          ),
        )
        o.position.sub(root.position)
        o.scale.set(1.41 * k, k, 1)
      })
    },
  }
}

// A tuft bends at the same interpolated contact that triggered the footstep.
// The fibres stand up again where the boot landed, even as it walks on.
function carpet({ root, m, quiet }) {
  const { x, z, heading } = m.contact
  const q = group(root, x - root.position.x, 0.042, z - root.position.z)
  q.rotation.y = -heading
  const tuft = group(q)
  for (let i = 0; i < 15; i++) {
    const a = 2.401 * i
    const stem = box(
      tuft,
      [0xda8a8a, 0xecad7d, 0x99335b][i % 3],
      0.18 * Math.cos(a),
      0.058,
      0.235 * Math.sin(a),
      0.038,
      0.118 + (i % 3) * 0.019,
      0.041,
    )
    stem.rotation.set(0.21 * Math.cos(a), 0, 0.54 * Math.sin(a))
  }
  batch(tuft, false)
  const nap = pool(q, 0, 0.021, 0, '#3f1737', 0.791, 0.991, 0.58, true)
  return {
    draw(t) {
      const u = ease(0.213, 1.124, t)
      const f = swell(0.03, 1.138, t)
      tuft.scale.set(f, 0.14 * (1 - u) + u * (1 - u ** 7), f)
      tuft.rotation.x = quiet ? 0 : 0.86 * (1 - u)
      nap.scale.set(0.79 * (1 - u), 0.993 * (1 - u), 1)
    },
  }
}

function pipes({ root, m, local, quiet }) {
  const chimes = notesAt.map((at, i) => {
    const n = pipeNote(m.phrase, i)
    const side = (m.phrase + i) % 2 ? -1 : 1
    const x = 5.3 * side + n * 0.361 - 2.1
    const y = 3.1 + 1.24 * Math.sin(n * 0.61) + (1.36 * n) / 13
    const z = -8.26 - Math.sin(n * 0.23)
    return {
      at,
      origin: local(x, y, z),
      light: halo(root, x, y, z, side < 0 ? amber : '#ff9ed8', 1, 1, 0.77),
      bloom: halo(root, x, y / 2 + 0.746, z + 0.165, pearl, 1, 1, 0.42),
    }
  })
  const points = chimes.map((o) => o.origin)
  return {
    points,
    point: points[0],
    draw(t) {
      chimes.forEach(({ at, light, bloom }) => {
        const k = swell(at, at + 2.271, t) ** 1.74
        light.scale.setScalar(k * (quiet ? 1.39 : 2.74))
        bloom.scale.set(0.441 * k, 4.43 * k, 1)
      })
    },
  }
}

function constellations({ root, local, quiet }) {
  const stars = starPoints.map(([x, y, z], i) => {
    const q = group(root, x, y, z + 0.38)
    halo(q, 0, 0, 0, starColors[i], 6.4, 5.38, 0.73)
    halo(q, 0, 0, 0, pearl, 0.61, 3.7, 0.86)
    halo(q, 0, 0, 0, pearl, 4, 0.46, 0.84)
    return q
  })
  const points = starPoints.map((p) => local(...p))
  return {
    point: points[0],
    points,
    draw(t) {
      stars.forEach((q, i) => {
        const at = starBeats[i]
        const k = ease(at - 0.24, at, t) * (1 - ease(at, at + 0.931, t))
        pulse(q, k * (quiet ? 0.49 : 1))
      })
    },
  }
}

function chatter({ root, actor, m, local }) {
  // Choose the nearest bank, then walk the same set of physical keys in
  // both the audio and the lights. Idle noise falls away across the aisle.
  const d = actor.root.position.clone().sub(root.position)
  const side = d.x > 0 ? 1 : -1,
    end = d.z > 0 ? 1 : -1
  const axis = side * 4.371
  const gap = Math.hypot(d.x - axis, d.z - end * 6.28)
  m.gain *= 0.138 + 0.862 * (1 - ease(2.14, 7.93, gap))
  const pins = channelBeats.map((at, i) => {
    const z = end * 6.28 + side * (((i * 7 + m.phrase * 3) % 21) - 10) * 0.234
    return { at, point: local(axis, 1.79, z), o: halo(root, axis, 1.79, z, i % 2 ? mint : amber, 1, 1, 0.84) }
  })
  const points = pins.map((o) => o.point)
  return {
    point: points[0],
    points,
    draw(t) {
      for (const { at, o } of pins) {
        const s = swell(at - 0.047, at + 0.35, t)
        o.scale.set(0.79 * s, 1.49 * s, 1)
      }
    },
  }
}
function shimmer({ root, actor, quiet, m }) {
  const clean = m.cue === 'solvent'
  const groupAt = group(root)
  groupAt.position.copy(actor.root.position).sub(root.position)
  groupAt.rotation.y = actor.root.rotation.y
  const streaks = many(7, (i) =>
    clean
      ? pool(groupAt, 0, 0.093, -1.77 - i * 0.39, i % 2 ? sky : pearl, 2, 0.061, 0.44)
      : halo(groupAt, 0, 0, 0, i % 2 ? mint : sky, 1, 1, 0.33),
  )
  return {
    point: groupAt.localToWorld(vec(-2.24, 1.41, -3)),
    target: groupAt.localToWorld(vec(2.44, 1.77, -2.51)),
    draw(t) {
      streaks.forEach((o, i) => {
        if (clean) {
          const u = unit((t - i * 0.177) / 3.34)
          const k = Math.sin(PI * u)
          o.rotation.z = -0.036 * i - 0.233
          o.position.x = (u - 0.5) * (quiet ? 1.62 : 7.44) - i * 0.11
          o.scale.set(k * (2.75 + (i % 3) * 1.347), k * (i % 2 ? 0.107 : 0.42), 1)
        } else {
          const u = unit((t - (i % 3) * 0.265) / 2.17)
          const k = Math.sin(PI * u)
          const theta = i * 4.3 + u * (quiet ? 0.181 : 1.57)
          o.position.set(Math.cos(theta) * 2.91, 0.53 + u * 2.23, -2.64 - Math.sin(theta) * 1.42)
          o.scale.set(k * 0.341, k * (1.29 + (i % 3) * 0.451), 1)
        }
      })
    },
  }
}
function glimmer({ root, quiet }) {
  const o = group(root, 0.29, 1.76, 12.62)
  halo(o, 0, 0, 0, pearl, 4.82, 0.235, 0.89)
  halo(o, 0, 0, 0, '#ffbd55', 0.35, 1.93, 0.81)
  halo(o, 0, 0, 0, pearl, 0.64, 0.64, 1)
  const glint = pool(root, 0.29, 0.071, 9.62, '#ffc786', 1, 6, 0.61)
  return {
    draw(t) {
      const f = swell(0.13, 2.861, t)
      const k = quiet ? 0.67 * f : f ** 4
      pulse(o, k)
      glint.scale.set(1.6 * k, 5.8 * k, 1)
    },
  }
}

function colorWaves({ root, m, local, quiet }) {
  const hall = m.cue === 'refraction',
    flat = m.cue === 'ceiling'
  const z = hall ? -11.21 : 0
  const colors = [sky, '#ff826c', '#ffd256', '#c384f5', mint]
  const beams = colors.map((c) => {
    const q = group(root, 0, 0.14, z)
    const shine = pool(q, 0, 0, 0, c, 1, 1, 0.56)
    const glow = flat && halo(q, 0, 0, 0, c, 1, 1, 0.64)
    return { q, shine, glow }
  })
  return {
    point: local(0, 3.88, z),
    draw(t, b, art, a, time) {
      const life = flat ? 6.33 : hall ? 5.69 : 4.67
      const f = swell(0, life, t)
      for (const [i, { q, shine, glow }] of beams.entries()) {
        const angle = (quiet ? 0.21 : 1) * time * orbitRate + (i * tau) / 5
        const k = 0.73 + 0.27 * Math.sin(i + t * 1.94)
        const r = hall ? 2.97 : flat ? 3.67 : 2.61 + 1.41 * Math.sin(t * 0.92)
        q.position.x = r * Math.sin(angle)
        q.position.z = z + r * Math.cos(angle)
        q.rotation.y = angle
        shine.scale.set((hall ? 3.79 : 2.41) * f * k, (hall ? 10.43 : 6) * f, 1)
        if (glow) {
          glow.position.y = 4.9 - 3.33 * (1 - f)
          glow.scale.set(1.81 * f, 4.17 * k * f, 1)
        }
      }
    },
  }
}

function incense({ root, quiet }) {
  // A pair of bronze censers flank the screen. The incense stays in the
  // side aisles, even through reel changes. It never crosses subtitle space.
  const smoke = [-1, 1].map((side) => {
    const g = group(root, side * 7.63, 1.29, -8.44)
    return many(quiet ? 8 : 15, (i) => halo(g, 0, 0, 0, i % 2 ? '#ffcaa6' : '#d3bfea', 1, 1, 0.252, true))
  })
  return {
    draw(t, b, art, a, time) {
      for (const [s, cloud] of smoke.entries()) {
        const f = ease(0, 1.35, t) * (1 - ease(11.36, 12.61, t))
        for (const [i, o] of cloud.entries()) {
          const u = (i / cloud.length + time * (quiet ? 0.037 : 0.119)) % 1
          const k = Math.sin(PI * u) ** 0.64 * f
          const phase = u * 11 - time * 0.74 + s * 2
          o.position.set((0.11 + u * 0.243) * Math.cos(phase), u * 6.36, 0.23 * Math.sin(phase))
          o.scale.set((0.361 + u * 1.32) * k, (1.69 + 0.59 * u) * k, 1)
        }
      }
    },
  }
}

function shelter({ m, local, at }) {
  const side = m.room === 25 ? -1 : 1
  const points = [local(10.22 * side, 3.53, 0), local(0, 6.26, 10.22 * side)]
  if (m.cue === 'sheltered') points.push(at(0, 0.547, 0))
  return { point: points[0], points }
}
function dust({ root, m, at }) {
  const point = at(0, 0, 0)
  const q = group(root)
  q.position.copy(point).sub(root.position)
  const grains = many(9, (i) =>
    gem(
      q,
      i % 2 ? 0xa98459 : 0xdbb16d,
      Math.cos(2.4 * i) * 2.5,
      0.054,
      3.27 + Math.sin(i) * 0.719,
      0.059,
      0.031,
      0.081,
    ),
  )
  return {
    point,
    draw(t) {
      const f = swell(0, 1.96, t)
      for (const [i, g] of grains.entries()) {
        const up = Math.abs(Math.sin(17 * t + i))
        g.position.y = 0.041 + up * f * (m.near ? 0.098 : 0.041)
        g.scale.set(0.063 * f, 0.041 * f, 0.081 * f)
      }
    },
  }
}

export function weather(info) {
  const { m, at, local } = info
  switch (m.cue) {
    case 'arrivalStatic':
      return staticField(info)
    case 'pollen':
      return pollen(info)
    case 'canopy':
    case 'sheltered':
      return shelter(info)
    case 'chill':
      return chill(info)
    case 'undertow':
      return { point: at(0, 0.86, 0), target: at(1.16, 2, 0.17) }
    case 'rumble':
      return dust(info)
    case 'lagoon':
    case 'singe':
      return sleeve(info)
    case 'ozone':
    case 'solvent':
      return shimmer(info)
    case 'golden':
      return { point: local(0, 0, 0) }
    case 'choral':
      return pipes(info)
    case 'tufts':
      return carpet(info)
    case 'starcall':
      return constellations(info)
    case 'channels':
      return chatter(info)
    case 'glimmer':
      return glimmer(info)
    case 'refraction':
    case 'spectrum':
    case 'ceiling':
      return colorWaves(info)
    case 'incense':
      return incense(info)
    case 'shell':
      return { point: local(0, 3, -4.19) }
  }
}
