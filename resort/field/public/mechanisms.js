import * as T from './three.js'
import { ease, envelope } from './acting.js'
import { group, tau } from './forms.js'

// Define contact points in the coordinates of the actual model, whether
// it stands on a hillside, faces a wall, or lives on a different level.
export function port(root, x, y, z, what = 'feed') {
  return marker(group(root, x, y, z), what)
}
export function marker(part, what, mode = null, tone = null, offset = [0, 0, 0]) {
  if (mode) part.traverse((m) => (m.userData.moving = true))
  part.userData.control = {
    what,
    mode,
    tone,
    offset: new T.Vector3(...offset),
    home: part.position.clone(),
    angle: part.rotation.clone(),
    size: part.scale.clone(),
  }
  return part
}
const registry = new WeakMap()
function controls(root) {
  if (!registry.has(root)) {
    const found = []
    root.traverse((o) => {
      if (o.userData.control) found.push(o)
    })
    registry.set(root, found)
  }
  return registry.get(root)
}
// Only authoritative events animate a machine. A new state can replace
// the entire model mid-press, so all displacement is relative to rest.
export function instrument(root, m) {
  const list = controls(root).filter((o) => o.userData.control.what === m.what)
  const part =
    list.find((o) => o.userData.control.tone === m.tone) ?? list.find((o) => !o.userData.control.tone)
  if (!part) return null
  const { mode, offset, home, angle, size } = part.userData.control
  const hit = new T.Vector3()
  function reset() {
    part.position.copy(home)
    part.rotation.copy(angle)
    part.scale.copy(size)
  }
  function sample(p, quiet) {
    if (mode) {
      reset()
      const go = ease(0.29, 0.398, p) * (1 - ease(0.486, 0.64, p)) * (quiet ? 0.21 : 1)
      if (mode === 'press') {
        part.position.z -= go * 0.116
        part.scale.set(size.x * (1 + go * 0.06), size.y * (1 + go * 0.06), size.z)
      } else if (mode === 'raise' || mode === 'lower') {
        part.position.y += (mode === 'raise' ? -0.598 : 0.598) * (1 - ease(0.31, 0.49, p))
      } else if (mode === 'wheel') {
        if (!quiet) part.rotation.z -= tau * 2 * (1 - Math.min(1, Math.max(0, (p - 0.109) / 0.763))) ** 2
      } else if (mode === 'open') {
        if (!quiet) part.rotation.y -= envelope(p, 0.405, 0.731) * (m.bad ? 0.107 : 1.18)
      } else if (mode === 'pulse') {
        part.scale.multiplyScalar(1 + envelope(p, 0.44, 0.56) * (quiet ? 0.03 : 0.173))
      } else if (mode === 'slide') part.position.y -= 0.2 * go
    }
    return part.localToWorld(hit.copy(offset))
  }
  return { sample, reset, part }
}
