import * as T from './three.js'
import { group, orb, cyl, PI, steel, ink, ivory, brass } from './forms.js'
import { envelope } from './acting.js'
const sphere = new T.OctahedronGeometry(1, 0)
const color = new T.Color(),
  unitY = new T.Vector3(0, 1, 0)
const vec = () => new T.Vector3()
const delta = vec(),
  up = vec(),
  scratch = new T.Object3D()
const mixes = new Map()
const flashMap = document.createElement('canvas')
flashMap.width = flashMap.height = 96
const paint = flashMap.getContext('2d'),
  light = paint.createRadialGradient(48, 48, 0, 48, 48, 48)
for (const [u, a] of [
  [0, 0.94],
  [0.08, 0.86],
  [0.2, 0.45],
  [0.5, 0.11],
  [1, 0],
])
  light.addColorStop(u, 'rgba(255,255,255,' + a + ')')
paint.fillStyle = light
paint.fillRect(0, 0, 96, 96)
const flare = new T.CanvasTexture(flashMap)
export function halo(root, hue) {
  if (!mixes.has(hue))
    mixes.set(
      hue,
      new T.SpriteMaterial({
        color: hue,
        map: flare,
        depthWrite: false,
        blending: T.AdditiveBlending,
        transparent: true,
      }),
    )
  const o = new T.Sprite(mixes.get(hue))
  root.add(o)
  return o
}
export function streak(o, a, b, r) {
  delta.subVectors(b, a)
  const d = delta.length()
  o.visible = d > 0.001 && r > 0.0001
  if (!o.visible) return
  o.scale.set(r, d, r)
  o.position.copy(a).lerp(b, 0.5)
  o.quaternion.setFromUnitVectors(unitY, delta.normalize())
}
export function cloud(root, hue) {
  const count = 22
  const dust = new T.InstancedMesh(sphere, new T.MeshBasicMaterial({ color: 0xffffff }), count)
  dust.visible = false
  dust.frustumCulled = false
  dust.instanceMatrix.setUsage(T.DynamicDrawUsage)
  dust.userData.release = () => dust.material.dispose()
  for (let j = 0; j < count; j++) dust.setColorAt(j, color.set(j % 5 === 0 ? '#fffbd2' : hue))
  root.add(dust)
  const aura = halo(root, hue)
  aura.visible = false
  return function particles(center, x, kind = 'sparks', scale = 1) {
    dust.visible = aura.visible = x > 0 && x < 1 && scale > 0.01
    if (!dust.visible) return
    dust.position.copy(center)
    const gain = envelope(x, 0.125, 0.67)
    aura.position.copy(center)
    aura.scale.setScalar(scale * gain * (kind === 'sparks' ? 1.4 : 1.02))
    for (let j = 0; j < count; j++) {
      const f = (j + 0.5) / count,
        t = 2.4 * j + x * 0.5
      const z = 1 - 2 * f,
        r = Math.sqrt(1 - z * z)
      let size = scale * gain * (0.023 + (0.027 * (j % 4)) / 3)
      if (kind === 'orbit' || kind === 'vortex') {
        const angle = f * PI * 4 + x * 6.7,
          y = j % 2 ? 1 : -1
        const ring = (0.68 + (j % 3) * 0.075) * gain
        scratch.position.set(
          Math.sin(angle) * ring,
          y * Math.sin(angle + 0.5) * ring * 0.58,
          Math.cos(angle) * ring * 0.65,
        )
        if (kind === 'vortex') scratch.position.y = (j / count - 0.5) * 2.8
        size *= 0.57 + 0.52 * Math.sin(f * 15 + x * 8)
      } else if (kind === 'launch') {
        const n = (j * 0.47 + x * 1.37) % 1
        scratch.position.set(Math.sin(t) * (0.79 + 0.3 * z), n * 2.92 - 1.1, Math.cos(t) * (0.79 + 0.3 * z))
        size *= 0.7
      } else {
        const distance = (1 - (1 - x) ** 3) * (0.75 + ((j * 31) % 17) * 0.04)
        scratch.position.set(
          Math.sin(t) * r * distance,
          z * distance + 0.54 * x - 1.12 * x * x,
          Math.cos(t) * r * distance,
        )
      }
      scratch.position.multiplyScalar(scale)
      scratch.rotation.set(j * 0.31 + x * 2.5, t, PI * 0.25)
      scratch.scale.set(size, size * (kind === 'launch' ? 5 : 1.47), size)
      scratch.updateMatrix()
      dust.setMatrixAt(j, scratch.matrix)
    }
    dust.instanceMatrix.needsUpdate = true
  }
}
export function tracer(root, hue) {
  const length = 17
  const mesh = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({ color: hue, transparent: true, depthWrite: false, opacity: 0.79 }),
    length,
  )
  mesh.userData.release = () => {
    mesh.geometry.dispose()
    mesh.material.dispose()
  }
  mesh.count = 0
  mesh.frustumCulled = false
  root.add(mesh)
  return function line(start, end, height, x, r, tail = 0.31) {
    let n = 0
    for (let j = 0; j < length; j++) {
      const f = (j + 1) / length,
        t = x - (1 - f) * tail
      if (t < 0 || t > 1 || r < 0.001) continue
      scratch.position.copy(start).lerp(end, t)
      scratch.position.y += height * 4 * t * (1 - t)
      scratch.scale.setScalar((0.27 + 0.73 * f) * r)
      scratch.updateMatrix()
      mesh.setMatrixAt(n++, scratch.matrix)
    }
    mesh.count = n
    mesh.instanceMatrix.needsUpdate = true
  }
}
export function sleeve(root, side) {
  const arm = group(root),
    base = cyl(arm, ivory, 0, 0, 0, 1, 1, 1, 10),
    glove = group(arm)
  orb(glove, steel, 0, 0, 0, 0.12, 0.13, 0.127)
  orb(glove, ink, -side * 0.078, 0.032, -0.055, 0.062, 0.1, 0.077)
  const band = cyl(arm, brass, 0, 0, 0, 1, 1, 1)
  return (eye, at, show) => {
    arm.visible = !!show
    if (!show) return
    const point = up
      .set(side * 0.25, -0.39, -0.12)
      .applyQuaternion(eye.quaternion)
      .add(eye.position)
    streak(base, point, at, 0.067)
    streak(band, vec().copy(point).lerp(at, 0.78), vec().copy(point).lerp(at, 0.85), 0.078)
    glove.position.copy(at)
    glove.quaternion.copy(eye.quaternion)
    glove.scale.setScalar(0.57)
  }
}
