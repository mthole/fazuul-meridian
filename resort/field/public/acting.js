// Actor space. The suit faces -Z and each arm has two 32 cm segments.
// The elbow bends away from the chest. Aim the lower joint in the upper
// joint's frame, so a hand can hold a part while the shoulder rotates.
import * as T from './three.js'
import { PI, tau } from './forms.js'
const a = new T.Vector3(),
  b = new T.Vector3(),
  d = new T.Vector3(),
  pole = new T.Vector3()
const down = new T.Vector3(0, -1, 0),
  qa = new T.Quaternion(),
  qb = new T.Quaternion()
const clamp = (n) => Math.min(1, Math.max(0, n))
export function ease(lo, hi, x) {
  const u = clamp((x - lo) / (hi - lo))
  return u * u * (3 - 2 * u)
}
export function envelope(p, enter = 0.22, leave = 0.79) {
  return ease(0, enter, p) * (1 - ease(leave, 1, p))
}
export function reach(r, i, x, y, z, k) {
  const arm = r.arms[i],
    fore = r.elbows[i]
  d.set(x, y, z).sub(arm.position)
  const len = Math.max(0.09, Math.min(0.639, d.length()))
  d.normalize()
  pole.set(i ? 0.84 : -0.84, -1, 0.25)
  pole.addScaledVector(d, -pole.dot(d)).normalize()
  a.copy(d)
    .multiplyScalar(len * 0.5)
    .addScaledVector(pole, Math.sqrt(0.32 ** 2 - (len * 0.5) ** 2))
  b.copy(d).multiplyScalar(len).sub(a)
  qa.setFromUnitVectors(down, a.normalize())
  qb.setFromUnitVectors(down, b.normalize())
  arm.quaternion.slerp(qa, k)
  qb.premultiply(qa.invert())
  fore.quaternion.slerp(qb, k)
}
const side = new Set([
  'take',
  'drop',
  'inspect',
  'press',
  'read',
  'crack',
  'combine',
  'split',
  'shuffle',
  'kick',
  'think',
])
export const handwork = (name) => side.has(name)
export const timing = {
  take: 1.04,
  drop: 1.03,
  give: 1.44,
  throw: 1.31,
  receive: 1.45,
  shuffle: 1.07,
  feed: 1.57,
  combine: 1.86,
  split: 1.55,
  think: 2.07,
  inspect: 1.55,
  study: 1.51,
  sign: 1.92,
  read: 1.81,
  press: 1.25,
  crack: 1.34,
  kick: 1.54,
  aim: 1.49,
  hum: 3.62,
  hush: 0.5,
  listen: 1.87,
  answer: 2.61,
  say: 1.22,
  yell: 1.31,
  whisper: 1.42,
  wheel: 2.13,
  stand: 1.35,
  switch: 1.23,
  slap: 0.94,
  touch: 1.24,
  tumble: 1.46,
  drink: 2.12,
  clap: 1.4,
  applaud: 1.97,
  spin: 1.26,
  jump: 0.91,
  dance: 2.26,
  cheer: 1.5,
  wave: 1.69,
  walk: 0.36,
  rustle: 0.56,
  bow: 1.68,
  shrug: 1.15,
  whistle: 1.39,
  liftCall: 3.35,
  liftOpen: 0.8,
  liftStep: 0.42,
  liftWarn: 0.4,
  liftShut: 1.15,
  liftAway: 2.1,
  ride: 2.62,
  departure: 3.74,
  sail: 2.86,
  portal: 2.04,
  dock: 1.58,
  undock: 1.55,
  arrive: 1.33,
  depart: 0.93,
  launch: 1.92,
  miss: 0.63,
}
// Seconds from gesture to the private image. Sound and light share the
// same clock. The public action always finishes, even while reading.
export function revealAt(m) {
  return m.what === 'drink' ? 1.04 : m.what === 'stand' ? 0.52 : 0
}
export function duration(what, action) {
  if (action?.response === 'warm') return 0.81
  if (what === 'drop' && action?.trigger) return 1.83
  if (what === 'recital') return action.vocal.end
  if (what === 'loss') return 2.08
  if (what === 'think' && !action?.bad && (action?.k != null || action?.veiled)) return 3.92
  return timing[what] ?? 1.28
}
// Gesture timing is shared with the prop trajectories and the foley score.
export function animate(r, event, p, quiet = false) {
  const { bad } = event
  const v = event.response === 'warm' ? 'inspect' : event.what
  const { body, head, legs, knees } = r
  const t = p * tau,
    k = envelope(p) * (quiet ? 0.38 : 1),
    move = quiet ? 0 : 1
  const contact = ease(0.23, 0.405, p) * (1 - ease(0.46, 0.65, p))
  const bounce = Math.sin(t * 3)
  const nod = (n) => {
    head.rotation.x -= n * k
  }
  if (r.zleen) {
    body.scale.set(1 + 0.065 * k, 1 - 0.1 * k + 0.06 * k * bounce, 1 + 0.05 * k)
    body.rotation.x = -0.23 * k
    body.rotation.z = 0.28 * k * Math.sin(t * 2)
    body.position.y += k * move * (v === 'jump' ? 0.7 : Math.max(0, bounce) * 0.14)
    if (v === 'spin' || v === 'dance') body.rotation.y += ease(0.1, 0.9, p) * tau * move
    return
  }
  const left = (x, y, z, s = k) => reach(r, 0, x, y, z, s)
  const right = (x, y, z, s = k) => reach(r, 1, x, y, z, s)
  const both = (x, y, z, s = k) => {
    left(-x, y, z, s)
    right(x, y, z, s)
  }
  const bend = (n) => {
    const f = n * k * move,
      drop = (1 - Math.cos(f)) * 0.836
    body.position.y -= drop
    for (let i = 0; i < 2; i++) {
      legs[i].position.y -= drop
      legs[i].rotation.x += f
      knees[i].rotation.x -= 2 * f
    }
  }
  switch (v) {
    case 'wave':
      right(0.75 + 0.19 * bounce, 0.81 + 0.046 * Math.sin(6 * t), -0.16)
      body.rotation.z += 0.12 * k
      head.rotation.z = 0.11 * k
      break
    case 'sign': {
      const write = ease(0.18, 0.76, p)
      body.rotation.x -= k * 0.126
      nod(0.31)
      head.rotation.y += (0.17 - write * 0.24) * k
      left(-0.196, 0.015, -0.478)
      right(
        0.058 + 0.21 * write,
        0.227 + 0.04 * move * Math.cos(7 * t),
        -0.459 + 0.043 * move * Math.sin(5 * t),
      )
      break
    }
    case 'bow':
    case 'study':
      body.rotation.x -= k * (v === 'bow' ? 0.85 : 0.23)
      nod(0.13)
      both(0.4, -0.26, 0.05)
      break
    case 'cheer':
    case 'dance': {
      const j = v === 'dance' ? 1 : 0,
        a = 3 * t
      bend(0.46 * (0.5 + 0.5 * Math.cos(a)))
      body.rotation.z += k * Math.sin(a) * 0.24
      body.rotation.y += k * Math.cos(j ? a : t) * 0.38
      left(-0.79 + 0.13 * Math.sin(a), 0.735 + j * 0.49 * Math.sin(a), -0.19)
      right(0.79 + 0.13 * Math.sin(a), 0.735 - j * 0.49 * Math.sin(a), -0.19)
      for (let i = 0; i < 2; i++)
        legs[i].rotation.z += (i ? 1 : -1) * k * (0.14 + j * 0.17 * Math.sin(a + i * PI))
      nod(-0.14 + 0.093 * Math.cos(a))
      break
    }
    case 'clap':
    case 'applaud': {
      const beat = v === 'clap' ? 3 : 4
      const f = 1 - Math.abs(Math.sin(PI * (p * beat - 0.5)))
      both(0.49 - 0.38 * f, 0.295, -0.492)
      nod(0.1 * f)
      break
    }
    case 'shrug':
    case 'sigh':
      both(0.8, v === 'shrug' ? 0.39 : -0.055, -0.33)
      head.rotation.z = k * 0.24
      nod(v === 'shrug' ? -0.06 : 0.3)
      break
    case 'jump':
    case 'stand': {
      const air = clamp((p - 0.18) / 0.65),
        height = 4 * air * (1 - air) * (v === 'stand' ? 0.22 : 0.94) * move
      bend(0.58 * (Math.max(0, 1 - p / 0.24) + ease(0.68, 0.84, p)))
      body.position.y += height
      for (let i = 0; i < 2; i++) {
        legs[i].position.y += height
        legs[i].rotation.x += height * (i ? 0.44 : 0.73)
        knees[i].rotation.x -= height * 0.78
      }
      both(0.88, 0.3 + height * 0.21, -0.32)
      break
    }
    case 'spin':
    case 'tumble':
      body.rotation.y += tau * ease(0.06, 0.94, p) * move
      for (const leg of legs) leg.rotation.y += tau * ease(0.06, 0.94, p) * move
      both(0.94, 0.3, 0)
      bend(0.35)
      break
    case 'sit':
      bend(1.04)
      both(0.29, 0.01, -0.45)
      break
    case 'laugh':
    case 'giggle':
    case 'snort':
      right(0.14, -0.023, -0.397)
      left(-0.29, 0.05, -0.46)
      nod(-0.23 + 0.15 * Math.sin(4 * t))
      body.rotation.x += k * (0.058 + 0.094 * bounce)
      break
    case 'wink':
    case 'smile':
    case 'grin':
    case 'blush':
      head.rotation.z = k * 0.24
      nod(0.12 * Math.sin(t))
      right(0.528, 0.68, -0.296)
      break
    case 'nod':
      nod(0.34 * Math.sin(t * 2))
      break
    case 'salute':
      right(0.405, 0.89, -0.315)
      nod(-0.1)
      break
    case 'say':
    case 'yell':
    case 'whisper':
    case 'whistle':
    case 'yawn':
      right(0.275, 0.58, -0.466)
      if (v === 'yell') left(-0.275, 0.58, -0.466)
      else if (v === 'say') left(-0.62, 0.25 + 0.12 * bounce, -0.39)
      nod((v === 'yell' ? -0.22 : 0.05) + 0.06 * bounce)
      break
    case 'listen':
    case 'hum':
    case 'hush':
      left(-0.53, 0.79, -0.12)
      head.rotation.z = -0.14 * k
      if (v === 'hum') right(0.19, 0.265, -0.412)
      nod(-0.15 + 0.04 * bounce)
      break
    case 'think':
      head.rotation.z = 0.16 * k
      right(0.51, 0.79, -0.255)
      left(-0.47, 0.38 + 0.046 * Math.sin(t), -0.57)
      nod(0.24 - 0.44 * ease(0.15, 0.53, p))
      break
    case 'read':
    case 'inspect':
      both(
        0.255,
        0.284 - (v === 'inspect' && [32, 38].includes(event.k) ? 0.22 * ease(0.18, 0.71, p) : 0),
        -0.565,
      )
      nod(0.31 + 0.06 * Math.sin(t))
      head.rotation.y += k * Math.sin(t) * 0.25
      break
    case 'split':
    case 'combine':
    case 'shuffle':
    case 'crack': {
      const closed =
        v === 'split'
          ? 1 - ease(0.29, 0.62, p)
          : v === 'crack'
            ? 1 - ease(0.4, 0.62, p)
            : ease(0.2, 0.5, p) * (1 - ease(0.53, 0.74, p))
      const pull = bad || v === 'split' ? ease(0.49, 0.59, p) : 0
      both(0.51 - 0.34 * closed + 0.18 * pull, 0.214 + 0.081 * closed, -0.574)
      nod(0.3 - 0.27 * pull)
      bend(0.24 * closed)
      break
    }
    case 'press':
      left(-0.19, 0.146, -0.571)
      right(0.404 - 0.295 * contact, 0.786 - 0.244 * contact, -0.512)
      nod(0.32)
      body.rotation.y -= 0.068 * k
      break
    case 'aim':
    case 'switch':
    case 'touch':
    case 'wheel':
    case 'slap': {
      const push = v === 'aim' ? 1 : contact
      right(v === 'wheel' ? 0.56 + 0.31 * Math.cos(t) : 0.34, 0.207 + push * 0.19, -0.36 - push * 0.32)
      left(-0.4, 0.05 - 0.16 * push, 0.18)
      body.rotation.y += 0.27 * k * push
      body.rotation.x -= k * 0.15 * push
      break
    }
    case 'kick': {
      const wind = ease(0.07, 0.27, p) * (1 - ease(0.28, 0.42, p)),
        snap = ease(0.26, 0.453, p) * (1 - ease(0.48, 0.76, p))
      legs[1].rotation.x += (-0.54 * wind + 1.27 * snap) * move
      knees[1].rotation.x -= 0.85 * wind * move
      body.rotation.z += 0.18 * k
      body.rotation.x += 0.21 * snap * move
      both(0.83, 0.26, 0.02)
      nod(0.33 - 0.46 * snap)
      break
    }
    case 'take':
    case 'receive':
      both(0.29, 0.205, -0.52)
      bend(0.43 * (1 - p))
      body.rotation.x -= 0.21 * k * (1 - p)
      nod(0.27)
      break
    case 'throw':
    case 'give':
    case 'drop':
    case 'feed':
      right(0.4, v === 'throw' ? 0.61 : 0.25, 0.33 - 1.04 * ease(0.18, 0.39, p))
      left(-0.41, -0.04, -0.43 + 0.48 * ease(0.17, 0.47, p))
      body.rotation.y += (-0.35 + 0.82 * ease(0.14, 0.45, p)) * k
      nod(0.11)
      break
    case 'drink': {
      const sip = ease(0.18, 0.45, p)
      right(0.28 - 0.14 * sip, 0.08 + 0.43 * sip, -0.87 + 0.357 * sip)
      if (bad) {
        nod(0.21)
        break
      }
      const dizzy = envelope(ease(0.46, 1, p), 0.45, 0.68)
      nod(-0.36 * sip + 0.51 * dizzy)
      body.rotation.z += 0.145 * move * dizzy
      left(-0.45 - 0.32 * dizzy, -0.34 + 0.4 * dizzy, -0.26)
      break
    }
    case 'teleport':
    case 'miss':
      head.rotation.y += 0.35 * k * Math.sin(2 * t)
      both(0.66, 0.16, -0.29)
      break
    case 'arrive':
    case 'launch':
    case 'travel':
      bend(0.59 * (1 - p))
      both(0.72, -0.02, 0.09)
      break
    default:
      nod(0.23)
      right(0.31, 0.24, -0.59)
  }
  if (bad) head.rotation.y += 0.26 * k * Math.sin(4 * t)
}
