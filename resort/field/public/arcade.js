export const spots = ['Fong', 'Pleebor', 'Oomwazzitz', 'Neblin', 'Noodiddle', 'Kleng', 'Ormush']
export const syllables = ['zu', 'fi', 'ka', 'ru', 'po', 'la', 've', 'xo', 'ki', 'no', 'ba', 'ze']
// Follow the crossing at Fong in the original instructions (FAZ1081).
// The rim coordinates are shared by the physical court and the hand display.
export const field = [
  [0, 0],
  [1, -1],
  [2, 0],
  [1, 1],
  [-1, -1],
  [-2, 0],
  [-1, 1],
]
export const sweep = [0, 1, 2, 3, 0, 4, 5, 6]
export const wins = sweep.flatMap((n, i) =>
  [1, -1].map((step) => [n, sweep[(i + 8 + step) % 8], sweep[(i + 8 + 2 * step) % 8]]),
)
export const traps = [
  [1, 3],
  [2, 0],
  [4, 6],
  [0, 5],
].flatMap(([a, b]) => [
  [a, b],
  [b, a],
])
export const trail = (history) => history.map((n) => spots[n]).join(' → ')
export function score(history) {
  const matches = (seq) => seq.every((v, i) => history.at(i - seq.length) === v)
  if (wins.some(matches)) return 'win'
  if (traps.some(matches)) return 'trap'
  return 'live'
}

// A single deceleration curve drives both the pointer and its teeth.
// Sector one sits at twelve o'clock. Every spin crosses two full turns.
export function spin(previous, number) {
  const steps = 72 + ((number - previous + 36) % 36)
  const start = 0.232,
    length = 1.625
  const at = (step) => start + length * (1 - Math.sqrt(1 - step / steps))
  const angle = (t) =>
    ((number - 1 - steps * (1 - Math.min(1, Math.max(0, (t - start) / length))) ** 2) * Math.PI) / 18
  return { steps, at, angle, end: start + length }
}
export const letterAt = (i) => 0.117 + i * 0.073
