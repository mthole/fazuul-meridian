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
