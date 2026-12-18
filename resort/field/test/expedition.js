// Living island preview for the deterministic recording harness.
// Test pilots, positions, completed flights and the pace of the rain front
// are specific to this disposable save. Each action goes through the game.
import { combinations } from '../catalog.js'

const west = -Math.PI / 2
export const expedition = [
  {
    id: 1,
    title: 'Arrivals',
    pos: [2.75, -0.13, west],
    friend: [-3.79, 1.69, 1.94],
    seconds: 3.7,
    zoom: [7.14, 5.24],
    actions: [
      [0.17, '@wave'],
      [0.76, 'wave'],
      [2.56, '+walk'],
      [3.25, '-walk'],
    ],
  },
  {
    id: 1,
    title: 'Departure roll',
    pos: [-3.772, -3.09, -1.21],
    first: true,
    seconds: 3.52,
    pitch: [-0.067, -0.163],
    actions: [],
  },
  {
    id: 1,
    title: 'Welcome note',
    pos: [-3, 3.45, -1.877],
    friend: [-5.83, 5.755, 1.306],
    seconds: 5.63,
    zoom: [5.14, 4.73],
    pitch: [0.04, 0.092],
    actions: [
      [0.2, '@note Find me under the great pearl. Bring your strangest invention.'],
      [2.58, '!book'],
      [5.04, '#close'],
    ],
  },
  {
    id: 1,
    title: 'Rendezvous',
    pos: [-0.91, 0.15, west],
    friend: [-3.9, -2.67, 1.04],
    seconds: 5.9,
    zoom: [6, 6.84],
    actions: [
      [0.21, '@crew'],
      [1.52, '!crew'],
      [3.52, '[data-op=answerCall]'],
      [5.28, '#close'],
    ],
  },
  {
    id: 286,
    title: 'Sun gate to the pearl',
    pos: [9.31, 0, west],
    seconds: 5.53,
    zoom: [6.64, 7.29],
    pitch: [0.087, -0.139],
    actions: [
      [0.12, '+walk'],
      [4.98, '-walk'],
    ],
  },
  {
    id: 294,
    title: 'Cartography',
    pos: [0.21, 6.51, -0.022],
    seconds: 2.8,
    pitch: [0.184, 0.05],
    zoom: [5.75, 6.75],
    actions: [
      [0.14, '+walk'],
      [1.19, '-walk'],
    ],
  },
  {
    id: 214,
    title: 'In the copper',
    pos: [0.21, 2.19, -0.037],
    friend: [-3.11, -3.29, 2.97],
    seconds: 5.28,
    zoom: [6.71, 5.72],
    actions: [
      [0.16, '@note Stop walking. Something in the trees will come say hello.'],
      [2.29, '!book'],
      [4.88, '#close'],
    ],
  },
  {
    id: 108,
    title: 'A visitor',
    pos: [0.19, 2.43, 0],
    seconds: 6.76,
    zoom: [6.84, 4.69],
    pitch: [0.12, -0.047],
    actions: [
      [4.54, '+walk'],
      [5.22, '-walk'],
    ],
  },
  {
    id: 237,
    title: 'The front',
    pos: [0.32, 2.18, -0.043],
    seconds: 5.255,
    zoom: [5.79, 6.92],
    front: true,
    actions: [
      [2.96, '+walk'],
      [3.715, '-walk'],
    ],
  },
  {
    id: 137,
    title: 'Left behind',
    pos: [0, 2.56, 0.121],
    seconds: 4.95,
    bag: [130],
    zoom: [6.61, 5.71],
    actions: [
      [0.26, 'feed 1'],
      [2.94, '!room'],
      [4.635, '#close'],
    ],
  },
  {
    id: 327,
    title: 'The gallery',
    pos: [0, 6.61, 0],
    seconds: 4.31,
    zoom: [6.73, 6.95],
    pitch: [0.013, 0.061],
    actions: [[0.12, '+walk']],
  },
  {
    id: 314,
    title: 'A discovery',
    pos: [-0.61, 2.32, 0],
    friend: [2.13, 0.65, -1.88],
    seconds: 4.41,
    bag: combinations.keys().next().value.split(',').map(Number),
    actions: [
      [0.31, 'combine 1 2'],
      [2.67, '@applaud'],
    ],
    zoom: [5.67, 4.71],
  },
  {
    id: 341,
    title: 'Together',
    pos: [-1.1, 0.06, -west],
    friend: [3.48, -1.96, -1.81],
    seconds: 3.8,
    actions: [
      [0.52, '@salute'],
      [1.83, 'salute'],
    ],
    zoom: [5.42, 7.67],
    pitch: [0.13, -0.071],
  },
]

// Called inside the headless browser. The real heading and movement
// solver stay in charge of every step.
export function shoot([spec, frame, t, actions]) {
  const { S, keys, ui } = window.sceneTest
  const u = t / spec.seconds,
    ease = u * u * (3 - 2 * u)
  const pan = ([a, b]) => a + (b - a) * ease
  if (spec.zoom) S.zoom = pan(spec.zoom)
  if (spec.pitch) S.pitch = pan(spec.pitch)
  S.sunrise = 0.45 * S.room.center.x + 0.19 * S.room.center.z + (spec.front ? 184 + 7.1 * t : 58)
  for (const op of actions) {
    if (op === '+walk') keys.add('w')
    else if (op === '-walk') keys.delete('w')
    else if (op.startsWith('!')) ui.open(op.slice(1))
    else if (op.startsWith('@note '))
      friend.send(
        JSON.stringify({
          t: 'book',
          op: 'sign',
          room: S.room.id,
          token: otherToken,
          previous: '',
          text: op.slice(6),
        }),
      )
    else if (op === '@crew')
      friend.send(JSON.stringify({ t: 'crew', op: 'start', token: otherToken, plan: 'explore' }))
    else if (op.startsWith('@')) friend.send(JSON.stringify({ t: 'cmd', text: op.slice(1) }))
    else if (op[0] === '[' || op[0] === '#') document.querySelector(op).click()
    else sceneTest.cmd(op)
  }
  window.playhead = frame
}
