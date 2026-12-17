import { wilderness } from './layout.js'
// Route on explored streets of this deck. A long passage costs its true
// walking distance. Machines are not shortcuts and locked gates are excluded.
export function walkingRoute(seen, room, target) {
  if (wilderness(room.id) || wilderness(target)) return null
  const byId = new Map(seen.filter((n) => !wilderness(n.id)).map((n) => [n.id, n]))
  if (byId.get(target)?.center.level !== room.center.level) return null
  const queue = [{ id: room.id, distance: 0, dirs: [] }]
  const cost = new Map([[room.id, 0]])
  while (queue.length) {
    queue.sort((a, b) => a.distance - b.distance)
    const { id, distance, dirs } = queue.shift()
    if (distance !== cost.get(id)) continue
    if (id === target) return { distance, dirs }
    const place = byId.get(id)
    if (!place) continue
    const exits = id === room.id ? room.roads : place.exits
    for (const [d, exit] of Object.entries(exits || {})) {
      const n = id === room.id ? exit.id : exit
      const dest = byId.get(n)
      if (!dest || dest.center.level !== place.center.level) continue
      const total =
        distance +
        (place.lengths?.[d] ??
          exit.length ??
          Math.hypot(dest.center.x - place.center.x, dest.center.z - place.center.z))
      if (total >= (cost.get(n) ?? Infinity)) continue
      cost.set(n, total)
      queue.push({ id: n, distance: total, dirs: [...dirs, d] })
    }
  }
  return null
}
