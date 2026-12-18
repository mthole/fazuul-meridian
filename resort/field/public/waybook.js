// Scripted writing on the flyleaf, never a guest post or a public event.
export const flyleaf = [
  ['Day 23 of a', 'seven-day holiday.', '', 'No sign of the staff.', 'Lovely sunsets.'],
  ['The alien machines', 'still work.', '', 'Maybe together we', 'can build a way home.'],
]

// Never put a survey number or location in the player's call for company.
export const plans = { explore: 'Go exploring', solve: 'Work on a puzzle', fly: 'Attempt a flight' }

// The spare copper plates stand apart from original puzzle text.
export const waystones = [7, 24, 77, 172, 202, 262, 48, 148, 214, 215, 218, 226, 234, 237, 239]
export const canSign = (id) => id === 1 || waystones.includes(id)
export const limitFor = (id) => (id === 1 ? 120 : 64)
export const maxLeaves = (id) => (id === 1 ? 24 : 5)

// Each mechanical trace describes what remains in the room, never an item,
// combination, code, outcome, name, inventory, or a private discovery.
export const residues = {
  108: ['drops', 'Someone left a trail of glowing droplets under the spout.'],
  137: ['dust', 'A glove has swept the gold dust into a crescent.'],
  251: ['drops', 'An arc of pale water leads away from the funnel.'],
  284: ['drops', 'A handful of iridescent bubbles cling to the floor.'],
  290: ['arc', 'A thin burn circles the call slot. The air smells of ozone.'],
  291: ['paper', 'Bright scraps of streamer lie under the board.'],
  298: ['chalk', 'A sliding boot has dragged chalk off the court.'],
  299: ['dust', 'Finger marks fan out through the dust beside the hemisphere.'],
  306: ['chalk', 'Someone has drawn a crooked circle in the dust.'],
  310: ['chalk', 'A pair of scuffed heel marks point into the chamber.'],
  311: ['chalk', 'A pair of scuffed heel marks point into the chamber.'],
  312: ['chalk', 'A pair of scuffed heel marks point into the chamber.'],
  320: ['dust', 'A glove has brushed filings off the lip of the hopper.'],
  322: ['arc', 'A little soot has flaked from the switch bank.'],
  330: ['arc', 'A thin burn circles the call slot. The air smells of ozone.'],
  331: ['arc', 'Fine curls of hot metal lie under the machine.'],
  333: ['paper', 'Someone left torn ticket corners beside the projector.'],
  343: ['arc', 'Copper shavings trace a spiral on the flagstones.'],
  346: ['arc', 'A thin burn circles the call slot. The air smells of ozone.'],
  349: ['dust', 'A small handprint interrupts the dust below the latch.'],
}
export const cooling = 12 * 60 * 60 * 1000

// Local coordinates shared by touch, walk-up prompts, collision and art.
const ports = [
  { page: 'departures', label: 'Departures', x: -7.78, z: -4.78, yaw: 1.28, top: 3.81, w: 3.49, d: 0.71 },
  { page: 'book', label: 'Guestbook', x: -7.32, z: 4.74, yaw: 1.91, top: 3.12, w: 2.76, d: 1.31 },
]
const plates = Object.fromEntries(
  waystones.map((id, i) => {
    const [x, z] =
      {
        7: [-2.58, -7.16],
        24: [2.66, 7.24],
        202: [3, -4.55],
        262: [-3.77, -5.4],
      }[id] || (i % 2 ? [-5.24, -3.7] : [-3.45, -5.21])
    return [
      id,
      [{ page: 'book', label: 'Trail marks', x, z, yaw: Math.atan2(-x, -z), top: 1.77, w: 1.33, d: 0.46 }],
    ]
  }),
)
const none = []
export const standsFor = (id) => (id === 1 ? ports : plates[id] || none)
