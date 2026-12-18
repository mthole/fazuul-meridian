import { wilderness } from './public/layout.js'
// Follow the actual BBS location phrases. A wall is a landmark. Two paths
// beneath identical trees should give identical answers to "Where am I?".
export function namePlaces(rooms, records) {
  // Distinguish repeated indoor names by visible features and by the
  // ends of the same hallway. The jungle keeps its original ambiguity.
  const landmarks = {
    290: 'Hexagonal Slot Corridor',
    304: 'Shimmering Curtain Corridor',
    325: 'Corridor by Reception',
    326: 'South Lab Corridor',
    327: 'North Lab Corridor',
    328: 'Corridor of Moving Light',
    346: 'Docking Hallway',
    348: 'East Hallway',
  }
  const decks = {
    tower: 'Transfer tower',
    lab: 'Laboratory',
    works: 'Coil works',
    capsule: 'Passenger cabin',
    limbo: 'Drift',
    return: 'Flight',
  }
  for (const r of rooms) {
    const lost = wilderness(r.id)
    r.region = lost ? 'Uncharted' : (decks[r.center.level] ?? 'Meridian')
    if (!lost) {
      r.title = landmarks[r.id] ?? r.title
      continue
    }
    const at = records[r.id].at
    const wall = /with a wall to the (\w+)/i.exec(at)
    const corner = /by the (\w+) corner of a wall/i.exec(at)
    if (wall) r.title = 'Jungle · Wall to the ' + wall[1]
    else if (corner) r.title = 'Jungle · ' + corner[1] + ' corner'
    else r.title = at[0].toUpperCase() + at.slice(1)
  }
}
