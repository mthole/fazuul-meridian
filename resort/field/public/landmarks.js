import { atmosphere } from './fauna.js'
import { shrine } from './shrines.js'
import { sparkWing } from './sparks.js'
import { cityScene } from './bazaar.js'
import * as T from './three.js'
import { add } from './forms.js'
const still = matchMedia('(prefers-reduced-motion: reduce)')
function rain(moving, rand, live, light = false) {
  const count = light ? 181 : 753,
    points = new Float32Array(count * 6)
  for (let i = 0; i < count; i++) {
    const x = (rand() - 0.5) * 25.8,
      y = rand() * 14,
      z = (rand() - 0.5) * 25.8
    points.set([x, y, z, x + (light ? 0.017 : 0.253), y + (light ? 0.213 : 0.562), z + 0.087], i * 6)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(points, 3))
  const lines = add(
    moving,
    new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        transparent: true,
        depthWrite: false,
        opacity: light ? 0.26 : 0.39,
        color: 0xbde6ff,
      }),
    ),
  )
  lines.userData.solo = true
  lines.frustumCulled = false
  let prev = 0
  live.push((t, x, z, local) => {
    lines.visible = !still.matches
    if (!lines.visible) return
    lines.material.opacity = local ? (light ? 0.26 : 0.407) : 0.118
    const dt = Math.min(0.11, t - prev)
    prev = t
    for (let j = 0; j < count; j++) {
      const k = j * 6
      const y = points[k + 1] - dt * ((light ? 6.5 : 14) + (j % 3))
      points[k + 1] = y < 0 ? 14 : y
      points[k + 4] = points[k + 1] + (light ? 0.213 : 0.562)
      let x = points[k] - (light ? 0.31 : 4.98) * dt
      if (x < -12.9) x += 25.8
      points[k] = x
      points[k + 3] = x + (light ? 0.017 : 0.253)
    }
    geo.attributes.position.needsUpdate = true
  })
}
export function landmarks(p, moving, r, rand) {
  const k = r.id,
    live = []
  if (k === 1) return () => {}
  if (k < 285) {
    shrine(p, moving, r, rand, live)
    atmosphere(p, moving, r, rand, live)
    if ((r.zone === 'storm' && k !== 137 && k !== 284) || r.id === 251) rain(moving, rand, live, r.id === 251)
  }
  if (k >= 285 && k <= 303) cityScene(p, moving, r, rand, live)
  if (k >= 304 && k <= 312) sparkWing(p, moving, r, rand, live)
  return (t, x, z, local) => {
    for (const f of live) f(t, x, z, local)
  }
}
