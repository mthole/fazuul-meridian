// All accents are children of the very object being shown. An inspection
// never creates a second stand, awards a reading or triggers the real tool.
import { group, ring, orb, box, gem, PI, tau } from './forms.js'
import { halo } from './light.js'
import { glass, lettering } from './atelier.js'
import { ease } from './acting.js'

const glow = (g, c, x = 0, y = 0, z = 0) => {
  const o = halo(g, c)
  o.position.set(x, y, z)
  return o
}
const many = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const wave = (a, b, t) => Math.sin(PI * ease(a, b, t))
const azure = '#9eeaff',
  gold = '#ffcd81',
  pearl = '#fff5dc'
const deck = new Set([6, 9, 29])
// p spans one complete hand gesture. In the turntable the part is already
// lit when the original hand lets go. Dragging always owns the orientation.
export function study(q, k, read = false) {
  if (!q || (read && !deck.has(k))) return
  const fx = group(q)
  fx.name = 'surface-' + k
  if ([2, 12, 23].includes(k)) {
    const clouds = many(8, (i) => glow(fx, i % 2 ? azure : pearl))
    const frost = many(8, () => gem(fx, azure, 0, 0, 0, 0.01))
    return (p, quiet) => {
      for (const [i, c] of clouds.entries()) {
        const v = ease(0.12 + 0.041 * i, 0.65 + 0.041 * i, p)
        const a = i * 2.399,
          r = k === 2 ? 0.152 : k === 23 ? 0.377 : 0.21
        const x = r * Math.cos(a),
          y = k === 12 ? 0 : 0.104 * Math.cos(i) - 0.193,
          z = r * Math.sin(a)
        const u = quiet ? 0 : v
        c.position.set(x + 0.17 * Math.sin(a) * u, y - 0.417 * u, z + 0.146 * u)
        const f = Math.sin(PI * v)
        c.scale.set((0.117 + 0.278 * v) * f, (0.2 + 0.296 * v) * f, 1)
        frost[i].position.set(x, y - 0.16 * u, z)
        frost[i].scale.set(0.016 * f, 0.032 * f, 0.016 * f)
      }
    }
  }
  if (k === 8) {
    const r = ring(fx, glass(azure, 0.49, true), 0, -0.56, 0, 0.243, 0.009, true)
    return (p, quiet) => {
      const v = wave(0.144, 0.964, p)
      q.position.y += (quiet ? 0.035 : 0.213) * v
      r.position.y = -0.513 - (quiet ? 0.035 : 0.21) * v
      r.scale.setScalar(0.301 * v)
    }
  }
  if (k === 11)
    return (p, quiet) => {
      const f = (quiet ? 0.05 : 0.236) * wave(0.23, 0.866, p)
      q.scale.y *= 1 - f
      q.scale.x *= 1 + f * 0.58
      q.scale.z *= 1 + f * 0.58
    }
  if (k === 13 || k === 15 || k === 61 || k === 68) {
    const dot = glow(fx, k === 13 ? gold : azure)
    return (p, quiet) => {
      const q1 = wave(0.175, 0.48, p),
        q2 = wave(0.459, 0.865, p),
        u = quiet ? 0.13 : 1
      if (k === 13) q.rotation.z += u * (0.25 * q1 - 0.427 * q2)
      if (k === 15) {
        const hit = wave(0.626, 0.787, p)
        q.position.x += u * 0.091 * hit
        q.rotation.x += u * (0.21 * hit + 0.043 * Math.sin(83 * p) * q1)
      }
      if (k === 61) q.rotation.z -= u * (0.562 * wave(0.177, 0.958, p))
      if (k === 68) q.rotation.z += u * (q1 - q2) * 0.641
      dot.scale.setScalar((q1 + q2) * (k === 15 ? 0.32 : 0.543))
      dot.position.set(
        k === 61 ? 0.433 : 0.05,
        k === 68 ? 0.364 * (q1 - q2) : k === 13 ? 0.13 : 0,
        k === 68 ? 0.149 : 0.407,
      )
    }
  }
  if (k === 21) {
    return (p, quiet) => {
      q.spokes.forEach((o, i) => {
        const d = wave(0.19, 0.77, p) * (quiet ? 0.04 : 0.187)
        o.position.y = (i % 2 ? 1 : -1) * d
        o.rotation.z = (i % 2 ? 1 : -1) * d * 0.72
      })
    }
  }
  if (k === 32 || k === 38)
    return (p, quiet) => {
      const w = ease(0.16, 0.743, p) * (1 - ease(0.801, 0.99, p)) * (quiet ? 0.26 : 1)
      q.position.y -= 0.228 * w
      q.rotation.z -= 0.13 * w
    }
  if (k === 58) {
    const foam = many(12, (i) => orb(fx, i % 3 === 0 ? '#adffff' : 0x69badb, 0, 0, 0, 0.071))
    return (p, quiet) => {
      const a = wave(0.131, 0.914, p)
      foam.forEach((o, i) => {
        const u = i / 11
        o.position.set(
          -0.127 + 0.174 * Math.sin(u * PI),
          -0.219 - u * (0.104 + a * (quiet ? 0.12 : 0.385)),
          0.24 + 0.061 * Math.sin(u * PI),
        )
        o.scale.setScalar(a * (0.106 - 0.063 * Math.sin(PI * u)))
      })
    }
  }
  if (k === 60 || k === 63) {
    const leds = many(7, (i) => {
      const q = group(fx, ...(k === 60 ? [0, -0.375 + i * 0.125, 0.204] : [(i - 3) * 0.066, 0.061, 0.314]))
      box(q, k === 60 ? '#ff4836' : azure, 0, 0, 0, 0.046, 0.051, 0.015)
      glow(q, k === 60 ? '#ff361c' : azure, 0, 0, 0.026).scale.setScalar(k === 60 ? 0.241 : 0.18)
      return q
    })
    return (p, quiet) => {
      const t = wave(0.087, 0.994, p)
      leds.forEach((q, i) =>
        q.scale.setScalar(k === 63 ? t : quiet ? t * 0.6 : Math.max(0.29, 1.54 - Math.abs(6 * t - i)) * t),
      )
    }
  }
  if (k === 64) {
    const warmth = glow(fx, '#ff923d', 0, -0.311, 0.316)
    return (p) => warmth.scale.setScalar(wave(0.176, 0.943, p) * 1.02)
  }
  if ([6, 9, 18, 19, 29, 35, 49, 52].includes(k)) {
    const c = k === 49 ? '#abff8e' : k === 35 ? '#e3aeff' : k === 19 ? '#a7baff' : pearl
    const mark = group(fx)
    const fire = glow(mark, c)
    fire.scale.setScalar(0.477)
    gem(mark, c, 0, 0, 0, 0.035, 0.057, 0.035)
    const ray = box(mark, pearl, 0, 0, 0, 0.009, 0.148, 0.009)
    if (deck.has(k)) {
      lettering(
        fx,
        'Eggs are forever',
        0,
        -0.019,
        0.28,
        k === 29 ? 0.726 : 0.617,
        5.43,
        '#152330',
        '#ffedb9',
        false,
      )
    }
    const light = k === 19 ? many(2, (i) => glow(fx, azure, i ? 0.361 : -0.361, -0.126, 0.052)) : null
    return (p, quiet) => {
      const u = ease(0.136, 0.943, p),
        t = Math.sin(PI * u)
      const a = u * tau * (quiet ? 0.161 : 1)
      mark.scale.setScalar(t)
      ray.rotation.z = a
      if (deck.has(k)) mark.position.set((u - 0.5) * 0.623, 0.021, 0.291)
      if (k === 18)
        mark.position.set(Math.sin(PI * 2 * u) * 0.158 + (u > 0.5 ? -0.26 : 0.26), 0.353 * Math.cos(a), 0.181)
      if (k === 19) {
        mark.position.set(0.324 + 0.166 * Math.cos(a), -0.15 + 0.169 * Math.sin(a), 0.044)
        light.forEach((o, i) => o.scale.setScalar(0.413 * t * (0.61 + 0.36 * Math.sin(a * 2 + i * 3))))
      }
      if (k === 35) mark.position.set(0.421 * Math.sin(a), 0.16 * Math.sin(a * 2), 0.426 * Math.cos(a))
      if (k === 49) {
        mark.position.set(0.616 * Math.sin(a), 0.242 * Math.sin(2 * a), 0.522 * Math.cos(a))
        mark.scale.setScalar(wave(0.19, 0.37, p) + 0.77 * wave(0.536, 0.785, p))
      }
      if (k === 52) {
        const j = 32 * u
        mark.position.set(0.329 * Math.sin(j * 0.71), -0.5 + j * 0.031, 0.329 * Math.cos(j * 0.71))
      }
    }
  }
  fx.removeFromParent()
}

// A soft return, an empty click and the hinge do not predict a recipe.
// Work exclusively with the server-provided shape and output.
export function implement(root, m, primary, target, quiet) {
  if (m.veiled) return
  if (m.response === 'fan') {
    const rays = many(7, (i) => box(root, i % 2 ? azure : '#85d2ff', 0, 0, 0, 0.01, 0.21, 0.01))
    return (p, start, contact, eye) => {
      rays.forEach((o, i) => {
        const h = ease(0.318 + 0.009 * i, 0.844, p)
        const end = contact.clone().set(0, 0, 0.352)
        end.x += (i - 3) * 0.346
        end.y += 0.278 + Math.sin(i) * 0.26
        end.z += 0.34 * (i % 2 ? -1 : 1)
        end.applyQuaternion(eye.quaternion).addScaledVector(contact.clone().sub(start).normalize(), -0.26)
        const a = contact.clone().addScaledVector(end, h * 0.72)
        const b = contact.clone().addScaledVector(end, h * 1.54)
        o.position.lerpVectors(a, b, 0.5)
        o.scale.set(0.019, a.distanceTo(b), 0.019).multiplyScalar(Math.sin(h * PI) * (quiet ? 0.46 : 1))
        o.quaternion.setFromUnitVectors(o.up, end.normalize())
      })
    }
  }
  if (primary?.antenna && m.response === 'antenna') {
    const s = glow(primary, azure, 0.167, 0.722, 0.019)
    return (p) => {
      const f = wave(0.14, 0.82, p)
      primary.antenna.rotation.z = f * (0.414 + (quiet ? 0 : 0.17 * Math.sin(23 * p)))
      primary.lamp.visible = f < 0.7
      s.scale.setScalar(0.37 * wave(0.112, 0.367, p) + 0.44 * wave(0.583, 0.866, p))
    }
  }
  if (primary?.focus && target) {
    const lens = primary.focus
    const bands = many(3, (i) => ring(target, m.bad ? '#ff9c73' : azure, 0, 0, 0, 0.62, 0.016, true))
    return (p) => {
      const u = ease(0.062, 0.65, p)
      const scan = wave(0.159, 0.683, p)
      lens.position.y = 0.413 + (m.response === 'blur' ? 0.126 * Math.sin(6 * PI * u) : 0.108) * scan
      for (const [i, o] of bands.entries()) {
        o.position.y = (u - 0.5) * 0.96 + (i - 1) * 0.17
        o.scale.setScalar((0.644 + 0.073 * i) * scan)
      }
    }
  }
  if (m.bad && m.what === 'feed') {
    const dock = [290, 330, 346, 351].includes(m.room)
    const rim = ring(root, dock ? gold : '#ff8b69', 0, 0, 0, 0.36, 0.035)
    const flare = glow(root, gold)
    return (p, from, to, eye) => {
      const h = wave(0.45, 0.795, p)
      rim.quaternion.copy(eye.quaternion)
      rim.position.copy(to)
      rim.scale.set(h * (m.room === 351 ? 0.66 : 0.49), h * (m.room === 351 ? 0.94 : 0.49), 0.43 * h)
      flare.position.copy(to)
      flare.scale.setScalar(0.87 * h)
      if (primary && !quiet) primary.rotation.z += tau * (ease(0.237, 0.61, p) - ease(0.61, 0.909, p))
    }
  }
}
