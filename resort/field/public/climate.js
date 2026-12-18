// Shared sky time is independent of player movement and server simulation
// turns. Phase is based on position, so the front reaches nearby clearings
// a few seconds apart and doesn't restart on crossing a boundary.
const step = (a, b, n) => {
  const k = Math.min(1, Math.max(0, (n - a) / (b - a)))
  return k * k * (3 - 2 * k)
}
export const season = 288
export function shower(time, x, z) {
  const u = (((time - x * 0.45 - z * 0.19) % season) + season) % season
  return step(191, 206, u) * (1 - step(229, 247, u))
}
export function forecast(room, time, x, z) {
  const jungle = room.id >= 4 && room.id <= 284
  const storm = room.zone === 'storm'
  const sheltered = room.id === 137 || room.id === 284
  const still = room.id === 64
  // Keep the directional sounds, skyline and storm boundary legible.
  const leaves = jungle && !storm && !still && !sheltered && room.id !== 251
  const exposed = leaves && !room.cue
  const rain = exposed ? shower(time, x, z) : 0
  return {
    jungle,
    sheltered,
    rain,
    wet: sheltered ? 0 : storm ? 1 : room.id === 251 ? 0.61 : rain,
    beams: leaves ? 1 : 0,
    pollen: leaves ? 1 : 0,
  }
}
