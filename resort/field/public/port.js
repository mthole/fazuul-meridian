import { group, box, orb, cyl, gem, ring, rod, jewel, seeded, PI, tau, batch } from './forms.js'
import { ease, envelope } from './acting.js'

// The port seen from the X. All movement, including the final drop, stays
// inside the miniature. Its rim and the actual walking camera stay level.
const ink = '#0e1631',
  dusk = '#262451',
  deep = '#30396a',
  dim = '#495984',
  cyan = '#74eee7',
  shell = '#fff0c6',
  amber = '#ffbe61',
  vermilion = '#f1664e',
  hull = '#498b99',
  plum = '#9b506b'
function horizon(root) {
  const world = group(root, 0, 0, -0.272)
  const rnd = seeded(77)
  // A ringed sun is partly occluded by the berth towers.
  const star = group(world, -0.31, 0.301, 0)
  orb(star, '#ffcd6d', 0, 0, 0, 0.318, 0.318, 0.014)
  orb(star, '#ffeeac', -0.016, 0.022, 0.009, 0.281, 0.281, 0.012)
  const halo = ring(star, shell, 0, 0, 0.018, 0.394, 0.008)
  halo.rotation.set(1.29, -0.31, -0.03)
  for (let i = 0; i < 14; i++) {
    const x = -0.78 + i * 0.121,
      h = 0.105 + rnd() * 0.179
    box(world, plum, x, h * 0.5 - 0.114, 0.038, 0.124, h, 0.045)
    box(world, vermilion, x - 0.034, h - 0.124, 0.064, 0.042, 0.027, 0.024)
  }
  for (const [x, h, w] of [
    [-0.704, 0.3, 0.098],
    [-0.569, 0.491, 0.13],
    [-0.43, 0.39, 0.091],
    [-0.286, 0.272, 0.123],
    [-0.146, 0.399, 0.098],
    [0.002, 0.625, 0.123],
    [0.135, 0.387, 0.102],
  ]) {
    const t = group(world, x, -0.128, 0.093)
    cyl(t, dusk, 0, h * 0.4, 0, w * 0.58, h * 0.8, w * 0.364, 8)
    cyl(t, ink, 0, h * 0.85, 0, w * 0.635, 0.065, w * 0.42, 8)
    orb(t, hull, 0, h * 0.85 + 0.039, 0, w * 0.39, 0.057, w * 0.39)
    box(t, amber, 0, h * 0.85 + 0.021, 0.044, w * 1.18, 0.01, 0.021)
    box(t, shell, -w * 0.203, h * 0.43, 0.042, 0.01, h * 0.59, 0.012)
    rod(t, ink, [0, h * 0.85 + 0.062, 0], [0, h + 0.114, 0], 0.009, 0.004)
    orb(t, cyan, 0, h + 0.12, 0, 0.012)
    for (let j = 0; j < 5; j++)
      box(t, rnd() > 0.28 ? amber : cyan, 0.006, 0.065 + j * h * 0.116, 0.051, w * 0.29, 0.014, 0.015)
  }
  // The line of ocean berths narrows toward the eastern skyline.
  for (let i = 0; i < 4; i++) {
    const s = 1 - i * 0.157
    const t = group(world, 0.249 + i * (0.196 - i * 0.011), -0.156 + 0.049 * i, 0.119 - 0.012 * i)
    t.scale.setScalar(s)
    cyl(t, deep, 0, 0.159, 0, 0.084, 0.34, 0.072, 10)
    orb(t, shell, 0, 0.314, 0.005, 0.072, 0.166, 0.068)
    box(t, hull, 0, 0.246, 0.071, 0.152, 0.061, 0.024)
    box(t, cyan, 0, 0.239, 0.085, 0.136, 0.013, 0.009)
    for (const side of [-1, 1]) {
      rod(t, ink, [side * 0.071, 0.113, 0], [side * 0.107, 0.021, 0], 0.024, 0.038)
      box(t, amber, side * 0.083, 0.036, 0.028, 0.046, 0.028, 0.038)
    }
    box(t, dim, 0, -0.027, 0, 0.259, 0.049, 0.171)
    box(t, cyan, 0, -0.009, 0.087, 0.19, 0.013, 0.009)
  }
  batch(world, false)
  return world
}
function pad(root) {
  const deck = group(root, 0, -0.414, -0.02)
  // A foreshortened ledge with the same white X as the jungle platform.
  const ledge = group(deck)
  ledge.rotation.x = 0.381
  cyl(ledge, ink, 0, -0.104, 0, 0.544, 0.167, 0.724, 12)
  cyl(ledge, hull, 0, -0.025, 0, 0.717, 0.038, 0.738, 12)
  cyl(ledge, deep, 0, 0, 0, 0.705, 0.036, 0.705, 12)
  ring(ledge, cyan, 0, 0.028, 0, 0.656, 0.01, true)
  for (const s of [-1, 1]) box(ledge, shell, 0, 0.028, 0, 0.058, 0.019, 0.731).rotation.y = 0.785 * s
  for (let j = 0; j < 12; j++) {
    const a = ((j + 0.5) * tau) / 12
    box(ledge, amber, 0.691 * Math.sin(a), 0.018, 0.691 * Math.cos(a), 0.061, 0.026, 0.034).rotation.y = a
  }
  for (let j = -3; j <= 3; j++)
    box(ledge, j === 0 ? cyan : amber, j * 0.102, -0.086, 0.614, 0.054, 0.026, 0.027)
  batch(deck, false)
  return deck
}
function lane(root, i) {
  const o = group(root)
  orb(o, i === 0 ? shell : amber, 0, 0, 0, 0.092, 0.024, 0.031)
  orb(o, deep, 0, 0.019, 0, 0.042, 0.024, 0.021)
  box(o, ink, 0, -0.008, 0.027, 0.121, 0.009, 0.014)
  box(o, cyan, -0.137, 0, 0, 0.107, 0.01, 0.01)
  batch(o, false)
  return (t) => {
    const u = (t / (i === 1 ? 3.63 : 5.82) + i * 0.319) % 1
    const d = i === 1 ? -1 : 1
    o.position.set((2 * u - 1) * 0.686 * d, 0.368 + i * 0.126 + 0.103 * Math.sin(u * PI + i), -0.098)
    o.rotation.z = 0.168 * Math.cos(u * PI + i) * d
    const s = envelope(u, 0.12, 0.87) * (i === 1 ? 1 : 0.63)
    o.scale.set(s * d, s, s)
  }
}

function courier(root) {
  const craft = group(root)
  craft.name = 'Inbound courier'
  const cabin = group(craft)
  // Swept fins, cutout door, separate landing shoes and hot thrusters.
  for (const s of [-1, 1]) {
    gem(cabin, vermilion, 0.175, -0.011, s * 0.142, 0.19, 0.034, 0.139)
    gem(cabin, shell, 0.189, 0.096, s * 0.112, 0.067, 0.137, 0.034).rotation.z = -0.56
    rod(cabin, ink, [0.141 * s, -0.037, 0], [0.19 * s, -0.145, 0.045], 0.016, 0.019)
    box(cabin, amber, 0.19 * s, -0.148, 0.056, 0.091, 0.025, 0.061)
  }
  orb(cabin, shell, -0.013, 0.02, 0, 0.335, 0.132, 0.162)
  orb(cabin, vermilion, -0.01, -0.046, 0, 0.315, 0.082, 0.15)
  orb(cabin, ink, -0.175, 0.106, 0.028, 0.122, 0.094, 0.099)
  orb(cabin, cyan, -0.192, 0.134, 0.061, 0.098, 0.055, 0.083)
  orb(cabin, shell, -0.232, 0.154, 0.104, 0.033, 0.013, 0.021)
  box(cabin, ink, 0.003, -0.012, 0.144, 0.17, 0.212, 0.052)
  box(cabin, amber, 0.003, 0.096, 0.167, 0.176, 0.018, 0.024)
  for (let j = 0; j < 3; j++) orb(cabin, hull, 0.121 + 0.051 * j, 0.037, 0.143, 0.02)
  batch(cabin, false)
  const jets = [-1, 1].map((s) => gem(craft, cyan, 0.196 * s, -0.142, -0.02, 0.033, 0.131, 0.044))
  const doors = [-1, 1].map((s) => {
    const leaf = group(craft)
    box(leaf, shell, 0, 0, 0, 0.084, 0.198, 0.026)
    box(leaf, hull, 0, 0.007, 0.015, 0.079, 0.032, 0.012)
    box(leaf, vermilion, 0, -0.071, 0.016, 0.081, 0.019, 0.016)
    batch(leaf, false)
    return leaf
  })
  const stair = box(craft, amber, 0, -0.127, 0.216, 0.143, 0.022, 0.169)
  stair.rotation.x = 0.37
  const shadow = orb(root, ink, 0.176, -0.447, 0.061, 0.29, 0.026, 0.176)
  return (t, quiet) => {
    const landing = ease(1.17, 3.73, t)
    const bounce = envelope(ease(3.6, 4.17, t), 0.36, 0.4)
    const show = quiet ? 1 : ease(1.04, 1.66, t)
    craft.position.set(
      0.568 - 0.392 * landing,
      0.634 - 0.904 * landing - 0.025 * bounce,
      -0.128 + 0.197 * landing,
    )
    craft.scale.setScalar(show * (0.18 + 0.98 * landing))
    craft.rotation.z = (1 - landing) * 0.96
    shadow.scale.set(0.329 * landing, 0.027 * landing, 0.169 * landing)
    const open = ease(4.09, 4.86, t)
    doors.forEach((leaf, i) => leaf.position.set((i ? 1 : -1) * (0.042 + 0.086 * open), -0.011, 0.19))
    stair.visible = open > 0.42
    stair.scale.z = 0.176 * open
    for (const jet of jets) {
      jet.visible = landing < 1
      jet.scale.y = (0.16 + 0.045 * Math.sin(t * 52)) * (1 - ease(3.04, 3.73, t))
    }
  }
}
function visitor(root) {
  const alien = group(root)
  alien.name = 'Five arms'
  const mask = group(alien, 0, 0.145, 0)
  orb(mask, ink, 0, 0, 0, 0.105, 0.108, 0.078)
  orb(mask, cyan, 0, 0.014, 0.014, 0.098, 0.093, 0.074)
  orb(mask, ink, -0.021, 0.007, 0.069, 0.071, 0.045, 0.031)
  orb(mask, amber, -0.029, 0.008, 0.096, 0.039, 0.029, 0.016)
  orb(mask, shell, -0.041, 0.019, 0.107, 0.018, 0.014, 0.006)
  ring(mask, shell, 0, -0.064, 0, 0.074, 0.011, true)
  batch(mask, false)
  const arms = Array.from({ length: 5 }, (_, i) => {
    const q = group(alien, 0, 0.089, 0)
    const bend = (i - 2) * 0.038
    rod(q, cyan, [0, 0, 0], [bend, -0.069, 0], 0.021, 0.015)
    const tip = group(q, bend, -0.069, 0)
    rod(tip, i % 2 ? shell : cyan, [0, 0, 0], [bend - 0.013, -0.041, 0.039], 0.015, 0.008)
    orb(tip, shell, bend - 0.013, -0.041, 0.039, 0.013)
    return [q, tip]
  })
  return (t, quiet) => {
    const step = ease(4.74, 5.81, t),
      walk = ease(5.71, 8.34, t)
    const appear = quiet ? 1 : step * (1 - ease(8.05, 8.48, t))
    alien.visible = appear > 0
    alien.position.set(
      0.172 - 0.209 * step - 0.448 * walk,
      -0.383 - 0.113 * step + 0.33 * walk,
      0.316 + 0.161 * step - 0.454 * walk,
    )
    alien.scale.setScalar(appear * (0.8 + 0.77 * step - 0.72 * walk))
    const rhythm = quiet ? 0 : t * 7.6
    mask.rotation.z = -0.16 + 0.12 * Math.sin(rhythm)
    mask.position.y = 0.142 + 0.016 * Math.cos(rhythm)
    arms.forEach(([leg, tip], i) => {
      leg.rotation.z = (i - 2) * 0.226 + 0.24 * Math.sin(rhythm + i * 1.9)
      tip.rotation.z = -0.33 * Math.cos(rhythm + i * 1.9)
      leg.scale.y = 0.88 + 0.14 * Math.sin(rhythm + i)
    })
  }
}

function tables(root) {
  const slab = group(root)
  slab.name = 'Inscribed wall'
  const rim = group(slab)
  box(rim, ink, 0, 0, 0, 1.37, 0.74, 0.082)
  box(rim, hull, 0, 0, 0.043, 1.33, 0.692, 0.021)
  box(rim, dusk, 0, 0, 0.06, 1.286, 0.62, 0.021)
  for (const side of [-1, 1]) {
    box(rim, amber, 0, side * 0.348, 0.071, 1.24, 0.015, 0.017)
    for (const j of [-1, 1]) jewel(rim, shell, side * 0.644, j * 0.312, 0.07, 0.021)
  }
  // Three groups of four partially illuminated numeral cells, then a
  // wedge inscription. The guest never resolves a readable address.
  const rows = []
  for (let r = 0; r < 3; r++) {
    const y = (1 - r) * 0.184
    const cells = group(slab, 0, y, 0.081)
    for (let col = 0; col < 3; col++) {
      const start = -0.56 + 0.336 * col
      box(rim, deep, start + 0.101, y, 0.074, 0.307, 0.146, 0.013)
      for (let i = 0; i < 4; i++) {
        const x = start + i * 0.068
        box(cells, ink, x, 0, 0, 0.054, 0.119, 0.013)
        // Only fragments of each glyph survive. Avoid even a repeated
        // placeholder number that looks like a valid set of coordinates.
        const n = (r * 7 + col * 3 + i * 5) % 11
        const side = n % 2 ? 1 : -1
        const y = n % 3 === 0 ? 0 : side * 0.047
        box(cells, dim, x, 0, 0.013, 0.041, 0.104, 0.007)
        box(cells, ink, x, 0, 0.018, 0.031, 0.086, 0.006)
        box(cells, cyan, x, y, 0.022, 0.042, 0.013, 0.008)
        box(cells, cyan, x + 0.017 * side, (n % 4 < 2 ? -1 : 1) * 0.023, 0.022, 0.012, 0.043, 0.008)
        if (n % 3) jewel(cells, shell, x - 0.01 * side, -0.42 * y, 0.022, 0.01)
      }
    }
    for (let j = 0; j < 5; j++) {
      const a = group(cells, 0.417 + 0.042 * j, 0.024 * Math.cos(r + j), 0.015)
      a.rotation.z = (j + r) % 2 ? 0.49 : -0.52
      cyl(a, amber, 0, 0, 0, 0.005, 0.091, 0.023, 3)
    }
    batch(cells, false)
    rows.push(cells)
  }
  batch(rim, false)
  return (t, quiet) => {
    const up = quiet ? 1 : ease(8.02, 9.43, t)
    const fall = quiet ? 0 : ease(12.04, 13.24, t)
    slab.visible = up > 0 && fall < 1
    slab.position.set(
      quiet ? 0 : 0.172 * (1 - up),
      quiet ? -0.582 : -0.29 * (1 - up) + fall * 0.51,
      quiet ? 0.84 : 0.29 + 0.2 * up,
    )
    slab.rotation.set(0.343 * fall, -0.57 * (1 - up), 0.13 * fall)
    slab.scale.setScalar(quiet ? 0.55 : (0.02 + 1.134 * up) * (1 - fall))
    rows.forEach((row, i) => (row.scale.y = quiet ? 1 : ease(8.782 + i * 0.411, 9.24 + i * 0.411, t)))
  }
}
export function port(lens) {
  const world = group(lens, 0, 0, -0.12)
  // Compress the distance between the berths and foreground passenger
  // so the whole model fits within the lens.
  world.scale.z = 0.5
  const city = horizon(world),
    deck = pad(world)
  const flying = [0, 1, 2].map((i) => lane(world, i))
  const land = courier(world),
    walk = visitor(world),
    inspect = tables(world)
  const streaks = Array.from({ length: 17 }, (_, i) => {
    const a = (tau * i) / 17
    const q = box(
      world,
      i % 3 ? cyan : amber,
      Math.sin(a) * 0.704,
      Math.cos(a) * 0.704,
      0.56,
      0.008,
      0.19,
      0.009,
    )
    q.rotation.z = -a
    return q
  })
  return (_, seconds, quiet) => {
    const t = quiet ? 6.962 : seconds
    const lift = quiet ? 0 : envelope(ease(12.11, 14.24, t), 0.53, 0.59)
    const close = quiet ? 0 : envelope(ease(7.98, 13.41, t), 0.15, 0.876)
    deck.position.y = -0.414 + 0.338 * lift
    city.position.y = 0.176 * lift
    for (const lane of flying) lane(t)
    land(t, quiet)
    walk(t, quiet)
    inspect(t, quiet)
    streaks.forEach((q, i) => {
      const wave = lift * (0.63 + 0.34 * Math.sin(i + t * 6))
      q.visible = wave > 0.012
      q.scale.y = 0.42 * wave
    })
    world.scale.x = world.scale.y = 0.972 - 0.128 * close - 0.129 * lift
  }
}
