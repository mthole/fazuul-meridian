// A local light skims the marks the player chose to read. The server
// supplies the original lines separately. The stage never receives a
// translation, a coordinate, a solution or another player's notes.
import { group, box, ring, rod, PI, tau } from './forms.js'
import { glass, halo, pool } from './atelier.js'
import { amber, mint, pearl, sky, many, ease, swell, pulse, unit } from './stagecraft.js'
import { cases, starColors, starPoints } from './fixtures.js'

function shine(parent, x, y, z, c, size = 1) {
  const q = group(parent, x, y, z)
  const o = group(q)
  halo(o, 0, 0, 0.018, c, 1.63 * size, 1.41 * size, 0.51)
  for (const a of [0, PI / 2]) box(o, pearl, 0, 0, 0.046, 0.018 * size, 0.51 * size, 0.014).rotation.z = a
  return (f) => {
    pulse(o, f)
    return q
  }
}
function monolith({ site, m, quiet }) {
  const bare = m.room === 48
  const face = group(site, 0, bare ? 1.19 : 1.92, 0)
  face.rotation.z = m.room === 218 ? 0 : m.room % 2 ? -0.311 : 0.397
  if (bare) face.scale.set(0.78, 0.71, 0.706)
  const marks = many(4, (i) => {
    const line = group(face, 0, 1.4 - i * 0.692, 0.552)
    line.rotation.z = 0.71 * (i % 2 === 0 ? 1 : -1)
    return shine(line, 0, 0, 0, i % 2 ? mint : pearl, 1.12)
  })
  return (t) =>
    marks.forEach((stamp, i) => {
      const u = unit((t - 0.477 * i - 0.19) / 0.793)
      stamp(Math.sin(PI * u)).position.x = quiet ? 0 : 0.73 * (u - 0.5)
    })
}
function wreck({ site, m, quiet }) {
  const runes = m.room === 262
  const hull = group(site, 0, 0.571, 0)
  hull.rotation.set(runes ? 0.492 : 0.596, 0, runes ? -0.247 : 0.141)
  const labels = many(runes ? 5 : 12, (i) => {
    const q = group(hull)
    q.rotation.y = ((i - (runes ? 2 : 5)) * PI) / 6
    const panel = group(q, 0, 0.411, 2.015)
    panel.rotation.x = -1.128
    return shine(panel, 0, 0, 0.13, runes ? pearl : '#ff856e', 0.96)
  })
  return (t) =>
    labels.forEach((tag, i) => {
      const u = unit((t - 0.09 - (2.035 * i) / labels.length) / 0.897)
      tag(Math.sin(u * PI)).position.x = quiet ? 0 : 0.879 * (u - 0.5)
    })
}
function sculpture({ root, quiet }) {
  const arc = group(root, 0, 3.88, 0)
  const trail = many(5, (i) => {
    const w = group(arc)
    w.rotation.y = (i * tau) / 5
    return [w, shine(w, 0, 0, 0, [sky, '#ff826c', '#ffd256', '#c384f5', mint][i], 1.8)]
  })
  return (t, clock) => {
    arc.rotation.y = 0.54 * clock
    arc.position.y = 3.88 + 0.48 * Math.sin(clock * 0.746)
    trail.forEach(([o, shine], i) => {
      o.rotation.z = 0.36 * Math.sin(clock * 0.86 + i * 2.22)
      o.rotation.x = 0.51 * Math.cos(clock * 0.97 + i)
      const u = ease(0.145 + 0.186 * i, 2.219 + 0.186 * i, t)
      const a = quiet ? (i * tau) / 5 : u * tau
      shine(Math.sin(PI * u)).position.set(Math.cos(a) * 3.07, Math.sin(a) * 1.29, Math.sin(a) * 0.658)
    })
  }
}
function closeLook(ctx) {
  const { m, site, root, quiet, art, actor } = ctx
  switch (m.room) {
    case 7: {
      // The three marks are part of the world wall in wonders.js.
      const panels = [-2.91, 0, 2.91].map((x) => shine(root, x, 4.03 - root.position.y, -8.897, amber, 2))
      return (t) =>
        panels.forEach((shine, i) => {
          const u = unit((t - 0.714 * i - 0.127) / 1.054)
          shine(Math.sin(PI * u)).position.y = 4.03 - root.position.y + (quiet ? 0 : 1.677 * (0.5 - u))
        })
    }
    case 24:
    case 294: {
      const map = m.room === 294,
        y = map ? 2.417 : 3.12,
        z = map ? 0.215 : 0.29
      const ray = group(site, 0, y, z)
      box(ray, glass(map ? pearl : amber, 0.34, true), 0, 0, 0, 0.068, map ? 2.31 : 0.82, 0.018).rotation.z =
        -0.24
      halo(ray, 0, 0, 0, pearl, 1.44, map ? 3.41 : 1.43, 0.42)
      const mark = map && shine(site, -0.285, 2.615, 0.204, '#ff6036', 1.1)
      return (t) => {
        const u = ease(0.091, 2.173, t)
        pulse(ray, Math.sin(PI * u))
        ray.position.x = (quiet ? 0.63 : map ? 3.23 : 5.37) * (u - 0.5)
        if (map) mark(swell(0.884, 2.658, t))
      }
    }
    case 86: {
      // A featureless, polished surface. No extra seams or symbols.
      const soft = halo(site, -0.13, 1.12, 0.528, '#baffb5', 0.62, 1.23, 0.32)
      return (t) => soft.scale.set(0.612 * swell(0.042, 2.31, t), 1.29, 1)
    }
    case 152: {
      const stalks = many(3, (i) => art.stone.root.getObjectByName('stalk' + i))
      return (t) =>
        stalks.forEach((q, i) => {
          if (q)
            q.rotation.z =
              (quiet ? 0.039 : 0.148) * swell(0.094 + i * 0.48, 1.41 + i * 0.48, t) * (i === 1 ? 1 : -1)
        })
    }
    case 172: {
      const slab = group(site)
      slab.rotation.y = -PI / 4
      const ray = group(slab)
      rod(ray, glass(amber, 0.146, true), [0, 2.295, -2.343], [-1.29, 7.123, -3.14], 0.509, 0.143, 12)
      const glint = shine(slab, 0, 2.39, -2.32, pearl, 1.23)
      return (t) => {
        const u = ease(0.041, 2.49, t)
        ray.visible = u > 0 && u < 1
        ray.scale.x = Math.sin(PI * u)
        glint(Math.sin(PI * u)).position.z = quiet ? -2.31 : -1.63 - u * 1.03
      }
    }
    case 202:
    case 262:
      return wreck(ctx)
    case 319: {
      const r = ring(site, mint, 0, 0.131, 0, 1.1, 0.061, true)
      const z = pool(site, 0, 0.143, 0, sky, 3, 3, 0.48)
      return (t) => {
        const f = swell(0.05, 2.11, t)
        pulse(z, 3.44 * f)
        pulse(
          r,
          ease(0.034, 0.347, t) *
            (1 - ease(0.972, 1.43, t)) *
            (quiet ? 1.11 : 1.442 - 0.514 * ease(0, 0.873, t)),
        )
      }
    }
    case 295: {
      const lights = cases.map(([x, z]) => shine(root, x, 2.428, z + 1.119, sky, 1.3))
      return (t) =>
        lights.forEach((f, i) => {
          const u = unit((t - 0.289 * i) / 1.313)
          f(Math.sin(u * PI)).position.x = cases[i][0] + (quiet ? 0 : (u - 0.5) * 1.76)
        })
    }
    case 296: {
      const q = group(root, 0, 11.14 - root.position.y, 0)
      const track = many(8, (i) => shine(q, 0, 0, 0, i === 0 ? amber : sky, 0.91))
      return (t) =>
        track.forEach((f, i) => {
          const u = ease(0.054 * i, 2.82 + 0.054 * i, t)
          const a = (quiet ? 0.08 : 1.872) * (u - 0.5)
          f((1 - i * 0.087) * Math.sin(u * PI)).position.set(
            7.712 * Math.sin(a),
            -7.712 * Math.cos(a) * 0.935,
            -7.712 * Math.cos(a) * 0.355,
          )
        })
    }
    case 314: {
      const tufts = many(21, (i) => box(root, i % 2 ? 0xce7788 : 0x843b58, 0, 0, 0, 0.016, 0.137, 0.026))
      return (t) =>
        tufts.forEach((o, i) => {
          const f = swell(0.035 * i, 1.51 + 0.035 * i, t)
          o.position.copy(actor.root.position).sub(root.position)
          o.position.x += 0.353 * Math.sin(i * 2.4)
          o.position.z += 0.48 * Math.cos(i * 2.4)
          o.position.y += 0.055
          o.scale.y = f * 0.168
          o.rotation.z = (quiet ? 0.2 : 0.694) * f
        })
    }
    case 315: {
      const marks = starPoints.map(([x, y, z], i) => shine(root, x, y, z + 0.161, starColors[i], 2.441))
      return (t) =>
        marks.forEach((f, i) => {
          const o = f(swell(0.084 + i * 0.724, 1.414 + i * 0.724, t))
          o.position.x =
            starPoints[i][0] + (quiet ? 0 : (actor.root.position.x - root.position.x) * 0.019 * i)
        })
    }
    case 317: {
      const channels = many(10, (i) =>
        shine(root, (i < 5 ? -1 : 1) * 4.372, 1.85, -6.28 + ((i % 5) - 2) * 0.936, sky, 1.48),
      )
      return (t) => channels.forEach((f, i) => f(swell(i * 0.173, i * 0.173 + 0.693, t)))
    }
    case 329:
      return sculpture(ctx)
    case 337: {
      const school = art.stone.root.getObjectByName('school')
      return (t) => {
        if (school) school.userData.gather = swell(0.023, 2.714, t) * (quiet ? 0.25 : 1)
      }
    }
    case 338: {
      const stripe = box(root, glass('#caffbd', 0.29, true), 0, 0.147, 0, 0.166, 0.013, 6.71)
      return (t, now) => {
        stripe.position.x = 2.77 * Math.sin(now * 1.531)
        stripe.scale.x = 0.612 * swell(0.213, 2.357, t)
      }
    }
    default:
      return monolith(ctx)
  }
}
export function reading(ctx) {
  const draw = closeLook(ctx)
  return {
    draw(t, beat, art, actor, clock) {
      draw(t, clock)
    },
    reset() {
      draw(5, 0)
    },
  }
}
