import { softenSun } from './shadows.js'
import { halo } from './atelier.js'
import { island } from './island.js'
import * as T from './three.js'
import {
  group,
  mesh,
  box,
  orb,
  cyl,
  ring,
  rod,
  jewel,
  polar,
  ink,
  ivory,
  bone,
  brass,
  flame,
  light,
  ion,
  mint,
  PI,
  batch,
} from './forms.js'
import { block } from './layout.js'

// Fixed landmarks on the city survey. Bases sit in the spaces between
// intersecting streets. They remain in the scene beyond the detailed blocks.
export function skyline(scene) {
  const skyline = group(scene),
    stone = group(skyline)
  const ml = (x, z) => group(stone, x * block, 0, z * block)
  const verdigris = 0x397f79,
    hot = 0xff763e,
    stoneColor = 0xd8a472
  function spire(p, h, r, trim) {
    cyl(p, stoneColor, 0, h * 0.5, 0, r, h, r * 0.67, 10)
    cyl(p, ink, 0, h - 0.53, 0, r * 0.87, 1.06, r * 0.91, 10)
    cyl(p, brass, 0, h - 0.32, 0, r * 0.94, 0.28, r * 0.95, 10)
    polar(p, 10, (s, i) => {
      const z = -r * 0.8
      box(s, i % 2 ? bone : ivory, 0, h * 0.5, z, 0.75, h * 0.9, r * 0.37)
      box(s, trim, 0, h * 0.72, -r * 0.99, 0.45, h * 0.29, 0.09)
    })
    orb(p, trim, 0, h, 0, 0.86 * r, 0.97 * r, 0.86 * r)
    ring(p, brass, 0, h + 0.28, 0, 0.878 * r, 0.121, true)
    rod(p, brass, [0, h + r * 0.6, 0], [0, h + r + 3.6, 0], 0.101)
    jewel(p, light, 0, h + r + 3.54, 0, 0.21, 0.6, 0.21)
  }
  // An armillary on a stone rotunda west of the east gate.
  const tower = ml(-1.5, -0.5)
  spire(tower, 16, 3.9, verdigris)
  // The crowns sit between through streets. On the three remote hills
  // the same pinnacle catches the sun through the actual gaps in foliage.
  for (const [x, z, h, r, t] of [
    [-1.5, 0.5, 39, 3.78, hot],
    [-2.5, -1.5, 26, 4.44, verdigris],
    [-2.5, 0.5, 21, 3.67, verdigris],
    [-0.5, -0.5, 27, 3.1, hot],
    [-2.5, -3.5, 22, 3.72, verdigris],
  ])
    spire(ml(x, z), h, r, t)
  const skyDial = group(skyline, tower.position.x, 24.6, tower.position.z)
  orb(skyDial, light, 0, 0, 0, 1.5)
  for (let i = 0; i < 3; i++) {
    const circle = group(skyDial)
    circle.rotation.set(0.9 + i * 0.35, i * 0.82, i * 0.3)
    ring(circle, i === 0 ? ink : brass, 0, 0, 0, 3 + i * 0.89, 0.154)
    orb(circle, i === 2 ? flame : mint, 0, 3 + i * 0.89, 0, 0.62)
  }
  batch(skyDial, false)
  // A pair of orange signals distinguishes the port when looking back.
  for (const z of [-0.5, 0.5]) {
    const arrival = ml(1.5, z * 2.84)
    spire(arrival, z < 0 ? 12 : 15, 3.15, hot)
  }
  const dome = ml(-3, -4)
  mesh(dome, new T.SphereGeometry(1, 32, 14, 0, PI * 2, 0, PI / 2), verdigris, 0, 10.4, 0, 11.82, 6.96, 11.82)
  for (let n = 0; n < 3; n++)
    ring(dome, n === 2 ? ion : brass, 0, 10.2 + 0.72 * n, 0, 11.9 - n * 0.11, 0.14, true)
  polar(dome, 10, (s) => {
    for (let i = 0; i < 6; i++) {
      const p = (a) => [0, 10.4 + 7.06 * Math.sin((a * PI) / 12), 12 * Math.cos((a * PI) / 12)]
      rod(s, brass, p(i), p(i + 1), 0.146)
    }
  })
  cyl(dome, ivory, 0, 17.26, 0, 2.18, 1.2, 1.52, 10)
  jewel(dome, ion, 0, 19.4, 0, 1.15, 2.23, 1.15)
  // A southern gate with a clear five-meter approach along both roads.
  for (const s of [-1, 1]) {
    const south = group(stone, -2 * block + 7.17 * s, 0, 3.5 * block)
    spire(south, 9.02, 2.81, verdigris)
  }
  box(stone, bone, -2 * block, 7.81, 3.5 * block, 14.35, 1.69, 1.87)
  box(stone, brass, -2 * block, 8.73, 3.5 * block, 14.35, 0.32, 2.06)
  for (const s of [-1, 1]) ring(stone, light, -2 * block, 7.777, 3.5 * block + s * 0.953, 0.571, 0.061)
  batch(stone, false)
  // Atmospheric perspective is lighter at roof height. Prevent distant
  // silhouettes from popping in and out at the local street draw distance.
  const highCoats = new Map(),
    haze = { value: 0.59 }
  skyline.traverse((mesh) => {
    if (!mesh.isMesh) return
    if (!highCoats.has(mesh.material)) {
      const mat = mesh.material.clone()
      mat.onBeforeCompile = (shader) => {
        softenSun(shader)
        shader.uniforms.skyHaze = haze
        shader.fragmentShader =
          'uniform float skyHaze;\n' +
          shader.fragmentShader.replace(
            '#include <fog_fragment>',
            T.ShaderChunk.fog_fragment.replaceAll('vFogDepth', '(vFogDepth*skyHaze)'),
          )
      }
      highCoats.set(mesh.material, mat)
    }
    mesh.material = highCoats.get(mesh.material)
  })
  const star = group(skyline, -39, 46.32, 13)
  for (const [w, h, a] of [
    [6, 6, 0.97],
    [29, 3, 0.78],
    [3, 19, 0.73],
    [33, 33, 0.31],
  ]) {
    const o = halo(star, 0, 0, 0, '#fff3c2', w, h, a)
    o.material = o.material.clone()
    o.material.fog = false
  }
  const nearby = island.plan.vistas ?? []
  return (t, level, pos) => {
    let clear = 0,
      spark = 0
    for (const [x, z, , , view] of nearby) {
      const k = Math.max(0, Math.min(1, (26 - Math.hypot(pos.x - x, pos.z - z)) / 16))
      if (view) clear = Math.max(clear, k)
      else spark = Math.max(spark, k)
    }
    haze.value = 0.59 - clear * 0.383
    star.visible = spark > 0
    star.position.z = 13 + Math.cos(t * 1.453) * 0.78
    star.scale.setScalar(spark * (1.18 + 0.33 * Math.sin(t * 2.92) + 0.124 * Math.cos(t * 4.75)))
    skyline.visible = level === 'surface'
    skyDial.rotation.y = t * 0.117
    skyDial.rotation.z = 0.35 * Math.sin(t * 0.24)
  }
}
