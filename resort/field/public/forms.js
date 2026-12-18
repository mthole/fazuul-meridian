import { receiveSun } from './shadows.js'
import * as T from './three.js'
import { colors } from './layout.js'
export const PI = Math.PI,
  tau = PI * 2
export const ink = 0x172f38,
  steel = 0x42606a,
  ivory = 0xffedca,
  bone = 0xd9c4a2,
  brass = 0xd99749,
  mint = 0x1ebfa4,
  flame = 0xe85f31
export const light = '#fff3bf',
  ion = '#7affef'
const shapes = new Map()
function geo(key, make) {
  if (!shapes.has(key)) shapes.set(key, make())
  return shapes.get(key)
}
const coats = new Map()
function mat(c) {
  if (c?.isMaterial) return c
  if (!coats.has(c))
    coats.set(
      c,
      typeof c === 'string'
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({ color: c, roughness: 0.72, metalness: 0.05 }),
    )
  return coats.get(c)
}
export function add(parent, o, x = 0, y = 0, z = 0) {
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
export const group = (p, ...xyz) => add(p, new T.Group(), ...xyz)
export function mesh(p, shape, c, x, y, z, w = 1, h = 1, d = 1) {
  const o = add(p, new T.Mesh(shape, mat(c)), x, y, z)
  o.scale.set(w, h, d)
  o.castShadow = !o.material.isMeshBasicMaterial
  if (o.castShadow) receiveSun(o)
  return o
}
export const box = (p, c, x, y, z, w, h, d) =>
  mesh(
    p,
    geo('box', () => new T.BoxGeometry()),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
export const orb = (p, c, x, y, z, w, h = w, d = w) =>
  mesh(
    p,
    geo('orb', () => new T.SphereGeometry(1, 20, 14)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
export const gem = (p, c, x, y, z, w, h = w, d = w) =>
  mesh(
    p,
    geo('gem', () => new T.DodecahedronGeometry(1)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
export const jewel = (p, c, x, y, z, w, h = w, d = w) =>
  mesh(
    p,
    geo('jewel', () => new T.OctahedronGeometry(1)),
    c,
    x,
    y,
    z,
    w,
    h,
    d,
  )
export function cyl(p, c, x, y, z, r, h, top = r, n = 16) {
  const k = +(top / r).toFixed(3)
  return mesh(
    p,
    geo('c' + k + '_' + n, () => new T.CylinderGeometry(k, 1, 1, n)),
    c,
    x,
    y,
    z,
    r,
    h,
    r,
  )
}
export function ring(p, c, x, y, z, r, t = 0.04, flat = false) {
  const k = +(t / r).toFixed(4)
  const o = mesh(
    p,
    geo('r' + k, () => new T.TorusGeometry(1, k, 7, 48)),
    c,
    x,
    y,
    z,
    r,
    r,
    r,
  )
  if (flat) o.rotation.x = PI / 2
  return o
}
export function rod(p, c, a, b, r, s = r, n = 8) {
  const begin = new T.Vector3(...a),
    end = new T.Vector3(...b)
  const mid = begin.clone().lerp(end, 0.5)
  const m = cyl(p, c, ...mid.toArray(), r, begin.distanceTo(end), s, n)
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), end.sub(begin).normalize())
  return m
}
export function polar(p, n, f, phase = 0) {
  for (let i = 0; i < n; i++) {
    const q = group(p)
    q.rotation.y = phase + (i * tau) / n
    f(q, i)
  }
}
export function seeded(seed) {
  let s = seed + 17
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
}
// Batch stationery architectural fragments by geometry, material class and
// lighting. Matrix transforms are relative to the room, not world space.
const diffuse = new T.MeshStandardMaterial({ roughness: 0.77, metalness: 0.035 })
const unlit = new T.MeshBasicMaterial()
export function batch(root, shadows = true) {
  root.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  const bins = new Map()
  root.traverse((m) => {
    if (
      !m.isMesh ||
      m.isInstancedMesh ||
      m.userData.solo ||
      m.userData.moving ||
      m.material.map ||
      m.material.isShaderMaterial ||
      m.material.transparent
    )
      return
    const key = m.geometry.uuid + (m.material.isMeshBasicMaterial ? 'b' : 'd')
    if (!bins.has(key)) bins.set(key, [])
    bins.get(key).push(m)
  })
  for (const bin of bins.values()) {
    const base = bin[0],
      lit = !base.material.isMeshBasicMaterial
    const inst = new T.InstancedMesh(base.geometry, lit ? diffuse : unlit, bin.length)
    inst.castShadow = shadows && lit
    if (lit) receiveSun(inst)
    const matrix = new T.Matrix4()
    bin.forEach((m, i) => {
      inst.setMatrixAt(i, matrix.multiplyMatrices(inv, m.matrixWorld))
      inst.setColorAt(i, m.material.color)
      m.removeFromParent()
    })
    root.add(inst)
  }
  return root
}
export function destroy(root) {
  root.traverse((o) => {
    o.userData.release?.()
    if (o.isInstancedMesh) o.dispose()
    if (o.userData.solo) {
      o.geometry?.dispose()
      o.material?.map?.dispose()
      o.material?.dispose()
    }
  })
  root.removeFromParent()
}
// Transform a set of colored, untextured pieces into one indexed mesh.
// Buildings use normalized bytes. Keep full precision on the curved visor.
export function coloredGeometry(pieces, precise = false) {
  const normal = new T.Matrix3(),
    v = new T.Vector3()
  let vc = 0,
    ic = 0
  for (const [, geometry] of pieces) {
    vc += geometry.attributes.position.count
    ic += geometry.index?.count || geometry.attributes.position.count
  }
  const vertices = new Float32Array(vc * 3),
    normals = new (precise ? Float32Array : Int8Array)(vc * 3),
    colors = new (precise ? Float32Array : Uint8Array)(vc * 3)
  const faces = vc > 65535 ? new Uint32Array(ic) : new Uint16Array(ic)
  let k = 0,
    l = 0
  for (const [child, g, m] of pieces) {
    const { position: p, normal: n } = g.attributes
    const offset = k / 3,
      c = child.material.color
    normal.getNormalMatrix(m)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(vertices, k)
      v.fromBufferAttribute(n, i).applyNormalMatrix(normal)
      if (precise) {
        v.toArray(normals, k)
        c.toArray(colors, k)
      } else {
        normals[k] = v.x * 127
        normals[k + 1] = v.y * 127
        normals[k + 2] = v.z * 127
        colors[k] = Math.round(c.r * 255)
        colors[k + 1] = Math.round(c.g * 255)
        colors[k + 2] = Math.round(c.b * 255)
      }
      k += 3
    }
    if (g.index) for (const j of g.index.array) faces[l++] = j + offset
    else for (let j = 0; j < p.count; j++) faces[l++] = j + offset
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(vertices, 3))
  geo.setAttribute('normal', new T.BufferAttribute(normals, 3, !precise))
  geo.setAttribute('color', new T.BufferAttribute(colors, 3, !precise))
  geo.setIndex(new T.BufferAttribute(faces, 1))
  geo.computeBoundingSphere()
  return geo
}

const fabric = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.05 })
const trim = new T.MeshBasicMaterial({ vertexColors: true })

// Each joint keeps its own space. Combining across a joint would freeze
// the walk, including the helmet's gaze and the fingers on a held prop.
function tailor(root, signal) {
  const joints = []
  root.traverse((o) => {
    if (o.isGroup) joints.push(o)
  })
  for (const joint of joints) {
    const lit = [],
      glow = []
    for (const part of joint.children) {
      if (!part.isMesh || part === signal) continue
      part.updateMatrix()
      const pieces = part.material.isMeshBasicMaterial ? glow : lit
      pieces.push([part, part.geometry, part.matrix])
    }
    for (const set of [lit, glow]) {
      if (set.length < 2) continue
      const shape = coloredGeometry(set, true)
      const piece = mesh(joint, shape, set === lit ? fabric : trim, 0, 0, 0)
      piece.userData.release = () => shape.dispose()
      for (const [part] of set) part.removeFromParent()
    }
  }
}
export function makeGuest(p, tint = 0, zleen = false) {
  const c = new T.Color(colors[tint]).getHex()
  const root = group(p),
    body = group(root, 0, 1.02),
    head = group(body, 0, 0.79)
  const legs = [],
    knees = [],
    arms = [],
    elbows = [],
    hands = []
  // Suit faces -Z. The neck and shoulder roots keep the arms clear of the pack.
  if (zleen) {
    orb(body, 0xc77d51, 0, -0.3, 0, 0.67, 0.63, 0.66)
    orb(body, 0xffd79c, 0, -0.43, -0.29, 0.5, 0.41, 0.42)
    for (const s of [-1, 1]) {
      orb(body, ink, s * 0.215, -0.24, -0.607, 0.084)
      orb(body, light, s * 0.21, -0.21, -0.678, 0.025)
      gem(body, 0x834637, s * 0.4, 0.22, 0, 0.18, 0.25, 0.18)
      for (let j = 0; j < 3; j++)
        rod(body, bone, [0.12 * s, -0.43, -0.67], [0.82 * s, -0.61 + 0.14 * j, -0.83], 0.014, 0.003)
    }
    orb(body, ink, 0, -0.4, -0.707, 0.07, 0.05, 0.05)
    ring(body, c, 0, -0.55, 0, 0.61, 0.05, true)
  } else {
    orb(body, 0xf9e5c9, 0, 0.12, 0, 0.377, 0.49, 0.28)
    cyl(body, ink, 0, -0.11, 0, 0.34, 0.13, 0.345).scale.z *= 0.8
    box(body, brass, 0, -0.1, -0.265, 0.17, 0.14, 0.045)
    cyl(body, steel, 0, 0.46, 0, 0.301, 0.16)
    // Layered hard-shell helmet, gasket and double reflections on the smoked visor.
    orb(head, ivory, 0, 0.11, 0, 0.478, 0.46, 0.456)
    // A lacquered stripe follows the crown of the helmet down the back.
    // Its offset makes small head turns visible from the chase camera.
    const crown = geo('helmet-stripe', () => new T.CylinderGeometry(1, 1, 1, 33, 1, true, -1.08, 3.37))
    for (const off of [0, -0.077, 0.077]) {
      const factor = Math.sqrt(1 - (off / 0.478) ** 2)
      mesh(
        head,
        crown,
        off ? ink : c,
        off,
        0.11,
        0,
        0.469 * factor,
        off ? 0.016 : 0.112,
        0.465 * factor,
      ).rotation.z = PI / 2
    }
    cyl(head, bone, 0, 0.103, 0.448, 0.118, 0.042, 0.118, 12).rotation.x = PI / 2
    cyl(head, ink, 0, 0.103, 0.472, 0.096, 0.021, 0.096, 12).rotation.x = PI / 2
    box(head, ion, 0, 0.105, 0.485, 0.109, 0.022, 0.013)
    orb(head, ink, 0, 0.105, -0.17, 0.46, 0.39, 0.381)
    orb(head, 0x1b4152, 0, 0.106, -0.191, 0.435, 0.358, 0.382)
    orb(head, 0x307182, 0, 0.192, -0.24, 0.409, 0.241, 0.332)
    orb(head, 0x0b2432, 0, 0.058, -0.244, 0.418, 0.301, 0.348)
    orb(head, '#cfedf1', -0.19, 0.264, -0.478, 0.106, 0.039, 0.04).rotation.z = 0.33
    orb(head, ion, -0.06, 0.289, -0.49, 0.033, 0.018, 0.03)
    for (const s of [-1, 1]) {
      for (const [off, k, r] of [
        [0.43, ink, 0.177],
        [0.466, c, 0.143],
        [0.502, bone, 0.093],
      ]) {
        cyl(head, k, s * off, 0.076, 0, r, 0.092).rotation.z = PI / 2
      }
      const a = group(body, 0.397 * s, 0.335, 0)
      arms.push(a)
      orb(a, c, 0, -0.074, 0, 0.16, 0.188, 0.177)
      cyl(a, ivory, 0, -0.225, 0, 0.126, 0.19, 0.143)
      const elbow = group(a, 0, -0.32, 0)
      elbows.push(elbow)
      orb(elbow, steel, 0, 0, 0, 0.125, 0.115, 0.126)
      cyl(elbow, ivory, 0, -0.1, 0, 0.123, 0.172, 0.129)
      cyl(elbow, ink, 0, -0.195, 0, 0.129, 0.076)
      cyl(elbow, c, 0, -0.166, 0, 0.13, 0.027)
      const hand = group(elbow, 0, -0.32, 0)
      hands.push(hand)
      orb(hand, steel, 0, 0, -0.016, 0.115, 0.142, 0.135)
      orb(hand, ink, -s * 0.087, 0.021, -0.089, 0.065, 0.099, 0.068)
      const leg = group(root, 0.169 * s, 0.92, 0)
      legs.push(leg)
      cyl(leg, 0x2c4854, 0, -0.235, 0, 0.142, 0.394, 0.16)
      orb(leg, ink, 0, -0.418, 0, 0.147, 0.135, 0.148)
      const knee = group(leg, 0, -0.418, 0)
      knees.push(knee)
      cyl(knee, ivory, 0, -0.162, 0, 0.146, 0.285, 0.145)
      cyl(knee, c, 0, -0.096, 0, 0.15, 0.06)
      orb(knee, 0x283842, 0, -0.348, -0.042, 0.156, 0.129, 0.216)
      box(knee, ink, 0, -0.446, -0.045, 0.298, 0.084, 0.395)
    }
    // Retro life support unit, vent ribs, aerial and a wrapped scarf.
    box(body, ink, 0, 0.13, 0.297, 0.584, 0.612, 0.298)
    box(body, bone, 0, 0.153, 0.361, 0.528, 0.55, 0.23)
    box(body, steel, 0, 0.157, 0.482, 0.441, 0.4, 0.046)
    ring(body, brass, 0, 0.207, 0.513, 0.12, 0.021)
    cyl(body, c, 0, 0.206, 0.515, 0.085, 0.031, 0.085, 8).rotation.x = PI / 2
    for (let i = 0; i < 3; i++)
      box(body, i === 0 ? ion : light, (i - 1) * 0.094, 0.017, 0.51, 0.071, 0.024, 0.018)
    const antenna = group(body, 0.234, 0.332, 0.416)
    cyl(antenna, ink, 0, 0.077, 0, 0.029, 0.173)
    rod(antenna, steel, [0, 0.072, 0], [0.041, 0.522, 0.02], 0.016)
    const signal = orb(antenna, light, 0.041, 0.522, 0.02, 0.038)
    const radio = group(antenna, 0.041, 0.522, 0.02)
    radio.name = 'Crew beacon'
    radio.visible = false
    orb(radio, ion, 0, 0, 0, 0.057)
    ring(radio, ion, 0, 0, 0, 0.082, 0.012, true)
    ring(radio, ion, 0, 0.047, 0, 0.093, 0.01, true)
    ring(body, c, 0, 0.464, 0, 0.317, 0.092, true)
    const scarf = group(body, -0.248, 0.449, 0.346)
    box(scarf, c, 0, -0.212, 0, 0.159, 0.431, 0.053)
    box(scarf, ivory, 0, -0.366, 0, 0.164, 0.041, 0.058)
    box(scarf, c, 0, -0.436, 0, 0.156, 0.055, 0.054).rotation.z = 0.17
    box(elbows[0], ink, -0.104, -0.119, -0.044, 0.066, 0.126, 0.134)
    box(elbows[0], ion, -0.142, -0.119, -0.044, 0.019, 0.081, 0.084)
    tailor(root, signal)
    return { root, body, head, legs, arms, knees, elbows, hands, antenna, scarf, signal, radio }
  }
  tailor(root)
  return {
    root,
    body,
    head,
    legs,
    arms,
    knees,
    elbows,
    hands,
    antenna: null,
    signal: null,
    scarf: null,
    radio: null,
  }
}
export function pose(r, time, walk = 0, phase = 0, stepAngle = 0) {
  const { legs, arms, head, body, knees, elbows } = r
  const forward = Math.cos(stepAngle),
    across = Math.sin(stepAngle)
  body.position.set(0, 1.02 + Math.sin(time * 2.85) * 0.013 + Math.abs(Math.sin(phase)) * 0.04 * walk, 0)
  body.rotation.set(
    -walk * forward * 0.069,
    Math.sin(phase) * 0.097 * walk,
    (Math.cos(phase) * 0.035 - across * 0.075) * walk,
  )
  body.scale.setScalar(1)
  head.rotation.set(0, Math.sin(time * 1.63) * 0.076 * (1 - walk), 0)
  for (let i = 0; i < legs.length; i++) {
    const stride = phase + PI * i,
      swing = Math.sin(stride) * walk,
      lift = Math.max(0, Math.cos(stride)) * walk
    // Open and close the stance on a sidestep so the boots never cross.
    const side = i ? 1 : -1
    const spread = side * Math.max(0, side * across * swing)
    legs[i].rotation.set(0.57 * swing * forward + 0.39 * lift, 0, 0.36 * spread)
    legs[i].position.y = 0.92
    knees[i].rotation.x = -0.81 * lift
    arms[i].rotation.set(-0.57 * swing * forward - 0.08 - 0.22 * walk, 0, side * 0.105 + 0.16 * spread)
    elbows[i].rotation.set(0.18 + 0.61 * walk, 0, 0)
  }
}
