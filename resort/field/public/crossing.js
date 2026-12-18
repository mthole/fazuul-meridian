import { lead, alongCurve } from './paths.js'
import { ramp } from './terrain.js'

// The server already stores each guest in a straight strip: metres along
// the chosen exit and metres to the right. Only the view needs to change.
// Keep both mouths fixed in the survey, and move the strip's origin only
// while the old landscape is completely occluded by the forest.
export function crossingFrame(room, path, destination) {
  const { road, c, t, side, d } = path
  const length = road.length,
    from = room.center
  const end = alongCurve(road, c, length)
  const dx = end.x - c.x * length,
    dz = end.z - c.z * length
  const veil = Math.min(5.45, (length - 2 * lead) * 0.43)
  const inside = lead + veil
  const depth = Math.min(t, length - t) - lead
  const weight = ramp(0, veil, depth)
  const move = ramp(inside, length - inside, t)
  const ox = from.x + dx * move,
    oz = from.z + dz * move
  // Keep labels and hit targets in the clearing that owns them until
  // the server hands us over to the far side.
  const leaving = t > length / 2
  const enclosed = weight > 0.27 || (leaving && room.id !== road.id)
  const other = destination?.roads?.[c.back]
  const reverse = other?.id === room.id && destination.id !== room.id ? other.arc : undefined

  function flat(along, right = 0) {
    return { x: ox + c.x * along - c.z * right, z: oz + c.z * along + c.x * right }
  }
  function local(x, z) {
    return { along: (x - ox) * c.x + (z - oz) * c.z, right: (z - oz) * c.x - (x - ox) * c.z }
  }
  function survey(along, right = 0) {
    const p = alongCurve(road, c, along, right)
    return { x: from.x + p.x, z: from.z + p.z, turn: p.turn }
  }
  function project(p) {
    // Visitors and opposing passers are already in survey coordinates.
    // Recover their offset from the actual tangent, even on a hairpin.
    if (p.arc === road.arc || (reverse != null && p.arc === reverse)) {
      const along = p.arc === road.arc ? p.along : length - p.along
      const q = survey(along)
      const a = c.angle + q.turn
      const right = (p.x - q.x) * Math.cos(a) + (p.z - q.z) * Math.sin(a)
      return { ...flat(along, right), along, turn: 0, arc: road.arc }
    }
    // A self-loop can reveal either side of the same clearing, never two
    // copies. Distant guests on unrelated paths stay behind the foliage.
    const outside = depth > 12 || (p.room ?? room.id) !== (leaving ? road.id : room.id) || p.arc != null
    const shift = move - Number(leaving)
    return { x: p.x + dx * shift, z: p.z + dz * shift, turn: p.turn, hidden: outside && weight > 0.97 }
  }
  function at(x, z) {
    const { along, right } = local(x, z)
    return survey(along, right)
  }
  return {
    road,
    c,
    d,
    t,
    ox,
    oz,
    depth,
    weight,
    enclosed,
    reverse,
    flat,
    local,
    survey,
    at,
    project,
    guest: { ...flat(t, side), turn: 0, arc: road.arc, along: t },
  }
}
