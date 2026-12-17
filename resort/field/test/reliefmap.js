// Shaded relief from the exact surface used by the 3D renderer. Coast rings
// come from a two-pass distance transform, so inlets and small islands survive.
import { island } from './island.js'
import { width, minX, minZ, sea, pitch, clamp, blend, noise, ramp } from './terrain.js'
const colors = {
  port: [151, 159, 105],
  dawn: [205, 123, 70],
  high: [125, 151, 154],
  glass: [77, 172, 148],
  veil: [120, 107, 145],
  rust: [171, 113, 75],
  crown: [49, 135, 99],
  wall: [112, 162, 85],
  coast: [211, 149, 84],
  salt: [204, 120, 108],
}
let paper
export function reliefMap() {
  if (paper) return paper
  const { heights: h, strata, keys, street, civic, verdure } = island
  const N = width,
    area = N * N
  const card = document.createElement('canvas')
  card.width = card.height = N
  const ctx = card.getContext('2d', { alpha: false })
  const pixels = ctx.createImageData(N, N)
  const rgba = pixels.data,
    shore = new Float32Array(area)
  for (let i = 0; i < area; i++) shore[i] = h[i] < sea ? 500 : 0
  for (const sign of [1, -1]) {
    const u = sign * N
    for (let t = N + 1; t < area - N - 1; t++) {
      const i = sign > 0 ? t : area - 1 - t
      if (shore[i] === 0) continue
      shore[i] = Math.min(
        shore[i],
        shore[i - sign] + 1,
        shore[i - u] + 1,
        shore[i - u - sign] + 1.414,
        shore[i - u + sign] + 1.414,
      )
    }
  }
  const terrain = keys.map((k) => colors[k])
  let seed = 5321
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const k = j * N + i,
        y = h[k],
        x = minX + i * pitch,
        z = minZ + j * pitch
      const grain = random() - 0.5
      let r, g, b
      if (y < sea) {
        const dist = shore[k]
        const coastal = 1 - ramp(0, 45, dist)
        const deep = 1 - ramp(12, 190, dist)
        const white = 1 - ramp(0, 2.4, dist)
        const crest = (dist % 9 < 0.92 ? 1 : 0) * clamp((61 - dist) / 40)
        const rays = 9 * noise(x / 72, z / 23) + 6 * grain
        r = 12 + deep * 4 + coastal * 15 + white * 157 + rays * 0.55 + crest * 19
        g = 42 + deep * 27 + coastal * 81 + white * 70 + rays + crest * 24
        b = 56 + deep * 22 + coastal * 67 + white * 48 + rays + crest * 21
      } else {
        const shade = (h[k - 1] + h[k - N] - h[k + 1] - h[k + N]) / (pitch * 2.55)
        const slope = clamp(shade, -0.7, 0.6)
        const foliage = verdure[k]
        const hill = ramp(6, 32, y)
        const coast = 1 - ramp(0, 2.9, y - sea)
        const rock = ramp(0.2, 0.9, Math.abs(shade))
        const contour = y > 1 && y % 4 < 0.24 ? 1 : 0
        const path = street[k],
          town = 1 - ramp(6, 20, civic[k])
        const base = terrain[strata[k]]
        const lift = 1.04 + slope * 0.59 + (0.57 - foliage) * 0.45 + grain * 0.103 - contour * 0.1
        const ink = (v, snow, sand, tile) =>
          blend(
            blend(blend(v * lift, snow, 0.46 * hill + rock * 0.23), tile, town * 0.8),
            sand,
            clamp(coast * 0.9 + path * 0.41),
          )
        r = ink(base[0], 210, 250, 184)
        g = ink(base[1], 224, 212, 151)
        b = ink(base[2], 206, 144, 98)
      }
      rgba[k * 4] = r
      rgba[k * 4 + 1] = g
      rgba[k * 4 + 2] = b
      rgba[k * 4 + 3] = 255
    }
  ctx.putImageData(pixels, 0, 0)
  // Engraved details, wavelets, groves, and outcrop hatching.
  ctx.lineCap = 'round'
  for (let i = 0; i < 49000; i++) {
    const u = 3 + random() * (N - 6),
      v = 3 + random() * (N - 6)
    const k = Math.floor(u) + N * Math.floor(v)
    if (h[k] < sea) {
      if (i % 16 || shore[k] < 4) continue
      const a = 1 + random() * 6
      ctx.strokeStyle = random() > 0.35 ? '#71d2c625' : '#8fe4df52'
      ctx.lineWidth = random() * 0.85 + 0.32
      ctx.beginPath()
      ctx.moveTo(u, v)
      ctx.quadraticCurveTo(u + a * 0.5, v - 0.76, u + a, v)
      ctx.stroke()
    } else if (civic[k] > 9 && street[k] < 0.2) {
      const a = 1 + random() * 1.75
      const crag = h[k] > 10 && random() > 0.45
      ctx.beginPath()
      ctx.moveTo(u - a, v + 0.4)
      if (crag) ctx.lineTo(u, v - 1.5 * a)
      else ctx.quadraticCurveTo(u, v - a * 1.4, u + a, v)
      if (crag) ctx.lineTo(u + a, v + 0.4)
      ctx.strokeStyle = crag ? '#08283675' : '#0626235c'
      ctx.lineWidth = 0.94
      ctx.stroke()
      ctx.strokeStyle = '#fae2a759'
      ctx.lineWidth = 0.64
      ctx.beginPath()
      ctx.moveTo(u - a, v - 0.5)
      ctx.lineTo(u - 0.23, v - a * (crag ? 1.6 : 0.93))
      ctx.stroke()
    }
  }
  return (paper = card)
}
