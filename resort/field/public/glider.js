import * as T from './three.js'
import { group, add } from './forms.js'
import { cardinal, offset } from './layout.js'
import { stationFor } from './fixtures.js'

// Two creased wings, a folded keel and the orange tear strip. Each
// paper half pivots on the long centre fold. No textures or extra lights.
function wing(parent, s) {
  const xyz = [],
    tint = []
  function triangle(a, b, c, ink) {
    const color = new T.Color(ink)
    for (const [x, y, z] of [a, b, c]) {
      xyz.push(s * x, y, z)
      tint.push(color.r, color.g, color.b)
    }
  }
  const nose = [0, 0, -0.77],
    edge = [0.72, 0.125, 0.605],
    root = [0.067, 0.009, 0.244]
  const segment = (v, f) => v.map((a, i) => nose[i] + f * (a - nose[i]))
  const paper = s > 0 ? 0xfff5cb : 0xffe5a2,
    gold = 0xffb64a,
    orange = 0xff642c,
    ink = 0x145662
  triangle(nose, root, [0, -0.216, 0.53], s > 0 ? gold : 0xd47928)
  triangle(nose, [0, -0.216, 0.53], [0, -0.085, 0.67], ink)
  let a = nose,
    b = nose
  for (const [to, c] of [
    [0.52, paper],
    [0.615, ink],
    [0.653, 0x7dddc9],
    [0.838, paper],
    [0.95, orange],
    [0.98, gold],
    [1, ink],
  ]) {
    const u = segment(root, to),
      v = segment(edge, to)
    if (a !== nose) triangle(a, b, u, c)
    triangle(u, b, v, c)
    a = u
    b = v
  }
  triangle(segment(edge, 0.65), edge, [0.715, 0.27, 0.68], 0xff973f)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  return add(parent, new T.Mesh(geo, new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })))
}

export function glider(landscape) {
  const plane = group(landscape),
    left = wing(plane, -1),
    right = wing(plane, 1)
  plane.name = 'Standby'
  plane.visible = false
  const aim = new T.Vector3()
  let appeared,
    heading = 0,
    lit
  const shadow = add(
    landscape,
    new T.Mesh(
      new T.CircleGeometry(1, 22),
      new T.MeshBasicMaterial({ color: 0x163338, transparent: true, opacity: 0.21, depthWrite: false }),
    ),
  )
  shadow.rotation.x = -Math.PI * 0.5
  shadow.visible = false
  return function fly(t, dt, state, room, art, surface, still, eye, opening) {
    const folding = opening && state.welcome.stage === 'fold'
    const next = folding ? { dir: 'W' } : state.flight
    left.scale.y = right.scale.y = 1
    const part = next?.goal === 'take' && art.parts.floats.find((o) => o.k === next.k && o.q.visible)
    const site = next && !next.dir && (next.goal === 'chart' || next.goal === 'voices')
    const tag = part?.el || (site && art.el)
    if (lit !== tag) {
      if (lit) lit.classList.remove('paperway')
      if (tag) tag.classList.add('paperway')
      lit = tag
    }
    if (!next?.dir && !part && !site) {
      plane.visible = shadow.visible = false
      return
    }
    const { x, z } = state.pos
    const swish = still ? 0 : Math.sin(t * 1.64)
    let yaw, height, pitch
    if (next.dir) {
      const d = cardinal[next.dir]
      // Aim down the incoming corridor before turning across the square.
      // The model flies in island coordinates all the way over the seam.
      const along = x * d.x + z * d.z,
        across = z * d.x - x * d.z
      const inset = state.first ? 0.8 : 1.14
      const right = offset(room.roads[next.dir], along + 4) + inset + swish * 0.15
      const u = Math.max(-5, Math.min(5, across - right))
      const fwd = along + Math.max(2.42, 4.1 - Math.abs(u) * 0.25)
      aim.set(d.x * fwd - d.z * (across - u), 0, d.z * fwd + d.x * (across - u))
      yaw = -d.angle + Math.atan2(u, Math.max(1, fwd - along)) * 0.92
      height = state.first ? 1.47 : 2.4
      pitch = state.first ? 0.42 : 0.35
    } else {
      const q = part ? part.q.position : stationFor(room)
      const a = Math.atan2(q.x - x, q.z - z)
      const turn = part ? 0.39 : 1.9
      aim.set(q.x - Math.sin(a) * turn, 0, q.z - Math.cos(a) * turn)
      yaw = a + Math.PI
      height = part ? 2.86 : 2.65
      pitch = -0.87
    }
    aim.x += room.center.x
    aim.z += room.center.z
    aim.y = surface(aim.x, aim.z) + height + (still ? 0 : Math.sin(t * 2.58) * 0.12)
    if (folding || !plane.visible || plane.position.distanceToSquared(aim) > 24 * 24) {
      appeared = folding ? t - 1 : t
      plane.position.copy(aim)
      heading = yaw
    }
    const age = t - appeared
    const rise = still ? 1 : Math.min(1, age * 2.4)
    const turn = Math.atan2(Math.sin(yaw - heading), Math.cos(yaw - heading))
    const smooth = still ? 1 : 1 - Math.exp(-dt * 7)
    plane.position.lerp(aim, smooth)
    heading += turn * smooth
    plane.rotation.set(
      pitch + swish * 0.06,
      heading,
      Math.min(0.48, Math.max(-0.48, turn * 0.35)) + 0.17 * swish,
      'YXZ',
    )
    left.rotation.z = -(right.rotation.z = 1.42 * (1 - rise) ** 2 + swish * 0.036)
    const size =
      (state.first ? 0.47 : next.dir ? 0.91 : 0.69) *
      rise *
      Math.min(1, Math.max(0, (eye.position.distanceTo(plane.position) - 0.7) * 0.57))
    plane.scale.setScalar(size)
    shadow.position.set(
      plane.position.x,
      surface(plane.position.x, plane.position.z) + 0.033,
      plane.position.z,
    )
    shadow.scale.set(size * 0.44, size * 0.235, 1)
    shadow.rotation.z = heading
    plane.visible = shadow.visible = true
    if (folding) opening.launch(state.welcome, plane, shadow)
  }
}
