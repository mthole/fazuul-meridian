import { stationFor } from './fixtures.js'
import { standsFor } from './waybook.js'

// A handful of winged animals live in persistent clearings. Their circuit
// follows island time. Only nearby, perceptible suits can interrupt it.
const tau = 2 * Math.PI
const clamp = (v, m = 0, M = 1) => Math.min(M, Math.max(m, v))
const special = new Set([48, 77, 108, 172, 193, 202, 214, 237, 262])
export function habitat(room) {
  if (
    room.id < 4 ||
    room.id > 284 ||
    room.center.level !== 'surface' ||
    room.zone !== 'jungle' ||
    [64, 137, 251, 284].includes(room.id)
  )
    return false
  return special.has(room.id) || (room.id * 83 + 11) % 211 < 65
}
export function hatch(room) {
  const { x, z } = room.center
  const hand = room.id === 202 ? 1 : -1
  const obstacles = standsFor(room.id).map((s) => ({ x: x + s.x, z: z + s.z, r: s.w / 2, top: s.top }))
  if (room.site) {
    const site = stationFor(room)
    obstacles.push({ x: x + site.x, z: z + site.z, r: site.r, top: site.top })
  }
  return {
    obstacles,
    id: room.id,
    x: x + hand * 2.72,
    z: z - 2.71,
    homeX: x + hand * 2.72,
    homeZ: z - 2.71,
    hand,
    phase: room.id * 1.712,
    bank: 0,
    yaw: 0,
    pitch: 0,
    beat: 0,
    alarm: 0,
    patience: 0,
    visitor: null,
    look: 0,
    startled: 0,
    chirped: false,
    mode: 'patrol',
  }
}

export function fly(a, clock, dt, players, rain, ground, still = false) {
  dt = clamp(dt, 0, 0.1)
  const arc = still ? a.phase : clock * 0.573 + a.phase
  const px = a.homeX + Math.sin(arc) * 2.84
  const pz = a.homeZ + Math.cos(arc * 2) * 1.917
  const altitude = 2.33 + 0.738 * Math.sin(arc * 1.61) + 0.211 * Math.sin(arc * 4.13)
  let target = null,
    range = 8.41,
    threat = null,
    danger = 4.07
  if (!still && rain < 0.38)
    for (const guest of players.values()) {
      if (guest.ghost || guest.obscured || guest.shift) continue
      const pos = guest.root.position
      const d = Math.hypot(a.x - pos.x, a.z - pos.z)
      const u = Math.hypot(a.homeX - pos.x, a.homeZ - pos.z)
      if (guest.run > 0.32 && d < danger) {
        threat = pos
        danger = d
      } else if (guest.run < 0.155 && u < range) {
        range = u
        target = guest
      }
    }
  a.sound = null
  a.alarm = Math.max(0, a.alarm - dt)
  if (threat && !a.alarm) {
    let dx = a.x - threat.x,
      dz = a.z - threat.z
    if (danger < 0.076) {
      dx = a.hand
      dz = 0.28
    }
    const n = Math.hypot(dx, dz)
    a.evadeX = clamp(a.x - a.homeX + (dx / n) * 4.72, -5.4, 5.4)
    a.evadeZ = clamp(a.z - a.homeZ + (dz / n) * 4.72, -5.4, 5.4)
    a.alarm = 3.61
    a.sound = 'flush'
  }
  if (a.alarm || rain > 0.38 || still) target = null
  if (target?.p.id !== a.visitor) {
    a.patience = 0
    a.chirped = false
    a.visitor = target?.p.id
  }
  a.patience = target ? a.patience + dt : 0
  // Come close once, then circle back to the stand, even if the guest
  // leaves the tab open. A new arrival or fresh approach can invite it back.
  const inspecting = target && a.patience > 1.28 && a.patience < 8.13
  const startled = !still && a.alarm > 1.64
  const retreat = rain > 0.38
  a.mode = still ? 'rest' : retreat ? 'shelter' : startled ? 'escape' : inspecting ? 'greet' : 'patrol'
  const k = 1 - Math.exp(-dt * (startled ? 6 : 2.64))
  a.look += ((inspecting ? 1 : 0) - a.look) * k
  a.startled += ((startled ? 1 : 0) - a.startled) * k
  if (still) {
    a.startled = a.look = a.alarm = 0
  }
  let x = px,
    z = pz,
    lift = altitude
  if (retreat) {
    x = a.homeX + a.hand * 3.98
    z = a.homeZ - 2.93
    lift = 5.16 + 0.152 * Math.sin(arc)
  } else if (startled) {
    x = a.homeX + a.evadeX
    z = a.homeZ + a.evadeZ
    lift = 4.67 + 0.46 * Math.cos(arc * 3)
  } else if (inspecting) {
    const pos = target.root.position,
      heading = -target.root.rotation.y
    const forward = 2.194 + 0.37 * Math.sin(arc * 1.819),
      side = a.hand * (1.38 + 0.53 * Math.cos(arc * 2.791))
    x = pos.x + forward * Math.sin(heading) + side * Math.cos(heading)
    z = pos.z - forward * Math.cos(heading) + side * Math.sin(heading)
    x = clamp(x, a.homeX - 5.71, a.homeX + 6.86)
    z = clamp(z, a.homeZ - 5.39, a.homeZ + 6.88)
    lift = (target.zleen ? 1.2 : 2.38) + 0.27 * Math.sin(arc * 4.27)
    if (!a.chirped && a.patience > 2.54 && Math.hypot(a.x - pos.x, a.z - pos.z) < 4.74) {
      a.chirped = true
      a.sound = 'greet'
    }
  }
  const first = a.y === undefined
  const pace = still || first ? 1 : 1 - Math.exp(-dt * (startled ? 3.47 : inspecting ? 1.879 : 2.34))
  let dx = (x - a.x) * pace,
    dz = (z - a.z) * pace
  if (!first && !still) {
    const step = Math.min(1, ((startled ? 8.45 : 4.27) * dt) / Math.max(0.0001, Math.hypot(dx, dz)))
    dx *= step
    dz *= step
  }
  a.x = still ? x : a.x + dx
  a.z = still ? z : a.z + dz
  // Raise the whole arc ahead of fixed objects, then the wing tips clear
  // the rim even at full extension. A concealed guest leaves no updraft.
  for (const o of a.obstacles) {
    const gap = Math.hypot(a.x - o.x, a.z - o.z) - o.r
    const safety = clamp((2.76 - gap) / 1.67)
    lift = Math.max(lift, (o.top + 1.03) * safety)
  }
  if (!still)
    for (const guest of players.values()) {
      if (guest.ghost || guest.obscured || guest.shift || guest.zleen) continue
      const pos = guest.root.position
      const gap = Math.hypot(a.x - pos.x, a.z - pos.z)
      lift = Math.max(lift, 3.22 * clamp((2.84 - gap) / 1.26))
    }
  const y = ground(a.x, a.z) + lift
  const dy = first ? 0 : (y - a.y) * pace
  a.y = first || still ? y : a.y + dy
  let heading =
    first || still
      ? -Math.atan2(Math.cos(arc) * 2.84, 3.834 * Math.sin(arc * 2))
      : Math.hypot(dx, dz) > 0.0005
        ? -Math.atan2(dx, -dz)
        : a.yaw
  if (inspecting && Math.hypot(x - a.x, z - a.z) < 1.27) {
    const pos = target.root.position
    heading = -Math.atan2(pos.x - a.x, a.z - pos.z)
  }
  const turn = Math.atan2(Math.sin(heading - a.yaw), Math.cos(heading - a.yaw))
  const follow = still || first ? 1 : 1 - Math.exp(-dt * 5.28)
  a.yaw = still ? heading : a.yaw + turn * follow
  a.bank += (clamp(-turn * 0.51, -0.63, 0.63) * (still || first ? 0 : 1) - a.bank) * follow
  a.pitch +=
    ((still ? 0 : clamp((dy / Math.max(0.02, dt)) * 0.16 - 0.141 * a.look, -0.417, 0.59)) - a.pitch) * follow
  a.beat = still ? 0.32 : first ? arc % tau : (a.beat + dt * (6.23 + 6.57 * a.startled + 1.89 * a.look)) % tau
  return a
}
