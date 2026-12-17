import * as T from './three.js'
import { group, add, gem, seeded, tau, batch } from './forms.js'
import { pool, halo } from './atelier.js'
import { island, ground } from './island.js'
import { regionAt } from './terrain.js'

const still = matchMedia('(prefers-reduced-motion: reduce)')
// The insects have home patches. When a patch crosses the edge of the ring,
// recycle its instances on the far side. Reversing direction finds the same
// swarm, even before the previous room data has streamed back in.
export function butterflies(scene) {
  const swatches = {
    wall: 0xffbc48,
    dawn: 0x78ffff,
    high: 0x91fbf4,
    glass: 0xff925c,
    veil: 0xffed98,
    rust: 0xffde7a,
    crown: 0x80eeff,
    coast: 0xf66536,
    salt: 0x95faff,
  }
  const radius = 3,
    span = radius * 2 + 1,
    size = 9
  const patches = Array.from({ length: span * span }, () => ({ key: null }))
  const vertices = [],
    paint = []
  const stripe = new T.Color()
  function tri(x, y, z, c) {
    for (const p of [x, y, z]) {
      vertices.push(...p)
      stripe.set(c)
      paint.push(stripe.r, stripe.g, stripe.b)
    }
  }
  const root = [0, 0, 0]
  for (const s of [-1, 1]) {
    const a = [0.16 * s, 0, 0.152],
      b = [0.227 * s, 0, 0.028],
      c = [0.11 * s, 0, -0.09],
      d = [0.162 * s, 0, -0.16],
      e = [0.037 * s, 0, -0.18]
    tri(root, a, b, 0xfff7df)
    tri(root, b, c, 0xf3ffd5)
    tri(root, c, d, 0xd9eaff)
    tri(root, d, e, 0xffc365)
    tri(a, b, [0.246 * s, 0, 0.036], 0x19324b)
    tri(root, [0.016 * s, 0, 0.008], [0, 0, 0.19], 0x252b2e)
    tri([0.092 * s, 0.003, 0.044], [0.145 * s, 0.003, 0.074], [0.153 * s, 0.003, 0.04], 0x2f2a4a)
  }
  const wing = new T.BufferGeometry()
  wing.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  wing.setAttribute('color', new T.Float32BufferAttribute(paint, 3))
  const coat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  const clock = { value: 0 }
  coat.onBeforeCompile = (shader) => {
    shader.uniforms.flight = clock
    shader.vertexShader =
      'uniform float flight;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
     vec3 transformed=position;
     float wave=.34+sin(flight*20.1+instanceMatrix[3].x*2.)*.972;
     transformed.y+=abs(position.x)*sin(wave);
     transformed.x*=cos(wave);
     transformed.y+=.029*sin(2.*wave);
   `,
      )
  }
  const flutter = add(scene, new T.InstancedMesh(wing, coat, patches.length * 2))
  flutter.frustumCulled = false
  const temp = new T.Object3D(),
    color = new T.Color()
  return (t, room, x, z) => {
    flutter.visible = room.center.level === 'surface' && room.zone === 'jungle'
    if (!flutter.visible) return
    if (still.matches) t = 1.537
    clock.value = t
    const cx = Math.floor(x / size),
      cz = Math.floor(z / size)
    let n = 0
    for (let i = cx - radius; i <= cx + radius; i++)
      for (let j = cz - radius; j <= cz + radius; j++) {
        const idx = ((i + 147) % span) + span * ((j + 147) % span)
        const p = patches[idx]
        const a = i + 1021 * j
        if (p.key !== a) {
          const rand = seeded(a * 1671 + 73)
          p.key = a
          p.x = (i + 0.117 + rand() * 0.772) * size
          p.z = (j + 0.117 + rand() * 0.772) * size
          p.tint = swatches[regionAt(p.x, p.z)]
          p.y = ground(p.x, p.z)
          p.spin = rand() * tau
          p.n = rand() < 0.31 ? 0 : rand() < 0.42 ? 2 : 1
          p.scale = 0.37 + rand() * 0.38
        }
        const dist = Math.hypot(x - p.x, z - p.z)
        if (!p.tint || dist > 24 || p.y < -3.5) continue
        for (let m = 0; m < p.n; m++) {
          const u = t * (0.83 + 0.103 * m) + p.spin + m * 1.63
          const px = p.x + 1.67 * Math.cos(u),
            pz = p.z + 1.134 * Math.sin(u * 2.0)
          const lift = 0.406 + (0.5 + 0.5 * Math.sin(0.662 * u)) ** 2 * 1.66
          temp.position.set(px, Math.max(p.y - 0.43, ground(px, pz)) + lift + 0.112 * Math.sin(u * 5), pz)
          temp.rotation.set(
            0.143 * Math.cos(u * 3),
            Math.atan2(-1.67 * Math.sin(u), 2.27 * Math.cos(2 * u)),
            Math.sin(u) * 0.52,
            'YXZ',
          )
          temp.scale.setScalar(p.scale * Math.min(1, (24 - dist) / 7))
          temp.updateMatrix()
          flutter.setMatrixAt(n, temp.matrix)
          flutter.setColorAt(n++, color.set(p.tint))
        }
      }
    flutter.count = n
    flutter.instanceMatrix.needsUpdate = true
    if (n) flutter.instanceColor.needsUpdate = true
  }
}
export function atmosphere(p, moving, r, rand, live) {
  const where = regionAt(r.center.x, r.center.z)
  const cold = r.id === 64
  if (!cold && r.zone !== 'jungle') return
  if (cold) {
    const flecks = group(moving)
    flecks.userData.passThrough = true
    for (let i = 0; i < 124; i++) {
      const a = i * 2.4,
        rad = rand() * 8
      gem(
        flecks,
        i % 2 ? '#d2faff' : '#83eaff',
        rad * Math.sin(a),
        rand() * 3.41,
        rad * Math.cos(a),
        0.022,
        0.089,
        0.023,
      )
    }
    batch(flecks, false)
    live.push((t) => {
      if (still.matches) return
      flecks.position.y = 0.221 + 0.242 * Math.sin(t * 1.13)
      flecks.rotation.y = t * 0.141
    })
    for (let i = 0; i < 12; i++) {
      const x = (rand() - 0.5) * 13,
        z = (rand() - 0.5) * 13
      const y = island.altitude(r.center, x, z) - island.altitude(r.center)
      const cloud = halo(moving, x, y + rand() + 0.229, z, '#82d5ff', 6, 2, 0.31)
      pool(p, x, y + 0.14, z, '#83d5fc', 4.7, 4, 0.47)
      live.push((t) => {
        if (still.matches) return
        cloud.position.x = x + 1.46 * Math.sin(i * 1.73 + t * 0.69)
        cloud.scale.y = 1.17 + 0.823 * Math.sin(t * 0.967 + i * 2.43)
      })
    }
    return
  }
  if ((where === 'crown' || where === 'glass' || where === 'wall') && r.id !== 24 && r.id !== 7) {
    // Thin shafts through the darker canopy. Vary cross sections so
    // there is no fixed marker pointing toward a hidden route.
    const count = 1 + Math.floor(rand() * 3)
    for (let i = 0; i < count; i++) {
      const a = rand() * tau,
        d = 6 + rand() * 4.8
      const x = Math.sin(a) * d,
        z = Math.cos(a) * d,
        w = rand() * 1.11 + 0.47
      const ground = island.altitude(r.center, x, z) - island.altitude(r.center)
      const c = where === 'wall' ? '#ffecad' : '#87d7ff'
      const ray = halo(moving, x + 0.7, ground + 5.89, z, c, w, 18, 0.117)
      pool(p, x, ground + 0.09, z, c, 4.81, 3.47, 0.181)
      live.push((t, x, z) => {
        ray.visible = Math.abs(x) < 34 && Math.abs(z) < 34
        ray.scale.x = w * (1 + (still.matches ? 0 : Math.sin(t * 0.436 + i) * 0.17))
      })
    }
  }
}
