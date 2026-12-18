// These panels issue the same intentions as keyboard players. Only the server
// knows the sequence, correct ingredients, timers, outcomes and winning address.
import { floorName, floors, liftButtons } from './lift.js'
const tones = {
  red: ['#fa7c65', 'M4 5h16v14H4Z'],
  purple: ['#bf96ff', 'M12 3 21 12 12 21 3 12Z'],
  green: ['#51e6ae', 'M12 3 22 20H2Z'],
  yellow: ['#ffd06f', 'M12 3a9 9 0 1 1-.01 0Z'],
  blue: ['#6cbfff', 'M12 2 21 7v10l-9 5-9-5V7Z'],
}
function glyph(path) {
  return (
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    path +
    '"/></svg>'
  )
}
const gestures = {
  press: 'M5 9a7 7 0 1 1 14 0M9 15V8a2 2 0 0 1 4 0v5l5 1a2 2 0 0 1 2 2l-1 6H9l-5-6q1-3 5 0',
  aim: 'M12 2v6m0 8v6M2 12h6m8 0h6M12 5a7 7 0 1 1-.01 0Z',
  think: 'M8 17q0-2-2-4a7 7 0 1 1 12 0q-2 2-2 4ZM10 21h4M12 16v-6m-2-1 2 2 2-2',
  kick: 'M3 12 6 3l7 2-1 6 3 3 5 1q2 0 2 4H8L2 16Zm-1 9h12',
  read: 'M3 4q6-1 9 2 3-3 9-2v15q-6-1-9 2-3-3-9-2ZM12 6v15',
}
export function toolStrip(o, main = true) {
  const actions = Object.entries(gestures).filter(([op]) => o.verbs.includes(op) === main)
  return actions
    .map(
      ([op, path]) =>
        '<button type="button" data-op="experiment" data-arg="' +
        op +
        '" class="' +
        (main ? 'fitted' : '') +
        '">' +
        glyph(path) +
        op +
        '</button>',
    )
    .join('')
}
function spectrum(verb) {
  return (
    '<div class="spectrum">' +
    Object.entries(tones)
      .map(
        ([name, [ink, path]]) =>
          '<button type="button" data-op="repeat" data-arg="' +
          verb +
          ' ' +
          name +
          '" style="--ink:' +
          ink +
          '"><i>' +
          glyph(path) +
          '</i>' +
          name +
          '</button>',
      )
      .join('') +
    '</div>'
  )
}
function bulbs(count, on, ink = '#75e9c9') {
  return (
    '<div class="bulbs" role="img" aria-label="' +
    on +
    ' of ' +
    count +
    ' lit" style="--ink:' +
    ink +
    '">' +
    Array.from({ length: count }, (_, i) => '<i class="' + (i < on ? 'on' : '') + '"></i>').join('') +
    '</div>'
  )
}
// Match the four emblems on the actual transfer panel. The fill and text
// also express readiness without relying on color.
const circuits = [
  'M4 17a9 9 0 1 1 16 0ZM3 20h18',
  'M16 2 6 12h12L8 22',
  'M9 6a3 3 0 1 1 6 0 3 3 0 1 1-6 0M3 16a3 3 0 1 1 6 0 3 3 0 1 1-6 0M15 16a3 3 0 1 1 6 0 3 3 0 1 1-6 0',
  'M11 12a4 8 0 1 1-8 0 4 8 0 1 1 8 0M16 12a4 8 0 1 1-8 0 4 8 0 1 1 8 0M21 12a4 8 0 1 1-8 0 4 8 0 1 1 8 0',
]
function stations(names, lights, present) {
  return (
    '<div class="stations">' +
    names
      .map(
        (n, i) =>
          '<div><i class="dot ' +
          (lights[i] ? 'lit' : '') +
          '" aria-label="' +
          (lights[i] ? 'Ready' : 'Waiting') +
          '" role="img">' +
          (present ? '' : glyph(circuits[i])) +
          '</i><span>' +
          n +
          '</span>' +
          '<em>' +
          (present ? (present[i] ? 'Occupied' : 'Empty') : lights[i] ? 'Ready' : 'Waiting') +
          '</em>' +
          '</div>',
      )
      .join('') +
    '</div>'
  )
}
function switchKey(command, label, style = '') {
  return (
    '<button type="button" class="switch-key ' +
    style +
    '" data-op="repeat" data-arg="' +
    command +
    '"><i></i>' +
    label +
    '</button>'
  )
}
function lever(command, label, on) {
  return (
    '<button type="button" class="lever" data-op="repeat" data-arg="' +
    command +
    '" aria-pressed="' +
    on +
    '"><i></i>' +
    label +
    '</button>'
  )
}
function sockets(fill) {
  return (
    '<div class="sockets" role="img" aria-label="' +
    fill +
    ' of 4 sockets filled">' +
    Array.from(
      { length: 4 },
      (_, i) =>
        '<i class="' +
        (i < fill ? 'filled' : '') +
        '">' +
        (i < fill ? glyph('M5 12l5 5L20 6') : i + 1) +
        '</i>',
    ).join('') +
    '</div>'
  )
}
function track(fill, n = 4) {
  return (
    '<div class="winding" role="img" aria-label="' +
    fill +
    ' of ' +
    n +
    ' coils charged">' +
    Array.from({ length: n }, (_, i) => '<i class="' + (i < fill ? 'on' : '') + '"></i>').join('') +
    '</div>'
  )
}
const ticks = (n = 24) => Array.from({ length: n }, (_, i) => '<i style="--i:' + i + '"></i>').join('')
export function instrument(room, pack, { esc, btn, row, commands }) {
  const { id, device: d } = room
  const { stage, actions, lights } = d
  const remaining = d.flowing ?? d.cooling
  const timer = remaining
    ? '<span id="recharge"> · ' +
      Math.max(
        0,
        Math.ceil(
          remaining / 1000 - (performance.now() / 1000 - (room.received ?? performance.now() / 1000)),
        ),
      ) +
      's</span>'
    : ''
  const display = '<div class="readout" role="status">' + esc(d.detail) + timer + '</div>'
  const board = (content) => '<section class="instrument">' + content + '</section>'
  const panel = (content, bottom = '') => board(content + display + bottom)
  switch (id) {
    case 77:
    case 193:
    case 238:
      return ''
    case 303:
      return row(btn('repeat', 'Listen again', 'listen'))
    case 104:
    case 109:
    case 113:
    case 116:
      return board(
        '<button type="button" class="waveform" data-op="repeat" data-arg="hum" aria-pressed="' +
          pack.humming +
          '"><span aria-hidden="true">' +
          ticks() +
          '</span>' +
          (pack.humming ? 'Stop humming' : 'Hum a note') +
          '</button>' +
          display +
          row(btn('input', 'Speak to the statue', 'chat')),
      )
    case 293:
    case 335:
    case 340: {
      const action = liftButtons(id, d.cab, pack)
      const keys = floors
        .map((at) => {
          const here = at === id,
            dest = d.cab?.to === at
          const name = floorName[at]
          const stop = here ? room.title : pack.seen.find((r) => r.id === at)?.title
          const direction = at < id ? '↑ Up' : '↓ Down'
          return (
            '<button type="button" class="' +
            (here ? 'here' : dest ? 'dest' : '') +
            '" data-op="cmd" data-arg="lift ' +
            name.toLowerCase() +
            '" ' +
            (here || d.cab ? 'disabled' : '') +
            '><span><b>' +
            name +
            ' deck</b>' +
            (stop ? esc(stop) : '') +
            '</span><em>' +
            (here ? 'Here' : dest ? 'Bound ' + (at < id ? 'up' : 'down') : direction) +
            '</em></button>'
          )
        })
        .join('')
      return panel(
        '<div class="lift">' + keys + '</div>',
        action.command
          ? row(
              btn('cmd', action.text, action.command),
              action.go ? btn('cmd', 'Go now', 'lift go', 'primary') : '',
              '<small>' + d.cab.count + ' aboard</small>',
            )
          : '',
      )
    }
    case 302:
      return panel(bulbs(3, stage), spectrum('think'))
    case 306:
      return panel(
        '<button type="button" class="wheel" data-op="repeat" data-arg="spin" aria-label="Spin the wheel"><span style="transform:rotate(' +
          -10 * ((d.number || 1) - 1) +
          'deg)"></span><b>' +
          (d.number || 'Spin') +
          '</b></button>',
      )
    case 307:
      return panel(
        stations(
          ['Open', 'Sealed', 'Discharge'],
          [0, 1, 2].map((i) => stage === i),
        ),
        switchKey('press machine', 'Cycle lock', 'caution'),
      )
    case 310:
    case 311:
    case 312:
      return panel(
        stations(['I', 'II', 'III'], lights, d.occupied),
        '<button type="button" class="pulse-pad" data-op="repeat" data-arg="dance" aria-label="Dance">' +
          bulbs(3, stage, '#ffd185') +
          '<span>Dance</span></button>',
      )
    case 318:
      return panel(stations(['Dome', 'Sparks', 'Lab', 'Coils'], lights), switchKey('press panel', 'Transfer'))
    case 323: {
      const known = d.globes
        .map(
          (name) =>
            '<i style="--ink:' +
            tones[name][0] +
            '" aria-label="' +
            name +
            '">' +
            glyph(tones[name][1]) +
            '</i>',
        )
        .join('')
      return panel('<div class="orbs">' + known + '<i></i>'.repeat(5 - stage) + '</div>')
    }
    case 320:
    case 321:
    case 322:
      return panel(
        bulbs(5, stage, '#ffd185'),
        id === 322
          ? spectrum('press')
          : id === 321
            ? lever('press console', 'S · Lab relay', d.active)
            : commands(actions),
      )
    case 341:
    case 342:
      return panel(track(stage))
    case 343:
    case 345:
      return panel(
        sockets(stage),
        id === 345 ? lever('press console', 'Start coils', d.active) : commands(actions),
      )
    case 291:
    case 298: {
      const ready = actions[0][1] === 'word' || actions[0][1] === 'ball'
      const canPay = pack.bag.includes(id === 291 ? 2 : 0)
      return panel(
        '',
        ready && !canPay
          ? '<p>Bring one ' +
              (id === 291 ? 'mongoo' : 'gwingus') +
              ' to start. Anyone here can join the round.</p>'
          : commands(actions, true),
      )
    }
    case 336:
      return board(
        lever('press switch', 'Hall lights', !!stage) + (stage ? commands([['Enter chute', 'chute']]) : ''),
      )
    case 299:
      return panel('', commands(actions, true))
    default:
      return (d.detail ? display : '') + commands(actions)
  }
}

const numeric = (value) => value.replace(/[^0-9]/g, '').slice(0, 11)
export function formatCoordinate(value) {
  const v = numeric(value)
  return [v.slice(0, 4), v.slice(4, 7), v.slice(7)].filter(Boolean).join(' ')
}
export function keypad(mode, btn) {
  const landing = mode === 'coordinates'
  return (
    '<form class="instrument dial" data-form="' +
    mode +
    '"><input type="text" name="text" aria-label="' +
    (landing ? 'Three coordinates' : 'Station number') +
    '" inputmode="numeric" autocomplete="off" maxlength="' +
    (landing ? 13 : 3) +
    '" required placeholder="' +
    (landing ? '•••• ••• ••••' : '•••') +
    '">' +
    (landing ? '<div class="bands" aria-hidden="true"><i></i><i></i><i></i></div>' : '') +
    '<div class="keypad">' +
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 'Clear', 0, '⌫'].map((n) => btn('digit', n, n)).join('') +
    '</div><button class="primary" disabled>' +
    (landing ? 'Transmit coordinates' : 'Travel') +
    '</button></form>'
  )
}
export function dial(form, append) {
  const f = form.elements.text,
    coords = form.dataset.form === 'coordinates'
  let v = numeric(f.value)
  if (append !== undefined) v = append === 'Clear' ? '' : append === '⌫' ? v.slice(0, -1) : v + append
  const start = f.selectionStart ?? f.value.length
  const before = numeric(f.value.slice(0, start)).length
  f.value = coords ? formatCoordinate(v) : v.slice(0, 3)
  if (coords) {
    f.removeAttribute('aria-invalid')
    const size = numeric(f.value).length
    form.querySelectorAll('.bands i').forEach((node, i) => {
      node.classList.toggle('filled', size >= [4, 7, 11][i])
      node.classList.toggle('active', size >= [0, 4, 7][i] && size < [4, 7, 11][i])
    })
  }
  if (append === undefined && start < f.value.length) {
    const caret = before + (coords && before > 4 ? 1 : 0) + (coords && before > 7 ? 1 : 0)
    f.setSelectionRange(caret, caret)
  }
  form.querySelector('.primary').disabled = coords ? numeric(f.value).length !== 11 : !f.value
}
