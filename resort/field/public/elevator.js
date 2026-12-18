import { group, box, cyl, ring, brass, ink, steel, batch, PI, makeGuest, pose, destroy } from './forms.js'
import { glass, pool, halo, frame, painting } from './atelier.js'
import { ease } from './acting.js'
import {
  approach,
  opened,
  transit,
  closing,
  landing,
  floorName,
  sill,
  local,
  inside,
  lookIn,
} from './lift.js'

const aqua = '#87fff2',
  amber = '#ffc779',
  night = 0x102734
function indicator(root) {
  const face = painting(root, 0, 3.54, sill + 0.205, 3.27, 0.54, 600, 96, () => {})
  const texture = face.material.map
  const ctx = texture.image.getContext('2d')
  let last
  return (label, color) => {
    if (last === label + color) return
    last = label + color
    ctx.fillStyle = '#092030'
    ctx.fillRect(0, 0, 600, 96)
    ctx.font = 'bold 70px monospace'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(label, 300, 51, 558)
    texture.needsUpdate = true
  }
}

// Cut away just the part of the shaft between the traveler and the lens.
// This still applies when the car has gone and only the closed gate remains.
function blocksView(camera, guest) {
  for (let step = 0; step <= 20; step++) {
    const f = step / 20
    const x = camera.x + (guest.x - camera.x) * f
    const z = camera.z + (guest.z - camera.z) * f
    if (Math.abs(x) < 2.36 && z > -1.82 && z < sill + 0.29) return true
  }
  return false
}

// Two telescoping glass leaves fit inside each jamb. A view straight through
// the doorway shows the independent motion of the counterweight and car.
function leaf(root, side) {
  const panes = []
  for (let j = 0; j < 2; j++) {
    const q = group(root, 0, 0, sill + j * 0.075)
    box(q, glass('#70dae8', 0.22), 0, 1.55, 0, 0.938, 3.03, 0.03)
    for (const y of [0.18, 0.42, 2.91])
      box(q, j === 0 ? steel : ink, 0, y, 0, 0.94, y === 0.18 ? 0.29 : 0.11, 0.081)
    box(q, brass, side * -0.44, 1.54, 0, 0.069, 3.01, 0.07)
    box(q, amber, side * -0.421, 1.57, 0.061, 0.019, 2.65, 0.03)
    for (let k = 0; k < 3; k++) box(q, brass, 0, 0.88 + k * 0.11, 0.04, 0.931, 0.026, 0.029)
    batch(q, false)
    panes.push(q)
  }
  return (u) => {
    panes[0].position.x = side * (0.47 + u * 1.7)
    panes[1].position.x = side * (1.405 + u * 0.76)
  }
}
export function landingArt(parent, room, reduced) {
  const id = room.id
  const mount = frame(parent, room),
    fixed = group(mount),
    wall = group(mount)
  const rack = group(fixed),
    cage = group(mount),
    shell = group(cage),
    back = group(cage)
  const counter = group(mount),
    screen = indicator(mount)
  const panes = [],
    lights = [],
    pads = [],
    rails = []
  // The sill and tracks stay fixed to the wall, including when the car is away.
  box(rack, night, 0, 0.041, -0.15, 4.22, 0.089, 3.37)
  box(rack, brass, 0, 0.089, sill + 0.11, 4.46, 0.081, 0.31)
  for (const i of [-1, 1]) {
    box(wall, night, i * 1.04, 2.18, -1.63, 2.09, 4.39, 0.18)
    for (const x of [0.38, 1.75]) {
      cyl(wall, steel, i * x, 3.44, -1.385, 0.068, 7.08)
      box(wall, amber, i * x, 2, -1.321, 0.032, 3.63, 0.026)
    }
    const side = group(rack, i * 2.085, 0, 0)
    box(side, ink, 0, 1.996, -0.11, 0.179, 3.99, 3.07)
    for (let j = -2; j <= 2; j++) {
      box(side, steel, i * 0.103, 2.06, j * 0.452, 0.069, 3.37, 0.386)
      box(side, j === 0 ? aqua : brass, i * 0.148, 2.06, j * 0.452, 0.027, 3.17, 0.039)
    }
    for (const y of [0.31, 1.12, 3.78]) box(side, brass, i * 0.181, y, -0.1, 0.054, 0.076, 2.62)
    for (const z of [-1.51, 1.32]) {
      cyl(side, brass, 0, 2, z, 0.193, 4, undefined, 16)
      cyl(side, ink, 0, 1.856, z, 0.211, 2.97, undefined, 16)
      for (const y of [0.25, 0.52, 2.94, 3.13, 3.47, 3.84])
        cyl(side, y === 3.13 ? amber : brass, 0, y, z, 0.236, 0.072)
    }
    // Grated drum and moving balance behind the glass.
    box(counter, steel, i * 1.19, 0, -1.29, 0.92, 1.09, 0.211)
    for (let j = -2; j <= 2; j++)
      box(counter, j === 2 ? amber : brass, i * 1.19, 0.2 * j, -1.166, 0.816, 0.073, 0.042)
    const axle = group(mount, i * 1.957, 3.66, sill + 0.285)
    for (let k = 0; k < 6; k++) box(axle, brass, 0, 0, 0.015, 0.37, 0.041, 0.054).rotation.z = (k * PI) / 6
    ring(axle, amber, 0, 0, 0, 0.196, 0.018)
    cyl(axle, steel, 0, 0, 0.042, 0.111, 0.082).rotation.x = PI / 2
    rails.push(axle)
    panes.push(leaf(mount, i))
    // The curved corners, grab rails and lit footwell return in the ride.
    box(back, glass('#77f8ff', 0.12), i * 1.79, 1.59, -0.19, 0.033, 2.97, 2.54)
    for (const z of [-1.05, 1.074]) {
      cyl(back, brass, i * 1.813, 1.59, z, 0.069, 3.04)
      box(back, aqua, i * 1.74, 1.57, z + 0.046, 0.036, 2.79, 0.059)
    }
    for (const y of [0.31, 1.12, 2.92]) box(back, brass, i * 1.76, y, 0, 0.076, 0.082, 2.29)
    box(shell, aqua, i * 1.68, 2.989, 0, 0.047, 0.044, 2.12)
  }
  for (let k = 0; k < 3; k++) {
    box(rack, k === 1 ? brass : ink, 0, 3.17 + k * 0.35, sill, 4.42, 0.352, 0.349)
    if (k !== 1) box(rack, brass, 0, 3.014 + k * 0.454, sill + 0.211, 4.09, 0.048, 0.047)
  }
  for (let k = 0; k < 15; k++) {
    box(rack, night, (k - 7) * 0.217, 3.891, sill + 0.223, 0.166, 0.062, 0.052)
    lights.push(box(mount, aqua, (k - 7) * 0.217, 3.891, sill + 0.258, 0.144, 0.047, 0.029))
  }
  // A floating glass cage with a luminous skirt, visible while the doors
  // are still locked. The outer footprint never moves with the car.
  box(shell, steel, 0, 0.04, 0, 3.66, 0.14, 2.53)
  box(shell, ink, 0, 3.107, 0, 3.72, 0.226, 2.51)
  for (const y of [0.082, 3, 3.23]) box(shell, aqua, 0, y, 1.18, 3.74, 0.061, 0.192)
  box(back, 0x194757, 0, 1.57, -1.17, 3.59, 3, 0.105)
  for (let j = -5; j <= 5; j++) {
    box(back, steel, j * 0.316, 1.57, -1.092, 0.247, 2.78, 0.053)
    box(back, j % 3 === 0 ? aqua : brass, j * 0.316, 1.57, -1.058, 0.036, 2.73, 0.033)
  }
  box(back, brass, 0, 1.119, -1.014, 3.56, 0.086, 0.101)
  for (const y of [0.128, 2.934]) {
    const circle = ring(shell, aqua, 0, y, 0, 1.41, 0.026, true)
    circle.scale.y *= 0.71
  }
  halo(back, 0, 2.49, -0.91, aqua, 4.91, 3.2, 0.23)
  pool(cage, 0, 0.131, 0, aqua, 4.45, 3.37, 0.47)
  pool(fixed, 0, 0.089, 2.96, amber, 5.43, 4.51, 0.22)
  for (let j = 0; j < 4; j++) {
    const q = group(mount, 0, 0.113, 1.825 + j * 0.463)
    for (const i of [-1, 1]) {
      box(fixed, steel, i * 1.626, 0.081, q.position.z, 0.124, 0.04, 0.351)
      box(q, aqua, i * 0.259, 0, 0, 0.602, 0.037, 0.087).rotation.y = -i * 0.44
    }
    pads.push(q)
  }
  for (const q of [wall, fixed, shell, back, counter]) batch(q, false)
  let last, stamp
  const leaving = []
  function update(t, r, eye, listener) {
    const c = r.device.cab,
      here = c?.at === id,
      to = c?.to === id
    if (c !== last) {
      last = c
      stamp = t
    }
    const moving = c && ['moving', 'landed'].includes(c.phase)
    const motion = !reduced.matches
    const age = c ? c.elapsed + Math.max(0, t - stamp) * 1000 : 0
    const remaining = c ? c.left + c.elapsed - age : 0
    const approaching = here && !moving
    const docked = to && moving
    let amount = 0,
      slide = 0
    if (approaching) {
      amount = ease(200, approach, age)
      slide = ease(approach, opened, age) * ease(190, closing, remaining)
    }
    if (moving && here) amount = 1 - ease(0, transit * 0.75, age)
    const aboard = inside(id, listener)
    if (docked) {
      amount = aboard ? 1 : ease(360, transit, age)
      slide = ease(transit, transit + 550, age) * ease(0, 410, landing - age)
    }
    if (!motion) {
      amount = amount > 0.5 ? 1 : 0
      slide = slide > 0.5 ? 1 : 0
    }
    const look = local(id, eye),
      walker = local(id, listener)
    const close = walker.z < sill + 0.49 && walker.z > -1.14 && Math.abs(walker.x) < 1.65
    const cut = close && look.z < sill && Math.hypot(look.x - walker.x, look.z - walker.z) > 0.16
    mount.visible = close ? !cut || Math.abs(look.x) < 1.78 : !blocksView(look, walker)
    wall.visible = back.visible = counter.visible = !cut
    shell.visible = !cut || look.z > -0.98
    cage.visible = amount > 0.001
    const up = c?.to < c?.at
    const direction = approaching ? (id === 293 ? -1 : 1) : (up ? -1 : 1) * (here ? -1 : 1)
    cage.position.y = direction * (1 - amount) * 4.31
    counter.position.y = 1.71 - direction * amount * 3.05
    for (const leaf of panes) leaf(slide)
    for (const axle of rails) axle.rotation.z = direction * amount * 12 + slide * 1.76
    for (const [i, q] of pads.entries()) {
      q.rotation.y = docked ? PI : 0
      q.visible = slide > 0.82 && (!motion || (Math.floor(t * 5) + (docked ? 4 - i : i)) % 4 !== 0)
    }
    const warm = here && (c.phase === 'calling' || c.phase === 'closing')
    let label = floorName[id] + ' deck'
    if (approaching)
      label =
        c.phase === 'calling'
          ? 'DUE  ' + c.next + 's'
          : c.phase === 'opening'
            ? 'OPENING'
            : c.phase === 'closing'
              ? 'CLOSING'
              : (up ? '▲ ' : '▼ ') + floorName[c.to] + '   ' + c.next + 's'
    else if (docked) label = c.phase === 'landed' ? 'ARRIVED' : (up ? '▲ ' : '▼ ') + 'ARRIVING'
    else if (c) label = 'TO ' + floorName[c.to]
    screen(label.toUpperCase(), warm ? amber : aqua)
    const level = here && c.phase === 'boarding' ? c.next : Math.round(15 * amount)
    for (const [i, l] of lights.entries()) l.visible = i < level
    if (!moving || !here || amount <= 0.01) {
      for (const guest of leaving) destroy(guest.root)
      leaving.length = 0
    }
    for (const guest of leaving) pose(guest, t)
    return docked ? cage.position.y : 0
  }
  // From the platform, keep the departing bodies attached to the actual
  // cage for its last visible meters after the network room has changed.
  update.depart = (a) => {
    if (!a || a.p.afar) return
    const guest = makeGuest(cage, a.color, a.zleen)
    const q = local(id, { x: a.p.x - room.center.x, z: a.p.z - room.center.z })
    guest.root.position.set(q.x, 0.11, q.z)
    guest.root.rotation.y = a.root.rotation.y + lookIn(id)
    leaving.push(guest)
  }
  return update
}
