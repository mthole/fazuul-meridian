import { group, box, orb, ring, gem, brass, PI, tau } from './forms.js'
import { halo, pool, glass } from './atelier.js'
import { spin, letterAt } from './arcade.js'
import { amber, sky, pearl, mint, red, many, vec, ease, swell, pulse, unit } from './stagecraft.js'

// These mechanisms animate only the live transition. The board, the prize,
// the score and the next bounce all belong to the simulation.
function letters({ m, root, quiet }) {
  const board = group(root, -6.19, 3.06, 0)
  board.rotation.y = PI / 2
  const step = 6.4 / m.size
  const lights = m.fresh.map((i) => {
    const q = group(board, (i - (m.size - 1) / 2) * step, 0, 0)
    box(q, pearl, 0, -0.615, 0, step - 0.09, 0.065, 0.05)
    halo(q, 0, 0.01, 0.05, amber, 1.34 * step, 2.32, 0.44)
    return q
  })
  return {
    draw(t) {
      lights.forEach((q, i) => {
        const u = unit((t - letterAt(i)) / 0.683)
        q.position.y = quiet ? 0 : 0.17 * Math.sin(PI * u)
        pulse(q, Math.sin(PI * u))
      })
    },
  }
}
function roulette({ art, m, quiet }) {
  const { angle, end } = spin(m.previous, m.number)
  let model, disc, number, last
  function bind(current) {
    if (model === current.stone.root) return
    model = current.stone.root
    disc = model.getObjectByName('wheelDisc')
    number = model.getObjectByName('wheelNumber')
  }
  bind(art)
  function reset() {
    if (disc) disc.rotation.z = angle(end)
    if (number) number.visible = true
    if (last) {
      last.style.removeProperty('visibility')
      if (last.previousElementSibling)
        last.previousElementSibling.style.transform = 'rotate(' + -angle(end) + 'rad)'
    }
  }
  return {
    draw(t, beat, current) {
      if (current.room.device.number !== m.number) return
      bind(current)
      if (quiet) return reset()
      const theta = angle(t)
      if (disc) disc.rotation.z = theta
      if (number) number.visible = t >= end
      const glass = document.querySelector('#panel .wheel span')
      if (glass) {
        glass.style.transform = 'rotate(' + -theta + 'rad)'
        last = glass.nextElementSibling
        if (last) last.style.visibility = t >= end ? '' : 'hidden'
      }
    },
    reset,
  }
}
function flight({ root, site, courtPoint, m, quiet }) {
  const skid = m.cue === 'glance'
  const pocket = site.localToWorld(vec(0, 1.22, 0.81)).sub(root.position)
  const dots = m.trail.map((i) => {
    const start = vec(...courtPoint(i)),
      q = group(root, ...start.toArray())
    orb(q, skid ? amber : mint, 0, 0, 0, 0.231)
    ring(q, pearl, 0, 0, 0, 0.269, 0.032)
    halo(q, 0, 0, 0.2, amber, 1.67)
    return { start, q }
  })
  return {
    draw(t) {
      dots.forEach(({ start, q }, i) => {
        const u = unit((t - (skid ? 0.346 : 0.15 * i)) / (skid ? 0.76 : 0.83))
        const k = Math.sin(PI * u)
        if (skid) {
          q.position.copy(start)
          q.position.x += (start.x > 0 ? -1 : 1) * k * (quiet ? 0.12 : 1.07)
          q.position.z += 0.673 * k
          q.position.y += Math.sin(2 * PI * u) * 0.274
        } else if (!quiet) q.position.lerpVectors(start, pocket, ease(0, 1, u))
        pulse(q, ease(0, 0.13, u) * (1 - ease(0.61, 1, u)))
        if (!quiet) q.rotation.y = u * PI * 2
      })
    },
  }
}
function winding({ site, root, m, quiet }) {
  const n = m.count - 1
  // Same winding centres and phase as the four ten-turn helices in 342.
  const coil = m.room === 342
  const q = coil
    ? group(root, n >= 2 ? 6.46 : -6.46, 2.58, n % 2 ? 6.91 : -6.91)
    : group(
        site,
        ...{ 341: [(n - 1.5) * 0.56, 1.65, 0], 343: [(n - 1.5) * 0.377, 1.14, 0.975], 345: [0, 2.21, 0.54] }[
          m.room
        ],
      )
  const path = many(coil && !quiet ? 13 : 1, (i) => {
    const g = group(q)
    orb(g, i ? amber : pearl, 0, 0, 0, 0.192)
    if (!i) halo(g, 0, 0, 0.1, amber, 2.97, 2.97, 0.67)
    return g
  })
  return {
    draw(t) {
      path.forEach((g, i) => {
        const u = unit((t - 0.47 - i * 0.017) / 2.87)
        if (coil) {
          const a = 20 * PI * u
          g.position.set(6.42 * (u - 0.5), quiet ? 0 : 2.22 * Math.cos(a), quiet ? 0 : 2.22 * Math.sin(a))
        }
        pulse(g, (1 - 0.057 * i) * swell(0, 1, u) ** 0.52)
      })
    },
  }
}
function converter({ site, m, quiet }) {
  const wall = m.room === 349,
    reel = m.room === 331,
    wet = m.room === 251,
    water = m.room === 284
  const center = group(
    site,
    ...(wall ? [0, 2.39, 0.87] : reel ? [0, 1.84, 1.09] : [0, water ? 1.68 : wet ? 1.84 : 1.967, 0]),
  )
  const c = wall ? amber : reel ? mint : wet ? sky : water ? '#93fff6' : pearl
  const arc = group(center)
  const parts = many(wall ? 3 : reel ? 6 : 16, (i) => {
    if (wall || reel) {
      const q = group(arc)
      q.rotation.z = (tau * i) / (wall ? 3 : 6)
      box(q, i ? brass : pearl, 0, wall ? 0.433 : 0.645, 0, 0.121, 0.245, 0.072)
      return q
    }
    return water
      ? ring(arc, c, 0, 0, 0, 0.165, 0.028)
      : gem(arc, c, 0, 0, 0, 0.084, wet ? 0.342 : 0.108, 0.076)
  })
  if (wall || reel) ring(arc, brass, 0, 0, 0, wall ? 0.429 : 0.65, 0.044)
  const light = halo(center, 0, 0, wall || reel ? 0.19 : 1.39, c, 3.63)
  return {
    draw(t) {
      const h = ease(0.11, 0.65, t) * (1 - ease(1.01, 1.71, t))
      pulse(light, 2.19 * h)
      arc.visible = h > 0.001
      if (wall || reel) {
        arc.rotation.z = quiet ? 0 : (wall ? -tau / 3 : tau * 1.5) * ease(0.434, 1.091, t)
        arc.scale.setScalar(0.65 + 0.35 * h)
        return
      }
      for (const [i, o] of parts.entries()) {
        const u = unit((t - 0.12 - 0.016 * i) / 1.26)
        const a = i * 2.4 + (quiet ? 0 : wet ? u : water ? -u * 2 : u * 5.3)
        const r = wet ? 1.68 : water ? 1.47 : 2.44 - 0.94 * Math.sin(u * PI)
        o.position.set(
          r * Math.cos(a),
          (quiet ? 0.23 : 1) *
            (wet ? 2.8 - u * 4.36 : water ? u * 2.51 - 1.17 : 0.71 * Math.sin(i + tau * u)),
          r * Math.sin(a),
        )
        o.visible = u > 0 && u < 1
        o.scale
          .set(water ? 0.06 : 0.057, wet ? 0.391 : water ? 0.06 : 0.143, water ? 0.06 : 0.05)
          .multiplyScalar(Math.sin(PI * u) * (water ? 2 : 1))
        if (!wet && !water) o.rotation.z = a
      }
    },
  }
}
function blink({ m, site, root, quiet }) {
  const stop = m.cue === 'iris',
    theater = m.room === 332
  if (stop && theater) {
    const q = group(root, 0, 5.533, -10.81)
    const glow = halo(q, 0, 0, 0, pearl, 8, 4, 0.33)
    const edge = ring(q, amber, 0, 0, 0, 1, 0.016)
    const blades = many(10, (i) => {
      const a = group(q)
      a.rotation.z = (i * tau) / 10
      return box(a, glass('#141123', 0.63), 0, 0, 0, 3.1, 2.2, 0.012)
    })
    return {
      draw(t) {
        const u = ease(0.03, 0.88, t)
        pulse(glow, 6.1 * (1 - u))
        pulse(edge, 2.776 * (1 - u))
        for (const o of blades) {
          o.position.y = 3.96 - 3.1 * u
          o.scale.y = 2.2 * (1 - ease(0.68, 1.25, t))
        }
        if (!quiet) q.rotation.z = 0.67 * u
        return { light: 0.5 + 0.5 * ease(0.33, 1.63, t) }
      },
    }
  }
  const west = m.room === 333 && m.cue !== 'refund'
  const point = west
    ? group(root, -9.78, 0.19, 0)
    : group(
        site,
        ...{
          misfit: [0, 2.65, 0],
          latch: [0.91, 1.59, 1.12],
          refund: [0, 2.77, 1.73],
          radio: m.room === 345 ? [0, 2.21, 0.724] : m.room === 321 ? [0, 2.17, 0.65] : [0, 2.13, 1.14],
        }[m.cue],
      )
  const color = west ? pearl : m.cue === 'radio' ? mint : m.cue === 'latch' ? amber : red
  const spot = halo(point, 0, 0, 0.062, color, 2.56, 1.85, 0.54)
  const spill = west ? pool(point, 0, 0, 0, amber, 4.34, 3.74, 0.39) : null
  const rim = ring(point, color, 0, 0, 0, 1, 0.043, m.cue === 'misfit')
  return {
    draw(t) {
      const k = west
        ? stop
          ? 1 - ease(0.08, 1.05, t)
          : 0.65 + 0.23 * Math.sin(t * 4.53)
        : swell(m.cue === 'misfit' ? 0.51 : 0.031, 1.25, t)
      spot.scale.set(2.63 * k, 1.87 * k, 1)
      if (west) spill.scale.set(3.98 * k, 4.34 * k, 1)
      pulse(rim, west ? 0 : m.cue === 'misfit' ? 1.04 * k : (m.cue === 'radio' ? 0.68 : 0.35) * k)
    },
  }
}
export function detail(ctx) {
  switch (ctx.m.cue) {
    case 'letters':
      return letters(ctx)
    case 'roulette':
      return roulette(ctx)
    case 'glance':
    case 'clearcourt':
      return flight(ctx)
    case 'winding':
      return winding(ctx)
    case 'granfalloon':
    case 'converter':
      return converter(ctx)
    case 'radio':
    case 'iris':
    case 'reel':
    case 'latch':
    case 'misfit':
    case 'refund':
      return blink(ctx)
  }
}
