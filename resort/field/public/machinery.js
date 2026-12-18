import {
  group,
  box,
  cyl,
  orb,
  rod,
  ring,
  gem,
  jewel,
  batch,
  PI,
  tau,
  ink,
  steel,
  brass,
  light,
  ion,
} from './forms.js'
import { glass, halo, pool, lettering } from './atelier.js'
import { cardinal } from './layout.js'
import { glyph } from './gates.js'
import { mint, amber, red, sky, pearl, vec, many, unit, ease, swell, pulse } from './stagecraft.js'
import { streak } from './light.js'
import { artifact } from './relic.js'

const colors = ['#57ff86', '#57abff', '#ffc343', '#ffffff']
function gates({ root, m, art, quiet }) {
  const seam = m.cue === 'seam',
    closed = seam ? !m.on : m.on
  const dirs = { 299: ['E'], 304: ['W'], 305: ['E'], 307: ['S', 'W'], 308: ['N'] }[m.room]
  const slides = dirs.map((d) => {
    const axis = group(root)
    axis.rotation.y = -cardinal[d].angle
    const face = group(axis, 0, 0, seam ? -9.41 : -9.72)
    const c = seam ? (m.on ? sky : pearl) : red
    const mist = seam ? many(11, (i) => halo(face, i % 2 ? sky : pearl, 0, 0, 0, 1.56, 0.57, 0.34)) : []
    const blades = [-1, 1].map((s) => {
      const q = group(face)
      box(q, c, 0, 0, 0, 0.074, seam ? 6.12 : 5.08, 0.092)
      halo(q, 0, 0, 0, c, 1.71, 6.3, 0.57)
      return q
    })
    const joins = many(11, (i) => {
      const bar = box(face, c, 0, (i + 0.5) * (seam ? 0.549 : 0.46), 0.062, 0.921, 0.084, 0.063)
      bar.rotation.z = i % 2 ? 0.24 : -0.24
      return bar
    })
    return { mist, blades, joins }
  })
  const place = (f) => art.stone.root.getObjectByName('shutters')?.userData.close(f)
  return {
    draw(t) {
      const slide = quiet ? ease(0.11, 0.47, t) : ease(0.14, seam ? 1.38 : 1.13, t)
      const amount = closed ? slide : 1 - slide
      place(amount)
      for (const { mist, blades, joins } of slides) {
        blades.forEach((q, i) => {
          const span = seam ? 3.8 : 4.03
          q.position.set((i ? 1 : -1) * span * (1 - amount), seam ? 3.06 : 2.59, 0)
          q.scale.y = seam && !closed ? ease(0, 0.31, t) : 1
          q.scale.x = swell(0.023, 1.71, t)
        })
        joins.forEach((q, j) => {
          const at = closed ? 0.93 + j * 0.043 : 0.028 + j * 0.026
          q.scale.x = 0.88 * swell(at, at + 0.47, t)
        })
        mist.forEach((o, j) => {
          const f = swell(0.12 + j * 0.081, 1.27 + j * 0.081, t)
          o.position.set((j % 2 ? 1 : -1) * (1 - amount) * 3.39, 1.1 + 0.344 * j + f * 0.82, 0.39 + f * 0.62)
          o.scale.set(2.42 * f, 1.12 * f, 1)
        })
      }
    },
    reset() {
      place(+closed)
    },
  }
}
function flow({ site, art, m }) {
  const drops = many(9, () => orb(site, sky, 0, 0, 0, 0.079))
  const last = !m.on && orb(site, glass(sky, 0.57, true), 0, 1.59, 1.946, 0.19)
  const lastEdge = last && ring(site, pearl, 0, 1.59, 1.946, 0.19, 0.024)
  const flare = halo(site, 0, 1.8, 2.21, m.on ? sky : mint, 1.4)
  return {
    draw(t) {
      const part = art.stone.root.getObjectByName('valve')
      if (part) part.rotation.z = (m.on ? 1 : -1) * ease(0.06, 0.53, t) * PI
      if (last) {
        pulse(last, 0.198 * ease(0, 0.194, t) * (1 - ease(0.192, 0.247, t)))
        pulse(lastEdge, (0.17 + 0.29 * ease(0.164, 0.4, t)) * swell(0.086, 0.461, t))
      }
      const k = swell(0, 1.83, t)
      flare.scale.set(k * 2.36, k * 1.31, 1)
      for (const [j, o] of drops.entries()) {
        const u = unit((t - 0.19 - 0.067 * j) / 0.76),
          a = (tau * j) / 9
        o.position.set(
          0.4 * Math.cos(a) * u,
          (m.on ? 0.45 : 1.55 - u * 0.88) + Math.sin(u * PI) * (m.on ? 0.35 + j * 0.07 : 0.11),
          1.97 + 0.4 * u * Math.sin(a),
        )
        pulse(o, 0.056 * swell(0, 1, u))
      }
    },
  }
}
function lights({ m, root, site, quiet }) {
  if (m.cue === 'flood') {
    const lights = many(5, (i) => {
      const x = (i - 2) * 3.84
      const lit = group(root, x, 0, -4.8)
      const y = 5.91
      cyl(lit, glass(amber, 0.115, true), 0, y / 2, 0, 1.98, y, 0.401)
      halo(lit, 0, y, 0, pearl, 3.91, 2.86)
      pool(lit, 0, 0.17, 0, amber, 6.3, 5.1, 0.61)
      return lit
    })
    return {
      draw(t) {
        lights.forEach((o, j) => pulse(o, swell(0.071 + j * 0.19, 1.25 + j * 0.19, t)))
        const f = ease(0.03, 1.31, t)
        return { light: m.on ? 0.32 + 0.68 * f : 1 + 3.14 * (1 - f) }
      },
    }
  }
  if (m.cue === 'chorus') {
    const q = m.room === 302 ? root : site
    const glow = m.room === 302 ? '#99ff9b' : '#ffe49c'
    const bands = many(m.rising ? m.count : 1, (j) => {
      const arc = group(q, 0, m.room === 302 ? 3.88 + 0.71 * j : 3.5 + 0.49 * j, 0)
      ring(arc, glow, 0, 0, 0, m.room === 302 ? 7.43 : 1.16, 0.053, true)
      for (let i = 0; i < 14; i++) {
        const angle = (tau * i) / 14,
          r = m.room === 302 ? 7.44 : 1.17
        gem(arc, glow, r * Math.sin(angle), 0, r * Math.cos(angle), 0.073, 0.214, 0.073)
      }
      return batch(arc, false)
    })
    return {
      draw(t, beat) {
        bands.forEach((o, j) => {
          o.rotation.y = t * (quiet ? 0.1 : 0.57)
          const f = ease(0.02 + j * 0.101, 0.74 + j * 0.101, t)
          pulse(
            o,
            m.rising
              ? (0.8 + 0.2 * f + beat * 0.07) * ease(0, 0.29, t) * (1 - ease(1.86, 2.64, t))
              : 1 - ease(0.09, 1.67, t),
          )
        })
      },
    }
  }
  const pulseCount = m.cue === 'link' ? 3 : m.cue === 'pulses' ? m.count : 1
  const link = m.cue === 'link',
    discharge = m.cue === 'discharge'
  const color = link ? mint : discharge ? red : [amber, sky, '#d69bff'][m.room - 310]
  const origin = discharge ? site : root
  const waves = many(Math.max(1, pulseCount), (j) => {
    const q = group(origin, 0, 0.157, 0)
    ring(q, color, 0, 0, 0, 1, 0.021, true)
    ring(q, pearl, 0, 0, 0, 0.966, 0.009, true)
    pool(q, 0, 0, 0, color, 1.74, 1.74, 0.18)
    return q
  })
  return {
    draw(t) {
      waves.forEach((q, i) => {
        const dt = t - (link ? (m.on ? 1.36 : 0) + i * 0.14 : discharge ? 0.17 : 0.116 + i * 0.49)
        const f = unit(dt / (link ? 1.11 : discharge ? 0.88 : 0.72))
        q.visible = f > 0 && f < 1
        const decay = !pulseCount || (link && !m.on)
        const size = 0.14 + (decay ? 1 - f : f) * (discharge ? 18 : quiet ? 3.42 : 8.29)
        q.scale.set(size, Math.sin(f * PI) * size, size)
        q.position.y = 0.194 + (link ? 2.96 * f : 0)
      })
    },
  }
}
function laboratory({ root, site, m, art, quiet }) {
  const lower = m.cue === 'globes' && m.colors
  if (lower) {
    const slides = m.colors.map((name, i) => {
      const lamp = art.stone.root.getObjectByName('globe-' + name)
      if (!lamp) return () => {}
      const sign = m.count ? 1 : -1
      return (t) => {
        const at = m.count ? 0.139 : i * 0.193 + 0.079
        const down = ease(at, at + (quiet ? 0.21 : 0.75), t)
        lamp.userData.slide(sign * 1.84 * (1 - down))
      }
    })
    return {
      draw(t) {
        for (const f of slides) f(t)
      },
      reset() {
        for (const f of slides) f(4)
      },
    }
  }
  if (m.cue === 'clamp' && m.room === 320) {
    const clamps = many(6, (i) => {
      const q = group(site, 0, 2.751, 0)
      q.rotation.y = (i * PI) / 3
      return box(q, brass, 0, 0, 1.14, 0.284, 0.198, 0.429)
    })
    const seated = art.stone.root.getObjectByName('seated')
    return {
      draw(t) {
        const k = swell(0.43, 1.69, t)
        for (const o of clamps) {
          o.position.z = 1.147 - 0.48 * k
          o.scale.y = 0.198 * k
        }
        if (seated) {
          pulse(seated, ease(0.87, 1.17, t))
          seated.position.y = 2.617 + 0.19 * (1 - ease(0.86, 1.26, t))
        }
      },
      reset() {
        if (seated) pulse(seated, 1)
      },
    }
  }
  const coil = m.cue === 'resonate'
  const n = coil ? 4 : m.cue === 'globes' ? Math.max(1, m.previous, m.count) : 3
  const set = group(site, 0, m.room === 323 ? 4.47 : 2.6, 0)
  if (m.room === 323) set.position.x = -3
  const color = coil ? mint : m.cue === 'globes' ? sky : amber
  const strands = many(n, (i) => {
    const x = (i - (n - 1) / 2) * 0.426
    const q = group(set, x, 0, 0)
    rod(q, color, [0, 0, 0], [0, 1.76, 0], 0.066)
    gem(q, pearl, 0, 1.76, 0, 0.113, 0.241, 0.113)
    halo(q, 0, 1.66, 0, color, 0.81, 2.53, 0.48)
    return q
  })
  const off = m.on === false || m.count === 0
  return {
    draw(t) {
      strands.forEach((o, i) => {
        const j = off ? n - 1 - i : i
        const f = unit((t - j * 0.168 - 0.18) / (coil ? 2.28 : 1.38))
        pulse(o, Math.sin(f * PI))
        o.position.y = (off ? 1 - f : f) * 2.48
        o.position.x =
          (i - (n - 1) / 2) * 0.426 + Math.sin(i * 1.59 + t * 7.23) * 0.351 * (1 - f) * (coil ? 1 : 0.07)
      })
    },
  }
}
function contour({ m, site }) {
  const q = group(site, 0, 2.27, 0)
  const color = amber
  if (!m.shape) box(q, color, 0, 0, 0, 1.53, 0.173, 0.166)
  if (m.shape === 1) jewel(q, '#ff8863', 0, 0, 0, 0.38, 0.716, 0.391)
  if (m.shape === 2)
    for (let j = 0; j < 7; j++)
      rod(q, j % 2 ? amber : pearl, [-0.376 + 0.12 * j, -0.541, -0.092], [0.38 - 0.12 * j, 0.54, 0.16], 0.041)
  if (m.shape === 3) {
    box(q, glass(mint, 0.31, true), 0, 0, 0, 0.81, 0.81, 0.81)
    for (const a of [-0.41, 0.41])
      for (const b of [-0.41, 0.41]) {
        box(q, mint, a, b, 0, 0.043, 0.043, 0.854)
        box(q, mint, a, 0, b, 0.043, 0.854, 0.043)
        box(q, mint, 0, a, b, 0.854, 0.043, 0.043)
      }
  }
  if (m.shape === 4) {
    box(q, ink, 0, -0.16, 0, 1, 0.37, 0.49)
    cyl(q, color, 0, 0.13, 0, 0.27, 0.23)
  }
  many(4, (i) => ring(q, i < m.shape ? mint : pearl, (i - 1.5) * 0.341, -0.734, 0.323, 0.102, 0.023))
  return {
    draw(t) {
      q.rotation.y = 0.37 * Math.sin(2 * t)
      pulse(q, ease(0.31, 0.62, t) * (1 - ease(3.49, 3.97, t)))
    },
  }
}

function panel({ m, site, root, quiet }) {
  const relay = m.cue === 'relay'
  const load = m.fault === 'load'
  const scale = m.room === 319
  if (load || m.fault === 'ring') {
    const q = group(site, 0, scale ? 0.66 : 3.58, scale ? 0 : 0.661)
    if (load) {
      box(q, amber, 0, 0, 0, 2.51, 0.137, 0.372)
      for (const s of [-1, 1]) {
        rod(q, brass, [s, 0, 0], [s, 0.39, 0], 0.04)
        cyl(q, s > 0 ? red : amber, s, 0.41, 0, 0.34, 0.12)
      }
      gem(q, amber, 0, -0.154, 0, 0.185)
    } else {
      orb(q, sky, 0, 0, 0, 0.22)
      ring(q, sky, 0, 0, 0, 0.519, 0.102)
      halo(q, 0, 0, 0, sky, 2.6)
    }
    return {
      draw(t) {
        if (load) {
          q.rotation.z = -0.379 * swell(0.29, 1.79, t) + 0.11 * swell(1.12, 2.32, t)
          pulse(q, ease(0.16, 0.41, t) * (1 - ease(1.84, 2.31, t)))
        } else pulse(q, swell(0.18, 0.716, t) + swell(0.73, 1.49, t))
      },
    }
  }
  const indices = relay ? m.switched : m.lights.flatMap((v, i) => (v ? [] : [i]))
  const hits = indices.map((i) => {
    const x = (i - 1.5) * 0.74
    const c = relay && m.lights[i] ? colors[i] : red
    const q = group(site, x, scale ? 0.89 : 2.32, scale ? 0 : 0.761)
    ring(q, c, 0, 0, 0, 0.314, 0.045)
    glyph(q, i, 0, 0, 0.024, 0.216, c)
    halo(q, 0, 0, 0, c, 1.366, 1.591)
    const sweep = orb(site, c, x, 0, scale ? 0 : -0.268, 0.16)
    return { q, sweep, i }
  })
  return {
    draw(t) {
      hits.forEach(({ q, sweep, i }, j) => {
        const at = (relay ? 0.412 : 0.39) + 0.201 * j
        const k = swell(at - 0.097, at + 1.126, t)
        const u = ease(at - 0.36, at + 0.49, t)
        pulse(q, k * (relay ? 1.083 : 1.26))
        sweep.position.y = 2.34 + 4.78 * (m.lights[i] ? 1 - u : u)
        pulse(sweep, !scale ? 0.216 * swell(0, 1, u) : 0)
      })
    },
  }
}
function threshold({ m, site, root, quiet }) {
  const out = m.cue === 'scatter'
  if (out || m.cue === 'horizon') {
    const rays = many(3, (i) => {
      const x = (i - 1) * 1.281
      const q = ring(site, out ? red : sky, x, 1.63, 0.151, 0.629, 0.073)
      const rod = cyl(site, i === 1 ? amber : sky, 0, 0, 0, 1, 1)
      return { q, rod, x }
    })
    return {
      draw(t) {
        rays.forEach(({ q, rod, x }, i) => {
          const v = unit((t - 0.073 - i * 0.167) / (out ? 1.32 : 2.72))
          const s = swell(0, 1, v)
          pulse(q, 0.629 + s * 0.11)
          const start = vec(x, 1.63, 0.151)
          const end = vec(x * (out ? 1 + v * 2 : 1 - v), 1.63 + v * (3.59 - i * 0.61), 0.151 - v * 2.78)
          streak(rod, start, end, s * 0.043)
        })
      },
    }
  }
  const shaft = m.cue === 'shaft'
  const source = m.room === 352 ? root : site
  const bars = many(12, (i) => {
    const angle = (i * tau) / 12
    const x = 1.19 * Math.sin(angle),
      z = 1.19 * Math.cos(angle)
    return cyl(source, i % 3 ? sky : light, x, 0, z, 0.033, 1)
  })
  const bands = many(4, (i) => ring(source, i % 2 ? sky : pearl, 0, 0, 0, 1.26, 0.043, true))
  const antenna = shaft && m.on ? artifact(source, 116) : null
  return {
    draw(t) {
      const lifting = m.on !== false && m.room !== 352
      for (const [i, o] of bars.entries()) {
        const k = swell(0.21 + i * 0.031, 2.57 + i * 0.054, t)
        o.scale.y = k * (quiet ? 2.4 : 6.19)
        o.position.y = o.scale.y / 2
      }
      for (const [i, o] of bands.entries()) {
        const u = unit((t - 0.12 - i * 0.31) / 2.29)
        o.position.y = 0.16 + (lifting ? u : 1 - u) * 5.21
        pulse(o, swell(0, 1, u))
      }
      if (antenna) {
        antenna.position.y = 1.51 + ease(0.27, 1.69, t) * 2.79
        pulse(antenna, swell(0, 2.76, t))
        antenna.antenna.rotation.z = ease(0.1, 0.56, t) * 0.41
        antenna.antenna.scale.y = 1 + ease(0.28, 0.67, t) * 1.13
      }
    },
  }
}
function projector({ site, m, quiet }) {
  if (m.room !== 333) return {}
  const reels = [-1, 1].map((side) => {
    const q = group(site, side * 0.783, 5.68, 1.381)
    ring(q, brass, 0, 0, 0, 0.666, 0.081)
    orb(q, ink, 0, 0, 0, 0.61, 0.61, 0.059)
    for (let i = 0; i < 3; i++) box(q, amber, 0, 0, 0.083, 0.061, 1.29, 0.04).rotation.z = (i * PI) / 3
    return batch(q, false)
  })
  return {
    draw(t) {
      for (const [i, q] of reels.entries()) {
        q.rotation.z = (i === 0 ? 1 : -1) * (quiet ? 0.8 : 4.11) * t * t * 0.47
        pulse(q, ease(0.05, 0.34, t) * (1 - ease(3.53, 3.8, t)))
      }
    },
  }
}
function lid({ site, m }) {
  const y = m.room === 193 ? 4.39 : 1.86,
    z = m.room === 193 ? 0.681 : 0.72
  const shade = m.charged ? '#ff5739' : amber
  const flares = many(8, (i) => halo(site, 0, 0, 0, i % 2 ? shade : pearl, 1.9))
  return {
    draw(t) {
      flares.forEach((o, i) => {
        const k = swell(0.194 + 0.062 * i, 1.56 + 0.047 * i, t)
        const a = (i * tau) / 8
        o.position.set(Math.sin(a) * 0.69, y + Math.cos(a) * 0.73 + k * 0.47, z + 0.31 * k)
        o.scale.set(0.98 * k, 1.46 * k, 1)
      })
    },
  }
}
export function machinery(ctx) {
  switch (ctx.m.cue) {
    case 'seal':
    case 'seam':
      return gates(ctx)
    case 'flow':
      return flow(ctx)
    case 'lid':
      return lid(ctx)
    case 'projector':
      return projector(ctx)
    case 'discharge':
    case 'pulses':
    case 'link':
    case 'chorus':
    case 'flood':
      return lights(ctx)
    case 'globes':
    case 'circuit':
    case 'clamp':
    case 'resonate':
    case 'granfalloon':
      return laboratory(ctx)
    case 'contour':
      return contour(ctx)
    case 'relay':
    case 'refused':
      return panel(ctx)
    case 'shaft':
    case 'transfer':
    case 'horizon':
    case 'scatter':
      return threshold(ctx)
  }
}
