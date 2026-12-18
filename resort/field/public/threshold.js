import { group, ring, cyl, box, orb, brass, ivory, ink, steel, tau, batch, makeGuest, pose } from './forms.js'
import { glass, halo, pool } from './atelier.js'
import { ease, envelope } from './acting.js'
import { landingArt } from './elevator.js'
import { floors } from './lift.js'
import { cardinal, dockWalls, portalPlane } from './layout.js'
const azure = '#83fff2',
  purple = '#fc9eff',
  gold = '#ffd587'

// These run on the landing itself. A person waiting outside can see and
// hear the white hull settle into the cradle, even if they didn't call it.
export function threshold(parent, r, reduced) {
  if (floors.includes(r.id)) return landingArt(parent, r, reduced)
  const exit = dockWalls[r.id] ?? (r.id === 351 ? Object.keys(r.exits)[0] : null)
  if (!exit) return
  const inside = r.id === 351
  const mount = group(parent)
  mount.rotation.y = -cardinal[exit].angle
  const pod = group(mount, 0, 2.16, -portalPlane(r.id))
  const rim = group(pod),
    drum = group(pod)
  // A recessed iris and footlights lead to the real walkable threshold.
  orb(rim, 0x241433, 0, 0, 0, 1.934, 2.492, 0.163)
  for (const [i, c] of [purple, 0x6e5080, inside ? 0xa260af : ivory, brass, azure].entries()) {
    const q = ring(rim, c, 0, 0, 0.24 - i * 0.039, 1.51 + i * 0.11, i === 2 ? 0.133 : i % 2 ? 0.072 : 0.03)
    q.scale.y *= 1.33
  }
  for (let i = 0; i < 38; i++) {
    const a = (i * tau) / 38
    box(
      rim,
      i % 2 === 0 ? ink : brass,
      Math.sin(a) * 1.76,
      Math.cos(a) * 2.322,
      0.316,
      0.05,
      0.11,
      0.061,
    ).rotation.z = -a
    box(
      drum,
      i % 5 ? purple : azure,
      Math.sin(a) * 1.34,
      Math.cos(a) * 1.34,
      0.256,
      i % 5 ? 0.021 : 0.082,
      0.092,
      0.038,
    ).rotation.z = -a
  }
  const outer = group(pod)
  outer.scale.y = 1.34
  outer.add(drum)
  for (let j = 0; j < 4; j++) {
    const a = ring(rim, glass(purple, 0.26, true), 0, 0, 0.182 + j * 0.007, 0.34 + j * 0.234, 0.019)
    a.scale.y *= 1.31
  }
  halo(pod, 0, 0, 0.45, '#cc78fc', 5.2, 6.1, 0.45)
  const tracks = group(mount, 0, 0, -8.62)
  pool(tracks, 0, 0.038, 0.528, purple, 5.7, 4.42, 0.61)
  const chevrons = []
  for (let j = 0; j < 5; j++) {
    const g = group(tracks, 0, 0.065, j * 0.56)
    for (const s of [-1, 1]) box(g, azure, s * 0.263, 0, 0, 0.601, 0.026, 0.068).rotation.y = -s * 0.491
    chevrons.push(g)
  }
  batch(rim, false)
  batch(drum, false)
  let here = inside || !!r.device.stage
  let since = -10
  return (t, room) => {
    const enabled = inside || !!room.device.stage
    if (enabled !== here) {
      here = enabled
      since = t
    }
    const u = reduced.matches ? 1 : ease(0.02, 1.03, t - since)
    const f = here ? u : 1 - u
    pod.visible = f > 0.003
    tracks.visible = here
    if (!pod.visible) return
    pod.position.y = 2.16 + (1 - f) * 4.78
    pod.scale.setScalar(0.48 + 0.52 * f)
    drum.rotation.z = reduced.matches ? 0 : t * 0.39
    for (let i = 0; i < chevrons.length; i++)
      chevrons[i].visible = reduced.matches || (i + Math.floor(t * 4)) % 5 < 3
  }
}

export function passageMark(root, m, quiet) {
  const lift = m.trip === 'shaft' || m.trip === 'lift',
    out = m.what === 'depart'
  const hue = lift ? azure : ['board', 'exit'].includes(m.trip) ? purple : gold
  const field = group(root),
    rays = group(field)
  const hoops = []
  for (let i = 0; i < 4; i++) hoops.push(ring(field, i % 2 ? hue : gold, 0, 0, 0, 1, 0.023, true))
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    box(
      rays,
      i % 2 ? hue : gold,
      Math.sin(a) * 0.92,
      0,
      Math.cos(a) * 0.92,
      0.016,
      i % 2 ? 2.57 : 1.78,
      0.016,
    )
  }
  batch(rays, false)
  const foot = pool(field, 0, -1.164, 0, hue, 3.91, 3.91, 0.89)
  const shade = m.departing && !quiet ? makeGuest(root, m.departing.color, m.departing.zleen) : null
  return (origin, u, t) => {
    const energy = envelope(u, 0.21, 0.677)
    field.position.copy(origin)
    field.visible = energy > 0.03
    rays.scale.set(1, quiet ? 0.24 : energy, 1)
    rays.rotation.y = quiet ? 0 : u * 4.62
    rays.visible = !quiet && energy > 0.19
    foot.scale.setScalar(energy * 3.56)
    for (const [i, q] of hoops.entries()) {
      const f = quiet ? i / 4 : (u * 1.21 + i * 0.25) % 1
      q.position.y = (f - 0.5) * (quiet ? 0.36 : 2.96) * (m.up === false ? -1 : 1)
      q.scale.setScalar((quiet ? 0.83 : 1.11) * Math.sin(f * Math.PI) ** 0.56 * energy)
    }
    if (shade) {
      const v = ease(0.045, 0.74, u)
      pose(shade, t)
      shade.root.rotation.y = m.departing.angle
      shade.root.position.copy(origin)
      shade.root.position.y += -1.22 + (m.up === false ? -1 : 1) * v * (lift ? 2.13 : 0.96)
      shade.root.scale.set(1 - v, 1 - v * v, 1 - v)
      shade.root.visible = out && v < 0.99
    }
  }
}
