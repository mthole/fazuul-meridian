import { wilderness } from './public/layout.js'
// Follow the actual BBS location phrases. A wall is a landmark. Two paths
// beneath identical trees should give identical answers to "Where am I?".
export function namePlaces(rooms, records) {
  const decks = {
    tower: 'Transfer tower',
    lab: 'Laboratory',
    works: 'Coil works',
    capsule: 'Transporter',
    limbo: 'Drift',
    return: 'Flight',
  }
  for (const r of rooms) {
    const lost = wilderness(r.id)
    r.region = lost ? 'Uncharted' : (decks[r.center.level] ?? 'Meridian')
    if (!lost) continue
    const at = records[r.id].at
    const wall = /with a wall to the (\w+)/i.exec(at)
    const corner = /by the (\w+) corner of a wall/i.exec(at)
    if (wall) r.title = 'Jungle · Wall to the ' + wall[1]
    else if (corner) r.title = 'Jungle · ' + corner[1] + ' corner'
    else r.title = at[0].toUpperCase() + at.slice(1)
  }
}
