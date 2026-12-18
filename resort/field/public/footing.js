import { receiveSun } from './shadows.js'
import * as T from './three.js'
import { island } from './island.js'
import { minX, minZ, pitch, ramp, regionAt, sea } from './terrain.js'
import { seeded } from './forms.js'
import { pace, speed as topSpeed } from './layout.js'

// Use the rendered stride for local and remote suits. A delivery correction,
// spawn or vehicle journey must never draw a line between unrelated places.
export function stride(a, dx, dz, dt, live) {
  a.contact = null
  a.rustle = null
  const length = Math.hypot(dx, dz)
  const moving = live && length <= 3.2 && dt > 0
  a.dx = moving ? dx : 0
  a.dz = moving ? dz : 0
  const speed = moving ? Math.min(1, length / (dt * 4.9)) : 0
  a.run = moving ? a.run + (speed - a.run) * Math.min(1, dt * 14) : 0
  const prior = a.phase
  // Distance, not the time since this browser joined, determines which
  // boot lands where. A smoothed remote stride crosses the same marks.
  a.phase = moving ? prior + (length * Math.PI) / 2.04 : 0
  // The descending boot passes under its hip at each multiple of pi.
  const beat = Math.floor(a.phase / Math.PI)
  if (beat === Math.floor(prior / Math.PI) || speed < 0.08 || a.ghost) return
  const lag = (a.phase - beat * Math.PI) / (a.phase - prior)
  const foot = 1 - (beat % 2),
    side = foot ? 0.169 : -0.169
  const heading = -a.root.rotation.y,
    s = Math.sin(heading),
    c = Math.cos(heading)
  const p = a.root.position
  a.contact = {
    foot,
    sprint: ramp(pace, topSpeed, length / dt),
    heading,
    x: p.x - dx * lag + side * c + 0.045 * s,
    z: p.z - dz * lag + side * s - 0.045 * c,
  }
}

function moisture(room, x, z) {
  if (!room || (room.zone !== 'storm' && room.zone !== 'jungle') || island.ground(x, z) <= sea + 0.06)
    return 0
  const lane = island.sample(island.civic, x, z)
  if (lane < 7.9 || (lane < 13 && island.sample(island.nodes, x, z) < 11.5)) return 0
  if (room.zone === 'storm' || room.id === 251 || regionAt(x, z) === 'glass') return 1
  return ramp(0.4, 0.71, island.sample(island.verdure, x, z))
}

// A scalloped heel and split tread. The pale lip is the mud pushed up
// along one edge, with a few broken crumbs outside the main impression.
function sole() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  const b = canvas.getContext('2d'),
    rng = seeded(75311)
  function stamp(x, y, color) {
    b.save()
    b.translate(x, y)
    b.fillStyle = color
    b.beginPath()
    b.moveTo(34, 43)
    b.bezierCurveTo(33, 7, 96, 7, 94, 43)
    b.lineTo(91, 66)
    b.lineTo(78, 78)
    b.lineTo(48, 75)
    b.lineTo(37, 68)
    b.closePath()
    b.moveTo(40, 83)
    b.lineTo(87, 84)
    b.lineTo(87, 101)
    b.bezierCurveTo(86, 115, 44, 115, 42, 102)
    b.closePath()
    b.fill()
    b.restore()
  }
  stamp(1, 4, 'rgba(237,209,149,.8)')
  stamp(-1, -2, '#221c1a')
  stamp(0, 0, '#533929')
  for (const y of [31, 46, 61, 89]) {
    b.beginPath()
    b.moveTo(36, y)
    b.lineTo(63, y + 8)
    b.lineTo(92, y)
    b.lineWidth = 6
    b.strokeStyle = '#1b1714'
    b.stroke()
    b.translate(0, 3)
    b.lineWidth = 2
    b.strokeStyle = '#a3875b'
    b.stroke()
    b.translate(0, -3)
  }
  for (let i = 0; i < 200; i++) {
    b.fillStyle = i % 4 ? 'rgba(32,24,21,.59)' : 'rgba(224,197,138,.67)'
    const rad = Math.sqrt(rng()),
      a = rng() * Math.PI * 2
    b.fillRect(64 + rad * 39 * Math.sin(a), 63 + rad * 55 * Math.cos(a), 1 + rng() * 3, 1 + rng() * 2)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

// Project onto the actual triangles under the sole. The nearest grid
// vertex and its eight neighbours cover the tread at every orientation.
// All walkers share a single bounded mesh, including on mobile.
export function footprints(world) {
  const capacity = 36,
    marks = []
  const geometry = new T.BufferGeometry()
  const attribute = (name, n) => {
    const a = new T.BufferAttribute(new Float32Array(capacity * 9 * n), n).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name, a)
    return a
  }
  const points = attribute('position', 3),
    uv = attribute('uv', 2),
    ink = attribute('color', 4)
  const faces = []
  for (let i = 0; i < capacity * 9; i += 9)
    for (const k of [i, i + 1, i + 3, i + 4]) faces.push(k, k + 3, k + 1, k + 1, k + 3, k + 4)
  geometry.setIndex(faces)
  const material = new T.MeshLambertMaterial({
    map: sole(),
    transparent: true,
    vertexColors: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -2,
  })
  const mesh = new T.Mesh(geometry, material)
  mesh.frustumCulled = false
  mesh.visible = false
  receiveSun(mesh)
  world.add(mesh)
  function press(m, index, path) {
    const { x, z, heading, foot } = m
    const span = path ? 1 : pitch
    const cx = path ? Math.round(x) : minX + pitch * Math.round((x - minX) / pitch),
      cz = path ? Math.round(z) : minZ + pitch * Math.round((z - minZ) / pitch)
    const s = Math.sin(heading),
      c = Math.cos(heading)
    let i = index * 9
    for (let v = -1; v <= 1; v++)
      for (let u = -1; u <= 1; u++) {
        const X = cx + u * span,
          Z = cz + v * span
        points.setXYZ(i, X, path ? path.height(X * path.c.x + Z * path.c.z) : island.ground(X, Z), Z)
        uv.setXY(
          i,
          0.5 + ((c * (X - x) + s * (Z - z)) * (foot ? 1 : -1)) / 0.665,
          0.5 + (s * (X - x) - c * (Z - z)) / 0.575,
        )
        i++
      }
    points.needsUpdate = uv.needsUpdate = true
  }
  let previous
  return (t, room, players, blocks, listener, active, path) => {
    // Keep the impressions in the same moving frame as the straight
    // forest floor. Rebase once when it joins either clearing.
    const ox = path?.ox ?? 0,
      oz = path?.oz ?? 0
    if (previous !== path?.road.arc)
      for (const m of marks) {
        m.x += mesh.position.x - ox
        m.z += mesh.position.z - oz
        m.slot = -1
      }
    previous = path?.road.arc
    mesh.position.set(ox, 0, oz)
    if (!active || room.center.level !== 'surface') marks.length = 0
    else
      for (const [id, a] of players) {
        const hit = a.contact
        if (!hit || a.zleen || a.obscured || Math.hypot(hit.x - listener.x, hit.z - listener.z) > 16) continue
        const ground = path ? path.at(hit.x, hit.z) : hit
        const wet = moisture(a.p.afar ? blocks.get(a.p.room)?.room : room, ground.x, ground.z)
        if (wet < 0.13) continue
        hit.wet = true
        if (marks.length === capacity) marks.shift()
        marks.push({ ...hit, x: hit.x - ox, z: hit.z - oz, id, wet, start: t, life: 2.1 + wet * 2.14 })
      }
    let count = 0
    for (const m of marks) {
      const age = (t - m.start) / m.life
      if (
        age >= 1 ||
        players.get(m.id)?.ghost ||
        Math.hypot(m.x + ox - listener.x, m.z + oz - listener.z) > 23
      )
        continue
      marks[count] = m
      if (m.slot !== count) press(m, (m.slot = count), path)
      const alpha = (0.34 + 0.57 * m.wet) * (1 - ramp(0.16, 1, age))
      for (let i = count * 9; i < count * 9 + 9; i++) ink.setXYZW(i, 1, 1, 1, alpha)
      count++
    }
    marks.length = count
    mesh.visible = count > 0
    geometry.setDrawRange(0, count * 24)
    if (count) ink.needsUpdate = true
  }
}
