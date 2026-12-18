import * as T from './three.js'
import {
  group,
  box,
  cyl,
  orb,
  rod,
  ring,
  gem,
  jewel,
  batch,
  PI,
  tau,
  ink,
  steel,
  ivory,
  ion,
  brass,
  light,
} from './forms.js'
import { artifact, cracker } from './relic.js'
import { glass, lettering, halo, pool } from './atelier.js'
import { streak } from './light.js'

export const mint = '#82ffcd',
  amber = '#ffbd67',
  red = '#ff8065',
  sky = '#87dfff',
  pearl = '#fff2ce'
export const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const many = (n, fn) => Array.from({ length: n }, (_, i) => fn(i))
export const unit = (v) => Math.min(1, Math.max(0, v))
export const ease = (a, b, t) => {
  const x = unit((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}
export const swell = (a, b, t) => Math.sin(unit((t - a) / (b - a)) * PI)
export const pulse = (q, s) => {
  q.visible = s > 0.003
  q.scale.setScalar(Math.max(0.001, s))
}

// Local instruments project just above the hands. Size is relative to the
// frustum so the display stays readable in both camera modes and on phones.
function privateScope({ m, root, room, eye, quiet }) {
  const pulseMode = m.cue === 'pulse',
    digits = m.cue === 'station'
  const color = pulseMode ? (m.warm ? red : sky) : mint
  const face = group(root),
    dial = group(face)
  box(dial, ink, 0, 0, 0, 3.53, 1.39, 0.18)
  box(dial, '#09232a', 0, 0, 0.108, 3.28, 1.12, 0.068)
  for (const side of [-1, 1]) {
    box(dial, brass, side * 1.64, 0, 0.12, 0.082, 1.22, 0.05)
    for (let j = 0; j < 4; j++) box(dial, color, side * 1.524, 0.35 - 0.238 * j, 0.16, 0.054, 0.114, 0.046)
  }
  const title = pulseMode ? 'NEBBISH' : 'CEEVEESE'
  lettering(dial, title, 0, 0.846, 0.176, 2.06, 5.51, '#162830', pearl)
  let draw
  if (digits) {
    const readout = lettering(
      face,
      String(room.id).padStart(3, '0'),
      0,
      0.06,
      0.16,
      2.18,
      2.63,
      '#09232a',
      color,
      false,
    )
    lettering(face, 'STATION', 0, -0.414, 0.169, 1.18, 5, '#09232a', color, false)
    draw = (t) => {
      readout.visible = t > 0.48
    }
  } else if (pulseMode) {
    const beat = group(face, -0.832, 0, 0.184)
    for (const side of [-1, 1])
      orb(beat, color, side * 0.12, 0.082, 0, 0.198, 0.27, 0.05).rotation.z = -side * 0.66
    gem(beat, color, 0, -0.115, 0, 0.289, 0.231, 0.082)
    const arrow = group(face, 0.45, 0.137, 0.19)
    for (const s of [-1, 1]) rod(arrow, color, [s * 0.23, -0.133, 0], [0, 0.132, 0], 0.059)
    arrow.rotation.z = m.warm ? 0 : PI
    lettering(face, m.warm ? 'WARMER' : 'COOLER', 0.46, -0.235, 0.166, 1.21, 4, '#09232a', color, false)
    draw = (t) => {
      const beatTime = (t - 0.32) % (m.warm ? 0.676 : 0.982)
      beat.scale.setScalar(
        1 + (quiet ? 0.08 : 0.34) * (swell(0, 0.18, beatTime) + swell(0.2, 0.38, beatTime)),
      )
    }
  } else {
    const marks = many(3, (i) => {
      const v = group(face, (i - 1) * 0.662, -0.321, 0.172)
      gem(v, sky, 0, 0.145, 0, 0.196, 0.241, 0.052)
      orb(v, color, 0, 0.386, 0, 0.135, 0.159, 0.038)
      for (let j = 0; j < 2; j++) rod(v, sky, [(j ? 1 : -1) * 0.132, 0, 0], [0, 0.24, 0], 0.036)
      return v
    })
    const needle = box(face, pearl, -1.36, 0, 0.27, 0.033, 0.85, 0.022)
    const arrow = group(face, 0, 0.278, 0.273)
    for (const side of [-1, 1]) rod(arrow, amber, [side * 0.153, 0, 0], [0, 0.156, 0], 0.025)
    draw = (t) => {
      marks.forEach((q, i) => pulse(q, ease(0.28 + i * 0.51, 0.55 + i * 0.51, t)))
      needle.position.x = -1.311 + 2.622 * ease(0.18, 1.83, t)
      needle.visible = t < 1.84
      arrow.visible = t > 1.82
    }
  }
  batch(dial, false)
  const scratch = vec()
  return {
    draw(t) {
      const h = 1.86 * Math.tan((eye.fov * PI) / 360)
      const size = h * Math.min(0.189, eye.aspect * 0.343)
      const fade = ease(0.09, 0.39, t) * (1 - ease(pulseMode ? 3.49 : 4.28, pulseMode ? 3.85 : 4.68, t))
      face.quaternion.copy(eye.quaternion)
      face.position
        .copy(eye.position)
        .sub(root.position)
        .add(scratch.set(0, h * (0.347 + (1 - fade) * 0.07), -1.86).applyQuaternion(eye.quaternion))
      face.scale.setScalar(size * fade)
      if (!quiet) face.rotation.x -= 0.071 * (1 - fade)
      draw(t)
    },
  }
}

function leaves({ m, root, actor, eye, quiet }) {
  const near = m.cue === 'leaves',
    wind = m.cue === 'wind'
  const origin = actor.root.position.clone().sub(root.position)
  const start = group(root, ...origin.toArray())
  if (near) start.quaternion.copy(eye.quaternion)
  const drift = many(near ? 16 : 23, (i) => {
    const q = group(start)
    const c = i % 3 === 0 ? '#bfea8c' : i % 2 ? 0x86bd54 : 0x47bb82
    gem(q, c, 0, 0, 0, 0.153, 0.328, 0.046)
    rod(q, 0xf7e693, [0, -0.32, 0.032], [0, 0.191, 0.032], 0.013)
    return q
  })
  const length = near ? 3.38 : wind ? 4.34 : 2.99
  return {
    draw(t) {
      if (near) {
        start.position.copy(eye.position).sub(root.position)
        start.quaternion.copy(eye.quaternion)
      }
      for (const [i, q] of drift.entries()) {
        const p = unit((t - (i % 7) * 0.12) / (length - 0.746))
        const turn = i * 2.387 + p * (quiet ? 0.26 : 4.28)
        if (near) {
          const r = 0.43 + (i % 5) * 0.147
          q.position.set(r * Math.cos(turn), 0.16 + 0.54 * r * Math.sin(turn), -1.657 - 0.17 * (i % 4))
        } else if (wind) {
          q.position.set(Math.sin(turn) * 3.44, 3.78 - p * 2.22, Math.cos(turn) * 3.79)
        } else {
          const d = 1.16 + p * 5.2
          q.position.set(
            d + 2.7 * Math.sin(turn),
            3.48 + 2.51 * Math.sin(p * PI) + Math.cos(i),
            -d + 1.89 * Math.cos(turn),
          )
        }
        q.rotation.set(0.38 * Math.sin(turn), turn, turn * 0.7)
        pulse(q, swell(0, 1, p) * (near ? 0.31 : 1.41))
      }
      if (wind && t > 0.27 && t < 3.98)
        return {
          title: 'In the wind',
          words: 'Return to the city… before all is lost…',
          point: actor.root.position.clone().add(vec(0, 3.45, 0)),
        }
    },
  }
}

function collapse({ root, spot, m, quiet }) {
  const parts = m.parts.map(({ k, index }) => {
    const at = spot(index).sub(root.position)
    const q = artifact(root, k)
    const spark = halo(root, at.x, at.y, at.z, pearl, 1.77)
    const stars = many(5, (i) => jewel(root, i % 2 ? mint : pearl, 0, 0, 0, 0.05, 0.147, 0.05))
    return { at, q, spark, stars }
  })
  const glint = !parts.length ? gem(root, amber, 0, 0, 0, 0.19) : null
  return {
    draw(t, beat, art, actor) {
      if (glint) {
        glint.position.copy(actor.root.position).sub(root.position)
        glint.position.y += 1.4 + 0.34 * swell(0.2, 0.86, t)
        pulse(glint, 0.137 * (swell(0.23, 0.5, t) + swell(0.51, 0.78, t)))
      }
      for (const [i, { at, q, spark, stars }] of parts.entries()) {
        const age = t - i * 0.108,
          k = ease(0.12, 0.694, age)
        q.position.copy(at)
        q.position.y += 0.44 * Math.sin(k * PI)
        q.rotation.set(0.14, 0.94 + age * (quiet ? 0.22 : 4.14), 0.283)
        pulse(q, 1.2 * (1 - k))
        const light = swell(0.46, 1.32, age)
        spark.scale.set(3 * light, 1.87 * light, 1)
        stars.forEach((o, j) => {
          const u = unit((age - 0.68) / 0.69),
            r = (quiet ? 0.17 : 0.86) * u
          o.position.copy(at).add(vec(r * Math.cos(j * 2.39), 1.36 * u, r * Math.sin(j * 2.39)))
          const f = swell(0.667, 1.414, age)
          o.scale.set(0.04 * f, 0.143 * f, 0.04 * f)
        })
      }
    },
  }
}

function undergrowth({ root, m, site, room, spot, quiet }) {
  if (m.cue === 'breath') {
    const leaf = gem(site, '#c6f98d', 0, 0, 0, 0.102, 0.044, 0.198)
    const mist = many(4, (i) => halo(site, 0, 0, 0, '#a0e6d3', 0.6, 0.61, 0.24))
    return {
      draw(t) {
        const k = ease(1.35, 3.7, t)
        leaf.position.set(0.19 + 0.51 * k, 1.47 + Math.sin(k * PI) * 0.5 - 0.69 * k, 0.9 + 0.32 * k)
        leaf.rotation.z = k * 4.1
        leaf.visible = k > 0
        mist.forEach((o, i) => {
          const s = swell(1.5 + i * 0.14, 3.1 + i * 0.14, t)
          o.position.set(Math.sin(i) * 0.3, 0.92 + k * 0.67, 0.81 + k * 0.61)
          o.scale.set(0.62 * s, 0.36 * s, 1)
        })
      },
    }
  }
  let carried, fallen
  const restore = () => {
    if (fallen) {
      fallen.position.set(0.23, 0.337, 0.28)
      fallen.rotation.z = 0
    }
    if (carried) {
      carried.q.scale.setScalar(1.2)
      carried.q.position.set(carried.x, carried.y, carried.z)
      carried.q.eyes.scale.y = 1
    }
  }
  const start = site.localToWorld(vec(0, 0.791, 0)).sub(root.position)
  const finish = spot(m.index).sub(root.position)
  return {
    draw(t, beat, art) {
      for (let i = 0; i < 5; i++) {
        const strand = art.stone.root.getObjectByName('root-' + i)
        if (strand) strand.scale.y = 1 - 0.85 * ease(0.183 + i * 0.11, 0.69 + i * 0.11, t)
      }
      const leaf = (fallen = art.stone.root.getObjectByName('fallenLeaf'))
      if (leaf) {
        const u = ease(0.44, 2.24, t)
        leaf.position.set(0.23 + (quiet ? 0 : 0.39 * Math.sin(PI * u)), 0.337 + 1.44 * (1 - u), 0.28)
        leaf.rotation.z = (quiet ? 0.09 : 0.53) * Math.sin(u * 3 * PI)
      }
      const o = art.parts.floats.find((o) => o.k === 117 && o.i === m.index)
      if (!o || (carried && o !== carried)) return
      carried = o
      const along = ease(0.98, 2.23, t)
      const q = o.q
      q.position.lerpVectors(start, finish, along)
      q.position.y += Math.sin(PI * along) * (quiet ? 0.16 : 1.59)
      const breath = 1 + swell(0.67, 1.28, t) * 0.132
      q.scale.setScalar(1.86 - 0.66 * along)
      q.scale.y *= breath
      q.rotation.set(0.14 * along, site.rotation.y * (1 - along) + along * 1.83, 0.283 * along)
      q.eyes.scale.y = 1 - 0.92 * (swell(0.693, 0.94, t) + swell(1.04, 1.21, t))
    },
    reset: restore,
  }
}

function gulp({ site, m, at, catalog, quiet }) {
  if (m.room !== 299) return {}
  const call = m.cue === 'hunger',
    reject = m.cue === 'groan'
  const asleep = m.cue === 'doze'
  const puffs = many(6, (i) => halo(site, 0, 0, 0, reject ? red : mint, 1.1))
  const lip = ring(site, reject ? red : pearl, 0, 0.235, 0, 1.913, 0.034, true)
  return {
    draw(t, beat, art) {
      const cap = art.stone.root.getObjectByName('osmotic')
      const strength = call
        ? swell(0.03, 2.76, t) * 0.184 + beat * 0.166
        : asleep
          ? -0.36 * swell(0, 1.94, t)
          : reject
            ? swell(0.64, 1.92, t) * (-0.24 + Math.cos(t * 21) * 0.109)
            : -swell(0.31, 1.51, t) * 0.421
      if (cap) cap.scale.y = 1 + strength * (quiet ? 0.29 : 1)
      lip.scale.setScalar(1.913 * (1 + strength * 0.22))
      for (const [i, o] of puffs.entries()) {
        const k = swell(0.38 + i * 0.082, 1.98 + i * 0.089, t)
        const a = (i * tau) / 6 + t * 0.44
        o.position.set(
          Math.cos(a) * 1.78,
          asleep ? 0.24 + 0.83 * (1 - k) : 0.19 + k * (reject ? 0.37 : 0.79),
          Math.sin(a) * 1.78,
        )
        o.scale.set(1.14 * k, 1.51 * k, 1)
      }
      if (call && t > 0.22 && t < 3.42)
        return { title: 'Osmotic', words: 'Bring me a ' + catalog[m.want].name + '!', point: at(0, 3.24, 0) }
    },
  }
}

function word({ m, root, site, eye, quiet, local }) {
  const q = group(root, -6.12, 3.06, 0)
  q.rotation.y = PI / 2
  if (m.cue === 'wordcall') {
    const mouth = group(q, 0, -0.93, 0.116)
    for (const s of [-1, 1]) ring(mouth, s < 0 ? amber : light, 0, 0, 0, 1, 0.053)
    return {
      draw(t, beat) {
        const open = swell(0.11, 2.94, t)
        mouth.scale.set(1.21 * open, (0.12 + 0.13 * Math.sin(13 * t) + beat * 0.42) * open, 1)
        if (t > 0.39 && t < 2.78)
          return { title: 'Umflungoo', words: 'Yell your guess!', point: local(-6.16, 4.35, 0) }
      },
    }
  }
  const win = m.cue === 'wordwin'
  const start = q.position.clone()
  const finish = site.position.clone()
  // Clear the two hanging banners beside the slot with a ten-letter answer.
  finish.x -= 0.78
  finish.z += 0.81
  finish.y = 4.16
  const look = vec()
  const letters = [...m.word].map((c, i) =>
    lettering(q, c, (i - (m.word.length - 1) / 2) * 0.624, 0, 0, 0.582, 0.737, '#332445', win ? pearl : sky),
  )
  const haze = halo(q, 0, 0, 0.04, win ? amber : sky, 6, 2, 0.36)
  return {
    draw(t) {
      if (win) {
        // Carry the solved word from the west display to the actual prize
        // slot so the player can see it without losing mouse control.
        const travel = quiet ? 1 : ease(0.06, 0.87, t)
        q.position.lerpVectors(start, finish, travel)
        look.copy(eye.position)
        look.y = q.position.y + root.position.y
        q.lookAt(look)
      }
      const k = swell(0, win ? 3.41 : 3.96, t)
      haze.scale.set(7.4 * k, 1.76 * k, 1)
      letters.forEach((o, i) => {
        const x = i - (letters.length - 1) / 2
        const lift = ease(0.13 + 0.042 * i, 0.79 + 0.042 * i, t)
        const out = ease(2.26 + 0.04 * i, 3.18 + 0.044 * i, t)
        o.position.y = (quiet ? 0.11 : win ? 0.73 - 0.036 * x * x : 0.31) * lift + (win ? 0.32 : -0.96) * out
        o.rotation.z = (win ? -x * 0.071 : 0) * lift
        o.scale.y = lift * (1 - out)
        o.scale.x = lift
      })
    },
  }
}
function court({ root, m, courtPoint, quiet }) {
  const victory = m.cue === 'victory',
    bells = m.cue === 'bells',
    serve = m.cue === 'serve'
  const spots = m.trail.map((k) => vec(...courtPoint(k)))
  const bounce = group(root),
    tracks = group(root)
  const ball = orb(bounce, amber, 0, 0, 0, 0.247)
  ring(bounce, pearl, 0, 0, 0, 0.258, 0.033)
  ring(bounce, ink, 0, 0, 0, 0.258, 0.026).rotation.y = PI / 2
  const lamps = spots.map((p, i) => {
    const lamp = group(tracks, ...p.toArray())
    if (bells) {
      lamp.position.z += 0.59
      cyl(lamp, '#eb423c', 0, 0, 0, 0.612, 0.841, 0.281)
      ring(lamp, light, 0, -0.42, 0, 0.606, 0.063, true)
      orb(lamp, amber, 0, -0.527, 0, 0.126)
      halo(lamp, 0, 0, 0, red, 3.4)
    } else {
      ring(lamp, pearl, 0, 0, 0, 0.837, 0.073)
      halo(lamp, 0, 0, 0, amber, 3.21)
    }
    const line = i > 0 && !bells ? cyl(root, pearl, 0, 0, 0, 1, 1) : null
    return { lamp, line }
  })
  return {
    draw(t) {
      const beat = serve ? 0.914 : victory ? 0.278 : bells ? 0.271 : 0.046
      const lag = bells ? 0.697 : victory ? 0.31 : 0
      tracks.position.y = 0.108 * Math.sin(t * 1.74)
      for (const [i, { lamp, line }] of lamps.entries()) {
        const u = t - beat - i * lag
        pulse(lamp, bells ? ease(-0.1, 0.14, u) * (1 - ease(1.46, 1.78, u)) : swell(-0.048, 0.84, u))
        if (bells) lamp.rotation.z = Math.sin(18 * u) * 0.37 * (quiet ? 0.18 : 1)
        if (line) streak(line, spots[i - 1], spots[i], 0.058 * swell(-0.01, 0.687, u))
      }
      const u = serve ? ease(0.22, 0.912, t) : victory ? ease(0.35, 0.957, t) : ease(0, 0.23, t)
      const a = serve ? vec(0, 2.67, -1.45) : (spots.at(-2) ?? spots[0])
      bounce.position.lerpVectors(a, spots.at(-1), u)
      bounce.position.y += (quiet ? 0.09 : 0.48) * Math.sin(PI * u)
      pulse(
        bounce,
        bells
          ? 0
          : (1 - ease(beat + 0.19 + (victory ? 0.66 : 0), beat + 0.52 + (victory ? 0.66 : 0), t)) *
              ease(0, serve ? 0.31 : 0.091, t),
      )
      ball.rotation.y = t * 5
      bounce.rotation.z = quiet ? 0 : t * 6
    },
  }
}
function vacuum({ m, root, spot, quiet }) {
  const scrap = artifact(root, m.scrap)
  const a = spot(m.index).sub(root.position)
  return {
    draw(t, beat, art) {
      const bot = art.parts.floats.find((o) => o.kind === 'robot')
      if (!bot) {
        scrap.visible = false
        return
      }
      // At the server tick the robot has just crossed the room boundary.
      // Lift the scrap first, then pull it in when the jaws reach the aisle.
      const amount = ease(0.74, 2.11, t)
      const radius = Math.sin(PI * amount) * (quiet ? 0.118 : 0.76),
        phase = amount * PI * 3
      const mouth = bot.q.localToWorld(vec(0, -0.22, 0.408)).sub(root.position)
      scrap.position.lerpVectors(a, mouth, amount)
      scrap.position.add(
        vec(
          Math.cos(phase) * radius,
          radius + 0.53 * ease(0, 0.66, t) * (1 - amount),
          Math.sin(phase) * radius,
        ),
      )
      scrap.rotation.set(amount * PI, phase + t * 1.68, 0.137)
      pulse(scrap, 1.2 * (1 - amount ** 6))
      bot.q.jaws.forEach((jaw, i) => (jaw.position.y = -0.22 + (i ? 1 : -1) * swell(1.46, 2.18, t) * 0.136))
    },
  }
}
function payout({ root, m, actor, quiet }) {
  const q = group(root)
  const coins = many(m.count, () => batch(cracker(q), false))
  return {
    draw(t, beat, art, actor) {
      q.position.copy(actor.root.position).sub(root.position)
      q.rotation.y = actor.root.rotation.y
      for (const [i, chip] of coins.entries()) {
        const u = unit((t - 0.483 - i * 0.091) / 1.09)
        const r = swell(0, 1, u)
        chip.position.set(
          0.75 * r * Math.cos(i * 2.39),
          1.53 + (quiet ? 0.26 : 0.98) * r,
          0.49 - 1.27 * (1 - u),
        )
        chip.rotation.set(u * (quiet ? 0.84 : tau), 0, 0.36 * i)
        pulse(chip, r * 0.465)
      }
      if (t > 0.51 && t < 3.12)
        return {
          title: m.count === 12 ? 'Flungoon · top prize' : 'Flungoon',
          words: '+' + m.count + ' crackers',
          point: actor.root.position.clone().add(vec(0, 3.06, 0)),
        }
    },
  }
}
export function sceneEffect(ctx) {
  const { m } = ctx
  switch (m.cue) {
    case 'pinpricks':
      return collapse(ctx)
    case 'station':
    case 'pulse':
    case 'silhouettes':
      return privateScope(ctx)
    case 'leaves':
    case 'wind':
    case 'tremor':
      return leaves(ctx)
    case 'breath':
    case 'uncoil':
      return undergrowth(ctx)
    case 'dodge':
      return {
        draw(t, beat, art) {
          const bot = art.parts.floats.find((o) => o.kind === 'robot')
          if (!bot) return
          const skip = swell(0.063, 0.849, t)
          bot.q.position.x += skip * (ctx.quiet ? 0.12 : 1.07)
          bot.q.position.y += skip * 0.31
          bot.q.rotation.z += skip * 0.36
        },
      }
    case 'vacuum':
      return vacuum(ctx)
    case 'hunger':
    case 'groan':
    case 'doze':
    case 'hatch':
      return gulp(ctx)
    case 'wordwin':
    case 'wordcall':
    case 'lostword':
      return word(ctx)
    case 'serve':
    case 'hop':
    case 'bells':
    case 'victory':
      return court(ctx)
    case 'payout':
      return payout(ctx)
  }
}
