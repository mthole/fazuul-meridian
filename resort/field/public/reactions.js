import * as T from './three.js'
import { group, rod, cyl, orb, ring, batch, PI, tau, brass, ion, light } from './forms.js'
import { glass, halo } from './atelier.js'
import { streak } from './light.js'
import { ease, envelope } from './acting.js'
import { artifact } from './relic.js'

const vec = (...v) => new T.Vector3(...v)
const swing = (a, b, t) => Math.sin(PI * Math.max(0, Math.min(1, (t - a) / (b - a))))
// Effects at the far end of an aim use only the visible result the server
// supplied. The mesh and force field never need the target's inventory.
export function impact(root, m, quiet) {
  const net = m.response === 'mesh'
  if (net || m.response === 'shield') {
    const guard = group(root),
      ripple = ring(guard, light, 0, 0, 0.1, 0.66, 0.033)
    guard.name = 'intercept-' + m.response
    if (net) {
      const lattice = group(guard)
      for (let i = -5; i <= 5; i++) {
        const d = i * 0.154,
          h = Math.sqrt(0.741 - d * d)
        rod(lattice, ion, [-h, d, 0], [h, d, 0], 0.012)
        rod(lattice, light, [d, -h, 0], [d, h, 0], 0.012)
      }
      lattice.rotation.z = 0.738
      ring(lattice, brass, 0, 0, 0, 0.855, 0.022)
      batch(lattice, false)
    } else {
      orb(guard, glass('#91bdff', 0.38, true), 0, 0, 0, 0.854, 0.911, 0.294)
      for (let j = -1; j <= 1; j++)
        ring(guard, '#a2deff', 0, 0.38 * j, 0.02, 0.801 - 0.13 * Math.abs(j), 0.019, true).rotation.x += 0.36
    }
    const deflected = cyl(root, net ? ion : '#90a6ef', 0, 0, 0, 1, 1)
    return (p, a, b) => {
      guard.position.lerpVectors(a, b, 0.811)
      guard.lookAt(a)
      const k = ease(0.21, 0.328, p) * (1 - ease(0.62, 0.812, p))
      guard.scale.setScalar(k)
      ripple.scale.setScalar(0.04 + 1.19 * ease(0.32, 0.58, p))
      ripple.visible = p > 0.31 && p < 0.59
      const tip = guard.position.clone().lerp(a, 0.381)
      tip.y += quiet ? 0.27 : 1.81
      streak(deflected, guard.position, tip, net ? 0 : 0.031 * swing(0.33, 0.69, p))
      return guard.position
    }
  }
  if (m.response === 'grab') {
    const tube = cyl(root, brass, 0, 0, 0, 1, 1)
    const claw = group(root)
    claw.name = 'babbalisk'
    ring(claw, brass, 0, 0, 0, 0.288, 0.061)
    const jaws = []
    for (let j = 0; j < 3; j++) {
      const base = group(claw)
      base.rotation.z = (j * tau) / 3
      const finger = group(base, 0, 0.262, 0)
      rod(finger, brass, [0, 0, 0], [0, 0.266, -0.29], 0.065, 0.052)
      rod(finger, light, [0, 0.266, -0.29], [0, 0.081, -0.484], 0.052, 0.026)
      jaws.push(finger)
    }
    return (p, a, b) => {
      const extend = ease(0.149, 0.412, p) * (1 - ease(0.489, 0.909, p))
      claw.position.lerpVectors(a, b, extend)
      claw.lookAt(a)
      claw.scale.setScalar(0.66 * envelope(p, 0.233, 0.71))
      for (const finger of jaws) finger.rotation.x = -0.914 * (ease(0.355, 0.487, p) - ease(0.819, 0.97, p))
      streak(tube, a, claw.position, 0.037 * extend)
      return claw.position
    }
  }
}
export function chute(root, quiet) {
  const column = group(root)
  column.name = 'chute'
  const fire = cyl(column, glass('#ff8429', 0.21, true), 0, 2.37, 0, 0.946, 4.74, 0.785)
  const glow = halo(column, 0, 1.66, 0, '#ff9431', 3.26, 4.8, 0.45)
  const rings = Array.from({ length: 4 }, (_, i) =>
    ring(column, i % 2 ? light : '#ffa247', 0, 0, 0, 0.938, 0.037, true),
  )
  return (p, actor) => {
    column.position.copy(actor.root.position)
    column.scale.setScalar(envelope(p, 0.15, 0.82))
    const compression = swing(0.19, 0.784, p)
    fire.scale.x = fire.scale.z = 1 - 0.42 * compression
    glow.scale.x = 3.26 + 0.69 * compression
    rings.forEach((o, j) => {
      const t = ease(0.05, 0.96, p)
      o.position.y = quiet ? 0.23 + j * 0.47 : 0.16 + ((t * 4.1 + j * 0.85) % 3.41)
      o.scale.setScalar(1 - compression * 0.35)
    })
  }
}
export function robotCatch(root, m, quiet) {
  const tool = m.veiled ? null : artifact(root, 68)
  const glint = halo(root, 0, 0, 0, '#bfed8c', 0.71)
  return (p, robot, from, hand, chest) => {
    if (!from || !robot) return
    const close = ease(0.048, 0.291, p)
    const fold = ease(0.316, 0.807, p)
    robot.position.lerpVectors(from, chest, fold)
    robot.position.y += Math.sin(fold * PI) * (quiet ? 0.11 : 0.67)
    robot.lookAt(hand)
    robot.scale.setScalar((1.41 - 0.79 * fold) * (1 - ease(0.821, 1, p)))
    robot.visible = p < 1
    const mouth = robot.localToWorld(vec(0, -0.22, 0.336))
    if (robot.jaws)
      robot.jaws.forEach((jaw, i) => (jaw.position.y = -0.22 + (i ? 1 : -1) * 0.123 * swing(0.01, 0.32, p)))
    if (tool) {
      tool.position.lerpVectors(hand, mouth, close)
      tool.scale.setScalar(0.664 * (1 - ease(0.19, 0.309, p)))
      tool.rotation.set(1.3, 0, p * 4.29)
    }
    glint.position.copy(mouth)
    glint.scale.setScalar(1.32 * swing(0.123, 0.51, p))
  }
}
