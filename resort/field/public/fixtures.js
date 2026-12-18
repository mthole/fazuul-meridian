// One placement, shared by the renderer, the tap ray, the walking solver and
// the camera. +Z is the front of a prop. Turning it toward the middle lets
// it be read from the walkway, even when there are two guests on either side.
function at(x, z, top = 3.4, r = 1.6, yaw = Math.atan2(-x, -z), base = 0) {
  return { x, z, top, r, yaw, base }
}
const freestanding = at(3.65, -3.4)
const placements = {
  7: at(0, -9.1, 5.18, 1.76, 0, 2.09),
  24: at(0, 9.45, 4.1, 1.31, Math.PI, 1.74),
  48: at(3.45, -4, 2.84),
  68: at(3.68, -3.78, 2.08),
  77: at(3.08, -3.44, 1.24, 1.7),
  86: at(3.75, -3.9, 2.12),
  104: at(4.46, -4.9, 5.65, 1.77),
  109: at(4.46, -4.9, 5.65, 1.77),
  113: at(4.46, -4.9, 5.65, 1.77),
  116: at(4.46, -4.9, 5.65, 1.77),
  108: at(3.87, -4.15, 4.35),
  137: at(2.95, -3.04, 3.47, 1.384),
  152: at(3.761, -3.866, 3.13, 1.578),
  251: at(2.89, -2.91, 3.47, 1.322),
  284: at(3.312, -3.45, 3.31, 1.274),
  172: at(3.64, -3.69, 2.54, 1.4, 0),
  193: at(4.54, -4.79, 6.624, 2.174),
  202: at(-4.92, -6.144, 2.74, 2.52),
  238: at(3.28, -3.22, 2.2),
  262: at(4.3, -4.61, 2.5, 2.21),
  285: at(-5.28, -3.14, 2.33, 1.41, 0),
  288: at(4.33, -4.04, 2.33, 1.41, 0),
  290: at(-6.92, -4.23, 3.16, 1.52, Math.PI / 2),
  291: at(3.88, -4.47, 3.42, 1.71),
  293: at(4.96, -4.72, 4.18, 2.21),
  294: at(3.57, -4.13, 4.11, 1.88),
  295: at(4.94, -3.96, 3.35, 1.62),
  296: at(0, -0.5, 7.32, 4.88, 0, 4.8),
  297: at(-3.91, 8.88, 2.69, 1.4),
  298: at(4.35, -4.43, 3.11),
  299: at(3.79, -3.98, 2.8, 1.95),
  301: at(4.19, -4.5, 3.68, 1.97),
  302: at(2.75, -4.75, 1.41, 1.63),
  303: at(3.76, -4.92, 3.46),
  306: at(3.61, -5.23, 4.91, 2.34),
  307: at(4.38, -4.16, 4.05, 2.18),
  308: at(-4.97, -4.4, 1.94, 1.48),
  310: at(3.81, -4, 2.52, 1.32),
  311: at(3.81, -4, 2.52, 1.32),
  312: at(3.81, -4, 2.52, 1.32),
  314: at(3.65, -4.8, 0.95, 1.81),
  315: at(2.63, -7.1, 5.5, 3, 0, 1.4),
  316: at(4.15, 5.1, 3.57, 1.73),
  317: at(4.82, -3.95, 4.6, 1.94),
  318: at(6.88, -3.54, 3.02, 1.43, -Math.PI / 2),
  319: at(3.21, -3.34, 1.24, 1.32),
  320: at(3.92, -5.22, 3.19, 1.48),
  321: at(4.73, -4.86, 3.07, 1.61),
  322: at(1.94, 9.14, 4.06, 1.16, Math.PI),
  323: at(3, -4.08, 5.14, 2.91, 0, 3.69),
  324: at(-5.34, -4.55, 2.37, 1.72),
  329: at(0, -0.5, 5.15, 2.39, 0, 0.86),
  330: at(9.62, -4.23, 3.46, 1.76, -Math.PI / 2),
  331: at(3.81, -6.51, 5.26, 2.01, 0),
  332: at(4.91, -4.04, 2.25, 1.65, 0),
  333: at(2.9, -8.67, 4.7, 2.24, 0),
  335: at(-6.16, -0.45, 4.18, 2.21, Math.PI / 2),
  336: at(4.08, -4.75, 3.58, 1.91),
  337: at(3.2, -4.61, 3.24, 1.42),
  338: at(2, -1, 6, 2.8, 0, 4.51),
  340: at(0.44, 6.16, 4.18, 2.21, Math.PI),
  341: at(7.28, -3.87, 2.25, 1.66, -Math.PI / 2),
  342: at(3.94, -5.1, 4.04, 1.87),
  343: at(3.83, -3.93, 1.69, 1.57),
  344: at(3.91, -4.11, 1.96, 1.42, 0),
  345: at(-5.99, -3.35, 2.87, 1.55, Math.PI / 2 - 0.33),
  346: at(-4.22, -9.61, 3.55, 1.61, 0),
  347: at(0, 0, 5.92, 4.15, 0, 4.94),
  349: at(3.13, -9.91, 3.29, 1.56, 0),
  351: at(2.22, -8.82, 3.07, 1.59, 0),
  352: at(2.85, -4.56, 2.98, 1.8),
}
export const stationFor = (r) => placements[r.id] ?? freestanding
export const passive = (r) => r.site?.[1] === 'observe'
const soft = new Set([77, 296, 302, 314, 315, 319, 323, 329, 337, 338, 347])
const solids = {}
// Elliptic and rectangular footprints use the same ground plan as the meshes.
const solid = (id, x, z, w, d = w, h = 2) => (solids[id] ??= []).push({ x, z, w, d, h })
export const office = Array.from({ length: 15 }, (_, i) => [
  [-5.6, 3.91, 7.44][i % 3],
  [-7.34, -4.11, 3.42, 5.98, 8.54][Math.floor(i / 3)],
])
export const pews = []
for (const side of [-1, 1]) for (const z of [-7.02, -4.04, 3.98, 6.96]) pews.push([side * 5.12, z])
export const tables = [
  [-4.97, -4.4],
  [5.18, -5.38],
  [-6.03, 4.87],
  [4.95, 5.73],
]
export const exhibits = [295, 296, 314, 315, 317, 329, 337, 338]
export const starPoints = [
  [-5.88, 4.11, -10.2],
  [0.3, 6.52, -10.2],
  [5.11, 3.49, -10.2],
]
export const starColors = ['#ff685b', '#4493ff', '#d1adff']
export const cases = [
  [4.94, -3.96],
  [-5.14, -5.72],
  [-5.38, 4.83],
  [5.39, 5.63],
]
for (const [x, z] of tables) solid(308, x, z, 3.71, 1.67, 1.12)
for (const [x, z] of cases) solid(295, x, z, 2.78, 2.74, 2.94)
for (const [x, z] of office) solid(344, x, z, 2.63, 1.26, 1.14)
for (const [x, z] of pews) solid(332, x, z, 5.31, 1.07, 1.53)
for (const k of [285, 288]) solid(k, placements[k].x, placements[k].z, 6.18, 1.63, 1.31)
for (const side of [-1, 1]) {
  solid(297, side * 3.91, 8.88, 1.1, 1.1, 3.03)
  solid(291, side * 8.39, 0, 2.3, 8.98, 4.09)
}
solid(7, 0, -9.42, 9.18, 0.71, 5.49)
solid(24, 0, 9.89, 6.19, 0.92, 4.46)
solid(324, -5.34, -4.55, 4.42, 3.67, 1.42)
solid(331, 1.36, -7.61, 12.2, 3.68, 4.67)
solid(333, 2.9, -8.67, 4.54, 2.56, 4.36)
for (const side of [-1, 1]) {
  for (const end of [-1, 1]) solid(317, side * 6.42, end * 6.31, 4, 5.78, 3.06)
  for (const end of [-1, 1]) solid(342, side * 6.48, end * 6.88, 6.65, 4.56, 4.77)
}
export const obstructions = (r) => solids[r.id]
export const solidSite = (r) => r.site && !soft.has(r.id) && !solids[r.id]
export const gallery = (id) => id >= 325 && id <= 328
export function footprint(id) {
  if (gallery(id)) return [5.59, 12.96]
  if (id === 335) return [11.1, 5.04]
  if (id === 340) return [5.67, 11.1]
  if (id === 339) return [7.41, 11.1]
  if (id === 319) return [7.5, 7.51]
  if (id === 318) return [9.24, 8.9]
  if (id === 338 || id === 337) return [8.12, 8.54]
  if (id === 347) return [8.02, 8.02]
  return [11.36, 11.36]
}
const bounds = Array.from({ length: 353 }, (_, i) => footprint(i))
export const limits = (id) => bounds[id] ?? [11.36, 11.36]
export const deckHeight = (id) =>
  id === 341 || id === 342
    ? 10.4
    : id === 332 || id === 315
      ? 12.6
      : [339, 335, 340, 319, 347].includes(id)
        ? 5.85
        : [320, 322, 337, 338].includes(id)
          ? 6.68
          : 8.37
