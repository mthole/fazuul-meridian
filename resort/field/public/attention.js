import { stationFor } from './fixtures.js'
import { ease, envelope, reach } from './acting.js'

const clamp = (x, m, M) => Math.min(M, Math.max(m, x))
const identity = (id) =>
  String(id)
    .split('')
    .reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 751, 0) * 0.053

function notice(a, players, room, art, animals) {
  const p = a.root.position
  let best = Infinity,
    yaw = 0,
    pitch = 0,
    kind = null
  function weigh(x, y, z, reach, priority, label) {
    const dx = x - p.x,
      dz = z - p.z,
      d = Math.hypot(dx, dz)
    if (d < 0.29 || d > reach) return
    const angle = -Math.atan2(dx, -dz) - a.root.rotation.y
    const angleY = Math.atan2(Math.sin(angle), Math.cos(angle))
    if (Math.abs(angleY) > 1.42) return
    const cost = d + 0.67 * Math.abs(angleY) + priority
    if (cost >= best) return
    best = cost
    const interest = 1 - ease(reach - 0.96, reach, d)
    yaw = clamp(angleY, -0.961, 0.961) * interest
    pitch = clamp(Math.atan2(y - p.y - 1.89, d), -0.538, 0.461) * interest
    kind = label
  }
  for (const other of players.values()) {
    if (other === a || other.ghost || other.obscured || other.p.afar) continue
    const u = other.root.position
    weigh(u.x, u.y + (other.zleen ? 0.76 : 1.93), u.z, 6.41, -2.1, 'guest')
  }
  for (const ray of animals) {
    if (ray.mode === 'shelter' || ray.mode === 'rest') continue
    weigh(ray.x, ray.y, ray.z, 6.18, ray.mode === 'greet' ? -2.38 : -0.51, 'ray')
  }
  const base = art.root.position
  for (const o of art.parts.floats) {
    if (!o.q.visible) continue
    const q = o.q.position
    weigh(base.x + q.x, base.y + q.y, base.z + q.z, 4.85, 0.23, 'item')
  }
  if (room.site && !(room.id === 336 && !room.device.stage)) {
    const s = stationFor(room)
    weigh(base.x + s.x, base.y + (s.top + s.base) * 0.52, base.z + s.z, 5.84, 0.58, 'machine')
  }
  for (const s of art.dispatch?.stands || [])
    weigh(base.x + s.x, base.y + s.h + 1.54, base.z + s.z, 5.38, 0.58, 'book')
  return { yaw, pitch, kind }
}

// Private discoveries stay local. A visible assembly prompts the same
// reaction independently on the screens of its witnesses.
export function delighted(a, room, time) {
  if (a) a.delight = { room, time, start: null }
}
function reaction(a, t, room, busy, quiet) {
  const event = a.delight
  if (!event) return 0
  if (quiet || room.id !== event.room || t - event.time > 5.51 || t < event.time - 0.11) {
    a.delight = null
    return 0
  }
  if (busy) return 0
  event.start ??= t
  const p = (t - event.start) / 1.387
  if (p >= 1) {
    a.delight = null
    return 0
  }
  const surprise = envelope(p, 0.151, 0.34) * (1 - a.run)
  const bob = Math.sin(Math.PI * ease(0.04, 0.417, p)) * surprise
  const nod = Math.sin(Math.PI * ease(0.355, 0.83, p)) * surprise
  a.body.position.y += 0.059 * bob
  a.body.rotation.x += 0.091 * surprise
  a.head.rotation.x += 0.32 * bob - 0.241 * nod
  a.head.rotation.z += 0.142 * surprise
  const wave = surprise * 0.87
  for (const i of [0, 1]) {
    reach(a, i, (i ? 1 : -1) * (0.527 + 0.13 * bob), 0.431 + 0.207 * bob, -0.404, wave)
  }
  return surprise
}

export function beacon(a, t, calls, quiet) {
  const calling = !a.ghost && !a.p.afar && !!calls?.some((c) => c.id === a.p.id)
  if (a.el && (a.calling !== calling || a.lastName !== a.p.name)) {
    a.calling = calling
    a.lastName = a.p.name
    a.el.classList.toggle('recruiting', calling)
    if (calling) a.el.setAttribute('aria-label', a.p.name + ' · Crew call')
    else a.el.removeAttribute('aria-label')
  }
  if (!a.radio) return
  a.radio.visible = calling
  if (calling) {
    const pulse = quiet ? 0 : Math.max(0, Math.sin(t * 2.17)) ** 3
    a.radio.scale.set(1 + pulse * 0.81, 1 + pulse, 1 + pulse * 0.81)
  }
}
// This runs after pose and action blending. Yaw belongs to steering,
// and a gesture owns the hands until its prop has settled.
export function attention(a, t, dt, room, art, players, flock, busy, quiet) {
  if (a.zleen || !a.antenna) return
  const gaze = (a.gaze ??= { phase: identity(a.p.id), yaw: 0, pitch: 0, ready: 0, kind: null })
  const walk = a.run,
    clock = t + gaze.phase
  const relax = 1 - ease(0.095, 0.68, walk)
  const bend = quiet ? 0 : Math.sin(a.phase - 0.64) * walk
  a.scarf.rotation.set(-0.25 - walk * 0.86 + 0.19 * bend, 0, -0.28 + 0.112 * bend)
  a.antenna.rotation.set(0.057 + 0.096 * bend, 0, 0.14 * bend)
  const clear = !busy && !a.shift && !quiet && !a.obscured && !a.p.afar
  const surprise = reaction(a, t, room, !clear, quiet)
  a.signal.scale.setScalar(0.038 * (1 + surprise * 1.381))
  gaze.ready = clear ? Math.min(1, gaze.ready + Math.min(0.1, dt) * 3.81) : 0
  if (!clear) {
    gaze.kind = null
    gaze.yaw = gaze.pitch = 0
    return
  }
  const look = notice(a, players, room, art, flock)
  gaze.kind = look.kind
  const k = 1 - Math.exp(-dt * 6.781)
  const glance = Math.sin(clock * 1.12) * 0.042
  const wander = look.kind ? glance : 0.186 * Math.sin(clock * 0.66) + 0.071 * Math.cos(clock * 0.887)
  gaze.pitch += (look.pitch - gaze.pitch) * k
  gaze.yaw += (look.yaw + wander - gaze.yaw) * k
  const weight = relax * gaze.ready * (1 - 0.79 * surprise)
  const shift = 0.037 * Math.sin(clock * 1.47) * weight
  a.body.position.x += shift
  a.body.rotation.z -= shift * 0.81
  a.body.rotation.y += 0.121 * gaze.yaw * weight
  a.head.rotation.y += 0.869 * gaze.yaw * weight
  a.head.rotation.x += gaze.pitch * weight
  a.head.rotation.z += (look.kind === 'ray' ? 0.176 : glance * 0.9) * weight
  if (look.kind === 'ray') {
    // A cautious palm up, held below the animal and clear of the visor.
    reach(a, gaze.yaw > 0 ? 0 : 1, (gaze.yaw > 0 ? -1 : 1) * 0.374, 0.224, -0.58, weight * 0.68)
  } else if (!look.kind) {
    const wrist = envelope(((clock % 22.73) - 12.09) / 2.75, 0.293, 0.732) * weight
    if (wrist) {
      reach(a, 0, -0.133, 0.216, -0.542, wrist)
      reach(a, 1, 0.101, 0.134, -0.502, wrist)
      a.head.rotation.x -= wrist * 0.532
      a.head.rotation.y += wrist * 0.237
    }
  }
}
