import { implement, study } from './tactile.js'
import { impact, chute, robotCatch } from './reactions.js'
import { reenact } from './echoes.js'
import * as T from './three.js'
import { box, group, orb, cyl, gem, ring, PI, tau, brass, light, rod } from './forms.js'
import { passageMark } from './threshold.js'
import { vision } from './visions.js'
import { lossEffect, recitalEffect } from './resonance.js'
import { artifact, cracker } from './relic.js'
import { ease, envelope, revealAt } from './acting.js'
import { cloud, tracer, halo, sleeve, streak } from './light.js'

const vec = () => new T.Vector3()
const mix = (a, b, t) => a + (b - a) * t
const ramp = (a, b, t) => Math.min(1, Math.max(0, (t - a) / (b - a)))
const lerp = (a, b, t, h = 0) => {
  const v = vec().copy(a).lerp(b, t)
  v.y += 4 * t * (1 - t) * h
  return v
}
const palette = { red: '#ff786b', green: '#6bffbd', blue: '#79caff', yellow: '#ffdf6d', purple: '#dc94ff' }
export function hueOf(m) {
  return m.bad
    ? '#ff8b69'
    : (palette[m.tone] ??
        {
          combine: '#ffcd78',
          split: '#ffbb87',
          think: '#ddb2ff',
          kick: '#ffb575',
          read: '#75f8d2',
          listen: '#aeccff',
          hum: '#9deaf3',
          answer: '#ffda8e',
          drink: '#81fff3',
          stand: '#ffe997',
          take: '#78ffe3',
          whisper: '#d8aeff',
          drop: '#91d5ff',
          give: '#a4ffd2',
          feed: '#ffe195',
          press: '#85eeff',
          crack: '#ff9a51',
        }[m.what] ??
        '#ffdf8b')
}
// Props and hands share a coordinate system with the articulated suit.
// In first person the same pose is transformed into the camera's frame.
function workspace(actor, eye, first) {
  const root = actor.root,
    baby = actor.zleen
  const scale = first ? 0.545 * Math.min(1, Math.max(0.72, eye.aspect * 1.68)) : 1
  const local = (x, y, z) => {
    const q = new T.Vector3(x, y, z)
    if (first) {
      q.y -= 1.64
      q.multiplyScalar(scale)
      q.z = Math.min(-0.79, q.z - 0.84)
      q.y = Math.min(0.313, Math.max(-0.54, q.y))
      return q.applyQuaternion(eye.quaternion).add(eye.position)
    }
    if (baby) q.y *= 0.73
    return q.applyQuaternion(root.quaternion).add(root.position)
  }
  const hand = (i) => {
    if (baby) return local(i ? 0.38 : -0.38, 1.46, -0.88)
    const v = actor.hands[i].getWorldPosition(vec())
    if (!first) return v
    root.worldToLocal(v)
    return local(v.x, v.y, v.z)
  }
  return { local, left: hand(0), right: hand(1), scale }
}
function item(root, k, veiled) {
  if (Number.isInteger(k) && !veiled) return artifact(root, k)
  const token = group(root)
  gem(token, veiled ? 0x8264aa : brass, 0, 0, 0, 0.387, 0.419, 0.387)
  ring(token, veiled ? '#ddb8f4' : light, 0, 0, 0, 0.42, 0.023, true)
  return token
}
function show(q, where, size, time, spin = 1, tilt = 0.2) {
  if (!q) return
  q.visible = size > 0.001
  if (!q.visible) return
  q.position.copy(where)
  q.scale.setScalar(size)
  q.rotation.set(tilt, time * spin, -0.1 + Math.sin(time) * 0.14)
}
function landing(target, point) {
  if (!target) return point
  const hand = target.hands[0]
  return hand ? hand.getWorldPosition(vec()).lerp(target.hands[1].getWorldPosition(vec()), 0.5) : point
}
function marks(root, hue, count = 3) {
  const loops = []
  for (let i = 0; i < count; i++) {
    const o = ring(root, hue, 0, 0, 0, 1, 0.027)
    o.visible = false
    loops.push(o)
  }
  return (x, anchor, eye, r, gap = 0.08) => {
    for (let i = 0; i < count; i++) {
      const u = x * 1.26 - i * gap
      const o = loops[i]
      o.visible = u > 0 && u < 1 && r > 0.001
      if (!o.visible) continue
      o.position.copy(anchor)
      o.quaternion.copy(eye.quaternion)
      const f = r * Math.sin(u * PI * 0.76) * envelope(u, 0.15, 0.77)
      o.scale.set(f, f, 0.96 * f)
    }
  }
}
function note(root, hue) {
  const t = group(root)
  orb(t, hue, -0.08, 0, 0, 0.068, 0.049, 0.04).rotation.z = 0.37
  rod(t, hue, [-0.023, 0, 0], [-0.023, 0.24, 0], 0.014)
  rod(t, hue, [-0.023, 0.22, 0], [0.075, 0.18, 0], 0.03, 0.015)
  return t
}

export function stageProps(root, m, quiet) {
  const v = m.what,
    hue = hueOf(m)
  if (v === 'loss') return lossEffect(root, m, quiet)
  if (m.vocal) return recitalEffect(root, m, quiet)
  const dream = m.vision ? vision(root, m.vision, quiet) : null
  if (v === 'recall')
    return ({ eye, origin, dismissed, side, elapsed }) => dream(0.58, eye, origin, dismissed, side, elapsed)
  const parts = m.pair ?? (m.veiled ? [null, null] : [])
  const primary =
    Number.isInteger(m.k) || m.veiled ? item(root, m.k, m.veiled) : v === 'give' ? cracker(root) : null
  const combined = ['combine', 'split', 'shuffle'].includes(v)
  const pair = combined
    ? parts.map((k) => item(root, k, m.veiled))
    : m.pair
      ? [null, item(root, parts[1], m.veiled)]
      : []
  const tool = implement(root, m, primary, pair[1], quiet)
  const touch =
    (v === 'inspect' || v === 'read') && !m.veiled && primary ? study(primary, m.k, v === 'read') : null
  const writer = v === 'sign' && group(root)
  if (writer) {
    writer.name = 'Field stylus'
    rod(writer, brass, [0, -0.173, 0], [0, 0.306, 0], 0.022, 0.044)
    cyl(writer, light, 0, 0.271, 0, 0.049, 0.076)
    orb(writer, '#a3ffe7', 0, -0.197, 0, 0.033)
  }
  const slate = v === 'sign' && group(root)
  if (slate) {
    box(slate, brass, 0, 0, 0, 0.56, 0.049, 0.326)
    box(slate, 0x214854, 0, 0.027, 0, 0.517, 0.009, 0.29)
    for (let i = 0; i < 5; i++)
      box(slate, '#96f6d6', i * 0.064 - 0.171, 0.039, 0, 0.077, 0.009, 0.014).rotation.y =
        i % 2 ? 0.479 : -0.479
  }
  const scatter = m.scatter?.slice(1).map((k) => item(root, k, false)) ?? []
  const hiddenGrab = m.response === 'grab' && m.out == null
  const result =
    m.out != null || (v === 'combine' && m.veiled) || hiddenGrab
      ? item(root, m.out, m.veiled || hiddenGrab)
      : null
  const intercept = impact(root, m, quiet)
  const change = v === 'tumble' ? chute(root, quiet) : null
  const catchBot = m.bot && !m.bad ? robotCatch(root, m, quiet) : null
  const dust = cloud(root, hue),
    spark = halo(root, hue)
  const path = tracer(root, hue)
  const line = cyl(root, hue, 0, 0, 0, 1, 1, 1, 8)
  const rings = marks(root, hue)
  const palms = [sleeve(root, -1), sleeve(root, 1)]
  const thoughts = v === 'think' ? Array.from({ length: 3 }, () => orb(root, hue, 0, 0, 0, 0.04)) : []
  const music = ['hum', 'whistle', 'dance', 'cheer', 'answer'].includes(v)
    ? [note(root, hue), note(root, hue), note(root, hue)]
    : []
  const resultScene = m.outcome && primary ? reenact(root, m, primary, quiet) : null
  const transit = m.trip ? passageMark(root, m, quiet) : null
  const spinRate = quiet ? 0.3 : 1
  return function update({
    time,
    p,
    elapsed,
    beat,
    dismissed,
    side,
    actor,
    other,
    eye,
    first,
    receiving,
    site,
    floor,
    source,
    origin,
    landings,
  }) {
    let reserved
    const u = p * tau,
      k = envelope(p, 0.18, 0.84),
      hit = envelope(ramp(0.32, 0.7, p), 0.18, 0.35)
    const { local, left: L, right: R, scale: s } = workspace(actor, eye, first)
    const mid = lerp(L, R, 0.5)
    const chest = local(0.03, 1.41, -0.92)
    const palm = local(0.14, 1.4, -0.72)
    const catcher = receiving && other && ['give', 'throw'].includes(v) ? workspace(other, eye, true) : null
    const otherEnd = catcher
      ? lerp(catcher.left, catcher.right, 0.5)
      : other
        ? landing(other, other.root.position.clone().add(new T.Vector3(0, 1.2, 0)))
        : palm
    const propSpin = actor.root.rotation.y + u * spinRate * 0.36
    const fxSize = s * (quiet ? 0.41 : 1)
    const mark = (at, r) => {
      spark.visible = r > 0.01
      spark.position.copy(at)
      spark.scale.setScalar(fxSize * r)
    }
    for (const q of [primary, ...pair, result]) if (q) q.visible = false
    palms[0](eye, catcher?.left ?? L, (first || catcher) && k > 0.05)
    palms[1](eye, catcher?.right ?? R, (first || catcher) && k > 0.05)
    spark.visible = false
    line.visible = false
    const fly = (q, a, b, y, t, from, to, turn = 1) => {
      const pos = lerp(a, b, t, y)
      show(q, pos, mix(from, to, t), propSpin + t * turn * PI, 1, 0.15 + t * turn * PI * 0.55)
      path(a, b, y, t, 0.048 * fxSize, 0.27)
      return pos
    }
    if (m.response === 'warm' && primary) {
      show(primary, mid, 0.64 * k * s, propSpin, 0.32)
      mark(primary.cap?.getWorldPosition(vec()) ?? mid, 0.73 * hit)
      return
    }
    if (writer) {
      writer.position.copy(R)
      writer.quaternion.copy(first ? eye.quaternion : actor.root.quaternion)
      writer.rotateZ(-0.34)
      writer.scale.setScalar(k * s)
      slate.position.copy(L).lerp(R, 0.48)
      slate.position.y = L.y + 0.04 * s
      slate.quaternion.copy(first ? eye.quaternion : actor.root.quaternion)
      slate.scale.setScalar(k * s)
      for (let i = 2; i < 7; i++) slate.children[i].visible = p > 0.2 + 0.115 * (i - 2)
      mark(writer.localToWorld(new T.Vector3(0, -0.197, 0)), 0.24 * k)
      return
    }
    if (combined) {
      const make = v === 'combine',
        reverse = v === 'split'
      const phase = reverse ? 1 - p : p
      const progress = ease(0.15, 0.49, phase)
      const bounce = m.bad ? ease(0.5, 0.73, p) : 0
      const swap = v === 'shuffle'
      const cross = ease(0.27, 0.72, p)
      const pivot = local(0, 1.69, -0.88)
      const magnify = envelope(phase, 0.22, 0.8)
      pair.forEach((q, i) => {
        const sign = i ? 1 : -1
        const hand = i ? R : L
        const close = swap ? cross : progress - bounce
        const x = swap ? sign * (1 - 2 * close) * 0.5 : sign * (0.56 * (1 - close) + 0.058)
        const y = swap ? 1.56 + sign * 0.23 * Math.sin(PI * close) : 1.65 + Math.sin(PI * close) * 0.19 * sign
        const outer = local(x, y, -0.86)
        const pos = lerp(swap && p > 0.6 ? (i ? L : R) : hand, outer, magnify, 0.13 * s)
        const size = swap || m.bad ? 0.53 : 0.59 * (1 - ease(0.413, 0.52, phase))
        show(q, pos, size * k * s, propSpin + sign * u * spinRate)
      })
      if (!swap) {
        const reveal = ease(0.45, 0.57, phase) * (1 - ease(0.83, 1, phase))
        const center = lerp(chest, pivot, reveal, 0.18 * s)
        show(
          make ? result : primary,
          center,
          0.82 * reveal * s * (1 + 0.18 * Math.sin(reveal * PI)),
          actor.root.rotation.y + 2.33 + (0.69 - phase) * 1.73 * spinRate,
        )
        const flash = ramp(0.429, 0.945, p)
        dust(pivot, flash, 'sparks', 0.94 * fxSize)
        rings(ramp(0.402, 0.92, p), pivot, eye, 0.93 * fxSize)
        mark(pivot, 1.4 * Math.sin(reveal * PI))
      } else dust(chest, p, 'orbit', 0.79 * fxSize)
    } else if (v === 'think') {
      if (dream && first) palms[1](eye, R, false)
      const rise = ease(0.1, 0.54, p) * (1 - ease(0.757, 0.966, p))
      const high = dream
        ? local(first ? 0.056 : (side ?? 1) * -0.62, first ? 1.66 : 2.29, first ? -1.03 : -0.72)
        : local(first ? -0.32 : -0.57, first ? 2.02 : 2.67, first ? -0.79 : -0.25)
      const thought = lerp(L, high, rise, 0.21 * s)
      show(primary, thought, (first && dream ? 0.495 : 0.646) * k * s, propSpin + rise * 2.3 * spinRate)
      const at = primary ? thought : high
      if (dream) reserved = dream(p, eye, at, dismissed, side)
      dust(at, p, 'orbit', 0.705 * fxSize)
      mark(at, 0.84 * k)
      for (const [i, q] of thoughts.entries()) {
        const n = 0.28 + i * 0.207
        q.position.copy(lerp(local(-0.55, 1.91, 0), at, n))
        q.position.y += 0.069 * Math.sin(u * 2 - i)
        q.scale.setScalar((0.043 + 0.024 * i) * k * s * rise)
      }
      if (m.site && site && p > 0.45) {
        streak(line, at, site, 0.018 * hit * s)
        rings(ramp(0.42, 1, p), site, eye, 0.83 * fxSize)
      }
    } else if (v === 'press' || v === 'inspect' || v === 'read' || v === 'crack') {
      const at = lerp(L, chest, v === 'press' ? 0.51 : 0.9)
      if (v === 'press') at.y -= 0.09 * s
      const press = ease(0.23, 0.401, p) * (1 - ease(0.47, 0.622, p))
      const size = v === 'crack' && !m.bad ? 1 - ease(0.4, 0.61, p) : 1
      if (v === 'inspect' && (m.viewer || source)) {
        // The stand keeps moving while its mesh is masked. Follow that exact
        // transform on the way out and on return for a typed inspection.
        const lift = source ? ease(0, 0.26, p) * (m.viewer ? 1 : 1 - ease(0.72, 1, p)) : 1
        const handoff = m.viewer ? 1 - ease(0.46, 0.56, p) : 1
        const where = source ? lerp(source.getWorldPosition(vec()), at, lift, 0.52) : at
        const scale = source ? mix(source.scale.x, 0.662 * s, lift) : 0.662 * k * s
        show(primary, where, scale * handoff, propSpin + lift * 1.76)
        if (source && lift < 1 && primary.visible)
          primary.quaternion.slerp(source.getWorldQuaternion(new T.Quaternion()), 1 - lift)
        at.copy(where)
      } else show(primary, at, 0.662 * size * k * s, propSpin, 1, 0.078 + press * 0.13)
      let fingertip = local(0.07, 1.526, -0.61)
      if (v === 'press' && primary?.cap) {
        // Turn side and underside switches upright. Use the cap itself
        // to seat the tool under the glove, then compress the plunger.
        const cap = primary.cap
        cap.position.y = cap.userData.travel
        primary.quaternion.copy(first ? eye.quaternion : actor.root.quaternion)
        primary.rotateY(first ? 0.104 : 1.916)
        primary.rotateX(0.36 - cap.parent.rotation.x - 0.117 * press)
        const target = local(first ? -0.08 : 0.054, 1.506, -0.576)
        primary.position.addScaledVector(target.sub(cap.getWorldPosition(vec())), k)
        cap.position.y -= 0.066 * press
        fingertip = cap.getWorldPosition(vec())
        if (first) {
          const point = local(0.391 - 0.379 * press, 1.92 - 0.347 * press, -0.547)
          palms[1](eye, lerp(R, point, k), k > 0.05)
          const support = primary.position
            .clone()
            .add(new T.Vector3(-0.154, -0.171, 0.018).multiplyScalar(s).applyQuaternion(eye.quaternion))
          palms[0](eye, lerp(L, support, k), k > 0.05)
        }
      } else if (v === 'press' && primary?.wire) primary.wire.rotation.y = 0.69 + press * 1.07
      if (primary) {
        touch?.(p, quiet)
        at.copy(primary.position)
      }
      if (v === 'press' || v === 'crack') {
        mark(fingertip, 1.6 * hit)
        rings(ramp(0.33, 0.99, p), fingertip, eye, 0.84 * fxSize)
        dust(at, ramp(0.364, 0.96, p), 'sparks', 0.797 * fxSize)
      } else {
        const a = local(-0.45, 1.65 - 0.5 * p, -0.96),
          b = local(0.46, 1.65 - 0.5 * p, -0.96)
        const scan = m.viewer ? 1 - ease(0.46, 0.56, p) : 1
        streak(line, a, b, 0.012 * s * k * scan)
        dust(at, p, 'orbit', 0.63 * fxSize * scan)
      }
      if (result && floor) {
        const t = ease(0.427, 0.916, p)
        fly(result, at, floor, 0.89 * s, t, 0, 1.2, 1.53)
      } else if (result) show(result, at, 0.714 * k * s * ease(0.399, 0.61, p), propSpin)
    } else if (v === 'kick') {
      const shoe = local(0.31, first ? 0.971 : 0.68, -0.976)
      const at =
        p < 0.43
          ? lerp(R, shoe, ease(0.1, 0.415, p), 0.15 * s)
          : lerp(shoe, chest, ramp(0.43, 0.89, p), 1.03 * s)
      const hinge = primary?.spokes && result
      if (hinge)
        primary.spokes.forEach(
          (o, i) => (o.rotation.x = PI * (quiet ? 0.21 : 1) * ease(0.228 + i * 0.017, 0.534, p)),
        )
      const change = hinge ? ease(0.51, 0.591, p) : result || m.consumed ? ease(0.42, 0.5, p) : 0
      show(primary, at, 0.611 * s * k * (1 - change), propSpin + u * spinRate, 0.3, u * spinRate * 2)
      show(result, at, 0.611 * s * k * change, propSpin + u * spinRate, 0.3, u * spinRate * 2)
      dust(shoe, ramp(0.37, 0.8, p), 'sparks', 0.8 * fxSize)
      path(shoe, chest, 1.03 * s, ramp(0.43, 0.89, p), 0.043 * fxSize)
    } else if (v === 'aim') {
      show(primary, palm, 0.67 * s * k, propSpin, 0.36, 0.96)
      const at = other
        ? otherEnd
        : m.site && site
          ? site
          : pair[1]
            ? local(-0.66, 1.69, -1.13)
            : local(0, 1.56, -4.51)
      show(pair[1], at, 0.58 * s * k, propSpin)
      const gain = envelope(p, 0.39, 0.64)
      if (m.response === 'snap' && primary?.jaws) {
        primary.jaws.forEach((jaw, i) => (jaw.rotation.z = (i ? 1 : -1) * 0.624 * ease(0.276, 0.42, p)))
      }
      const contact = other && intercept ? intercept(p, palm, at) : at
      if (m.response !== 'grab' && m.response !== 'antenna') streak(line, palm, contact, 0.018 * gain)
      tool?.(p, palm, contact, eye)
      dust(at, ramp(0.27, 0.86, p), 'sparks', 0.76 * fxSize)
      mark(palm, gain * 1.08)
      if (result && m.response === 'grab' && other) {
        show(result, contact, 0.618 * s * k * ease(0.38, 0.46, p), propSpin)
      } else if (result && !intercept)
        fly(result, at, floor ?? mid, 0.61, ease(0.427, 0.92, p), 0, floor ? 1.2 : 0.62 * s * k)
    } else if (m.bot && floor) {
      if (catchBot) catchBot(p, primary, floor, L, mid)
      else {
        path(R, floor, 0.59, ease(0.13, 0.84, p), 0.039 * fxSize)
        mark(floor, 0.63 * k)
      }
    } else if (['take', 'drop', 'give', 'throw', 'feed'].includes(v)) {
      const take = v === 'take',
        feed = v === 'feed',
        drop = v === 'drop'
      const from = take ? (floor ?? site ?? chest) : R
      const to = take ? mid : drop ? floor : feed ? site : otherEnd
      const end = to ?? chest
      const hitAt = feed ? 0.607 : 0.79
      const t = ease(take ? 0.042 : m.trigger ? 0.379 : 0.23, hitAt, p)
      const spring = v === 'throw' ? 1.61 : v === 'give' ? 0.71 : take ? 0.82 : 0.88
      const go = m.bad ? t - ease(hitAt, 0.949, p) : t
      const at = fly(
        primary,
        from,
        end,
        spring,
        go,
        take ? 1.2 : 0.5 * k * s * (m.trigger ? ease(0.299, 0.381, p) : 1),
        take ? 0.61 * k * s : drop ? 1.2 : feed && !m.bad ? 0.002 : 0.54 * k * (catcher ? 0.58 : s),
        0.91,
      )
      for (const [i, q] of scatter.entries()) {
        const go = ease(m.trigger ? 0.381 + 0.049 * i : 0.1 + 0.09 * i, 0.78, p)
        const at = lerp(i % 2 ? L : R, landings[i], go, spring + 0.13 * i)
        show(
          q,
          at,
          mix(k * 0.49 * s * (m.trigger ? ease(0.299, 0.381, p) : 1), 1.2, go),
          propSpin + go * 4.13 * (i % 2 ? 1 : -1),
        )
      }
      if (m.bad) mark(at, 0.79 * k)
      if (feed) tool?.(p, from, end, eye)
      if (v === 'give' && m.k === undefined) mark(at, 0.58 * k)
      dust(end, ramp(hitAt - 0.11, 1, p), 'sparks', 0.71 * fxSize)
      if (feed && result) {
        const back = ease(0.556, 0.9, p)
        fly(result, end, mid, 0.93, back, 0.01, 0.59 * s * k)
        if (m.out === 57) {
          result.rotation.z += Math.sin(back * 16.2) * (quiet ? 0.08 : 0.56)
          result.scale.y *= 0.56 + ease(0.11, 0.42, back) * 0.47
          result.position.y += Math.sin(back * PI) * 0.29
        }
      }
    } else if (v === 'drink' && m.site && site) {
      const visor = local(0.03, 1.85, first ? -0.98 : -0.5)
      // A spent pump never delivers liquid or the lightheaded recovery.
      if (m.bad) {
        mark(site, k * 0.51)
        rings(p, site, eye, fxSize * 0.35)
      } else {
        const sip = ease(0.08, 0.472, p)
        const drop = lerp(R, visor, ease(0.33, 0.51, p))
        path(site, drop, 0.39, sip * 1.44, 0.073 * fxSize, 0.44)
        mark(lerp(site, drop, sip, 0.39), k * (1 - ease(0.5, 0.73, p)) * 0.96)
        const echo = ramp(0.42, 1, p)
        rings(echo, visor, eye, 0.76 * fxSize)
        dust(visor, echo, 'orbit', fxSize * 0.65)
        if (dream) reserved = dream(0.58, eye, visor, dismissed, side, elapsed - revealAt(m))
      }
    } else if (v === 'stand' && m.site && site) {
      const spark = lerp(site, chest, ease(0.19, 0.66, p))
      rings(ramp(0.2, 1, p), site, eye, 0.94 * fxSize)
      path(site, chest, 0.26, ease(0.14, 0.74, p) * 1.38, 0.047 * fxSize)
      mark(spark, k * 0.89)
      dust(spark, p, 'orbit', fxSize * 0.58)
      if (dream) reserved = dream(0.58, eye, spark, dismissed, side, elapsed - revealAt(m))
    } else if (['switch', 'wheel', 'touch', 'slap', 'study', 'travel', 'listen'].includes(v)) {
      const place = m.site && site ? site : other ? otherEnd : chest
      const go = ease(0.11, 0.424, p)
      const near = lerp(R, place, go, 0.43)
      path(R, place, 0.43, go, 0.062 * fxSize)
      mark(near, k * 1.41)
      if (v === 'switch' || v === 'slap' || v === 'wheel')
        streak(line, R, near, 0.018 * fxSize * envelope(p, 0.22, 0.458))
      dust(place, ramp(0.322, 0.911, p), v === 'study' ? 'orbit' : 'sparks', fxSize * 0.89)
      rings(ramp(0.326, 1, p), place, eye, fxSize * (v === 'wheel' ? 1.39 : 0.86))
    } else if (['launch', 'depart', 'arrive', 'answer', 'tumble'].includes(v)) {
      change?.(p, actor)
      const center = v === 'answer' && site ? site : origin
      transit?.(center, p, time)
      // From inside the helmet the arrival sparks otherwise cross the
      // near plane, hiding the actual outcome of a detector crossing.
      if (v === 'arrive' && !actor.root.visible) {
        const ahead = new T.Vector3(0, -0.19, -1.22).applyQuaternion(eye.quaternion).add(eye.position)
        dust(ahead, p, 'launch', fxSize * 0.48)
        return
      }
      dust(center, p, 'launch', fxSize)
      rings(p, center, eye, fxSize * 1.61)
      mark(center, 1.7 * k)
    } else {
      const face = local(first ? 0.24 : 0.49, first ? 1.61 : 1.968, -0.56)
      const claps = v === 'clap' || v === 'applaud'
      const beat = claps ? (p * (v === 'clap' ? 3 : 4)) % 1 : p
      const at = claps
        ? mid
        : ['whisper', 'say', 'yell', 'whistle', 'hum', 'laugh', 'hush', 'yawn'].includes(v)
          ? face
          : v === 'jump' || v === 'dance'
            ? local(0, 0.26, 0)
            : R
      const rhythm = [
        'wave',
        'whisper',
        'nod',
        'salute',
        'bow',
        'cheer',
        'whistle',
        'dance',
        'jump',
        'spin',
        'hum',
        'listen',
        'say',
        'yell',
      ].includes(v)
      if (claps) mark(at, 0.91 * Math.max(0, 1 - Math.abs(beat - 0.5) * 6))
      else if (rhythm) mark(at, (v === 'whisper' ? 0.488 : 0.828) * k)
      if (v === 'whisper' || v === 'say' || v === 'yell' || v === 'hum') {
        rings(
          v === 'hum' ? (p * 3) % 1 : p,
          at,
          eye,
          fxSize * (v === 'yell' ? 1.2 : v === 'whisper' ? 0.302 : 0.635),
        )
      } else
        dust(
          at,
          claps ? ramp(0.5, 1, beat) : p,
          v === 'dance' || v === 'spin' ? 'orbit' : 'sparks',
          fxSize * (v === 'dance' ? 1.3 : rhythm ? 0.591 : 0.397),
        )
    }
    if (result && ['touch', 'slap', 'yell'].includes(v) && site) {
      const t = ease(0.398, 0.916, p)
      fly(result, site, floor ?? mid, 1.16, t, 0, floor ? 1.2 : 0.71 * s * k, 1.68)
      mark(site, 0.94 * hit)
    }
    // The room's live model takes over on landing.
    if (v === 'drop' && p >= 0.79) {
      if (primary) primary.visible = false
      for (const q of scatter) q.visible = false
    }
    if (floor && result && p >= 0.916) result.visible = false
    for (let i = 0; i < music.length; i++) {
      const t = (p * 1.7 + i / 3) % 1
      const n = music[i]
      const at = v === 'answer' && site ? site : local(0.55, 2.084, -0.166)
      n.position.copy(at)
      n.position.y += t * 1.31 * s
      n.position.x += 0.27 * Math.sin(i + t * 4) * s
      n.quaternion.copy(eye.quaternion)
      n.rotateZ(Math.sin(t * 7 + i) * 0.26)
      n.scale.setScalar(k * envelope(t) * fxSize)
    }
    if (resultScene) return resultScene({ t: elapsed, p, eye, actor, first, local, s, beat, side })
    return reserved
  }
}
