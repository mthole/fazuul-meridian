import { cardinal } from './layout.js'
import { asides } from './speech.js'
import { innerVoice, playCue } from './sound.js'

const seals = {
  tower: ['Jet-black tower', 'M8 31h24M12 28l3-16h10l3 16M17 12l3-7 3 7M20 18v5M10 26h20'],
  coils: ['Glowing coils', 'M13 32V8M27 32V8M10 16l20-6M10 22l20-6M10 28l20-6M10 34l20-6'],
  chart: ['City survey', 'M6 31V11l10-4 8 4 10-4v21l-10 4-8-4-10 4M16 7v21M24 11v21M9 17l4 5m0-5-4 5'],
  voices: ['Hall of Voices', 'M7 19v3m5-8v12m5-18v24m6-21v18m5-14v10m5-8v6'],
}
const mark = (id) =>
  '<svg class="seal" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="20" cy="20" r="18.6"/><circle cx="20" cy="20" r="16" stroke-dasharray=".2 3" stroke-width="1.1"/><path d="' +
  seals[id][1] +
  '"/></svg>'
// Keep the previous voice choice on this device, including captions or silence.
export const guestVoice = () => localStorage.meridianGuestVoice || localStorage.meridianPilotVoice || '0'

export function bindVoice($, tune) {
  const select = $('#guestVoice'),
    sample = $('#guestSample'),
    line = $('#guestLine')
  select.value = guestVoice()
  let stop
  function end() {
    stop = undefined
    line.hidden = true
    sample.disabled =
      !['0', '1'].includes(select.value) ||
      $('#audio').getAttribute('aria-pressed') === 'false' ||
      !tune(undefined, 'voices')
  }
  $('#voices').onchange = () => {
    if (!stop) end()
  }
  select.onchange = () => {
    stop?.()
    localStorage.meridianGuestVoice = select.value
    end()
  }
  sample.onclick = () => {
    stop = innerVoice('guest' + select.value + 'wing', end)
    if (!stop) return
    sample.disabled = true
    line.textContent = asides.wing
    line.hidden = false
  }
  end()
  return () => {
    stop?.()
    end()
  }
}

export function stampLink(ticket) {
  const id = ticket?.stamps.at(-1)
  return id
    ? '<button type="button" data-op="ticket" class="postmark">' +
        mark(id) +
        '<span><small>Standby pass</small>' +
        seals[id][0] +
        '</span><b>More leads ›</b></button>'
    : ''
}

function direction(S, catalog) {
  const { goal, dir, k, stamps, pair } = S.ticket
  const { room, pack } = S
  const name = catalog[k]?.name
  const item = (k) => ['item', pack.bag.indexOf(k)]
  if (dir && goal !== 'button') {
    const bearing = cardinal[dir].label
    const signs = {
      gate: [
        'Through the city gate',
        'The return beam is offline. Your ticket has other plans. Follow the paper plane through the west gate to find loose parts.',
      ],
      seek:
        room.id === 291
          ? ['Beyond the word game', 'The game can wait. There’s a loose part up ahead.']
          : [
              'Find a loose part',
              'Watch for a small object floating above a ring. Loose parts belong to whoever picks them up first.',
            ],
      device: [
        'Find a device',
        'Someone left a device in the city. Pick it up and see if it has anything to tell you.',
      ],
      match: [
        'Find a matching part',
        'Parts with the same tier can fit together. The ticket is looking for a second piece.',
      ],
      edge: [
        'Head for the jungle',
        'The ticket can’t find a pair in town. Try trading with a guest or looking for parts beyond the city gates.',
      ],
      chart: [
        'Find the city map',
        'Someone left a faded diagram on a blue wall. It might help you get your bearings.',
      ],
      voices: [
        'Follow the voices',
        S.ticket.mode === 'parts'
          ? 'The loose parts have changed hands. There’s another way to find a clue.'
          : 'The city has a hall where voices still mingle. Find a quiet moment and listen.',
      ],
    }
    return {
      label: 'Standby · ' + bearing,
      title: signs[goal][0],
      info: signs[goal][1],
      action: ['cmd', 'Walk ' + bearing.toLowerCase(), dir],
    }
  }
  const hand = 'In hand'
  switch (goal) {
    case 'scout': {
      const way = cardinal[S.ticket.out].label.toLowerCase()
      return {
        label: 'Jungle edge',
        title: 'Look ' + way + ' for parts',
        info: 'The plane waits at the gate. Look for loose parts on glowing rings. Bring them back into the city and your ticket will check for a match.',
        action: ['cmd', 'Walk ' + way, S.ticket.out],
      }
    }
    case 'take':
      return { label: 'On the ground', title: 'Pick up the ' + name, open: ['floor', room.items.indexOf(k)] }
    case 'button':
      return { label: hand + ' · Optional', title: 'Try the blue button', open: item(k) }
    case 'fit':
      return { label: hand + ' · Tier 1', title: 'Combine the two parts', open: item(pair[0]) }
    case 'think':
      return { label: hand + ' · Tier 2', title: 'Think about the ' + name, open: item(k) }
    case 'chart':
      return { label: 'Cartography', title: 'Read the wall map', open: ['site'] }
    case 'voices':
      return { label: 'The chorus', title: 'Stop and listen', open: ['site'] }
    case 'file':
      return {
        label: 'Stamped · ' + seals[stamps.at(-1)][0],
        title: 'Open your notebook',
        open: ['notebook'],
      }
    case 'full':
      return {
        label: 'All six slots full',
        title: 'Make room for a part',
        info: 'Open a slot to give away or drop a spare. Anything you leave on the floor is fair game for other guests.',
      }
  }
}

export function flightDesk(S, catalog, { btn, esc, para, row }) {
  const ticket = S.ticket
  const tip = ticket?.room === S.room.id && direction(S, catalog)
  const stamps = ticket?.stamps || []
  const built = stamps.filter((id) => id === 'coils' || id === 'tower').length
  const route = (mode, label) => (ticket?.mode === mode ? '' : btn('guide', label, mode))
  const next = tip?.open
  const printed =
    '<div class="paper"><small>Fazuul · Resort Transit</small><b>' +
    esc(S.pack.profile.name) +
    '</b><span>FAZ &nbsp;✈&nbsp; Home</span><div>' +
    stamps.map((id) => '<span title="' + seals[id][0] + '">' + mark(id) + '</span>').join('') +
    '</div></div>'
  const after = {
    tower:
      'Chrome walls. A black tower. Whatever you saw, your notebook remembers it. You can replay the vision there even if you take the device apart.',
    coils:
      'That number stayed with you. Your notebook keeps the whole vision, even if you give the device away.',
    voices:
      'You can hear the words again in your notebook. Other guests might recognize what they mean. It takes at least three to fly home.',
    chart:
      'The city map has seen better days. Your own map fills in as you walk. Open it from the compass to revisit a street.',
  }
  let directions = ''
  if (tip) {
    let action = ''
    if (tip.action) action = btn(...tip.action, 'primary')
    else if (next && next[1] !== -1) {
      const label =
        { site: 'Inspect', notebook: 'Field notebook' }[next[0]] ||
        'Inspect ' + catalog[ticket.k ?? ticket.pair?.[0]]?.name
      action = btn(next[0], label, next[1], 'primary')
    }
    directions = para(tip.info || tip.title) + row(action, btn('guide', 'Put away', 'hide'))
  } else if (ticket?.mode)
    directions =
      para(
        'Your ticket waits inside the city gates. You can pick a lead now and follow it when you return.',
      ) + row(btn('guide', 'Put away', 'hide'))
  else
    directions = para(
      after[stamps.at(-1)] ||
        'The resort can beam you in, but it can’t beam you home. Follow your paper plane into the city. It waits here if you head into the jungle.',
    )
  const leads = row(
    built === 2 ? '' : route('parts', built ? 'Build another device' : 'Build a device'),
    stamps.includes('chart') ? btn('map', 'My map') : route('chart', 'Find the map'),
    route('voices', stamps.includes('voices') ? 'Listen again' : 'Hear the voices'),
    btn('crew', 'Find a crew'),
  )
  return {
    h: 'Standby pass',
    sub: 'Spaceport · Outbound',
    body:
      printed +
      directions +
      '<small>Pick a lead</small>' +
      leads +
      row(btn('flyleaf', 'The first guestbook page')),
  }
}

// Private, optional cues follow confirmed actions. A reconnect, a resync
// or a trip through History must never replay the guest's inner monologue.
export function standby({ $, S, ui, send, catalog, toast }) {
  const pass = $('#pass'),
    stub = $('#stub'),
    aside = $('#aside'),
    broadcast = $('#broadcast')
  const heard = new Set()
  let previous,
    slots,
    place,
    pending,
    speaking,
    postmark = false,
    lastEnd = 0,
    touched = false,
    fresh = false,
    resume = false
  const ready = () => {
    touched = true
  }
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'mouse') ready()
    },
    { once: true, capture: true },
  )
  for (const name of ['keydown', 'pointerup', 'click'])
    document.addEventListener(name, ready, { capture: true, once: true })
  function hush() {
    speaking?.stop?.()
    speaking = null
    aside.hidden = true
    aside.textContent = ''
  }
  function change(op) {
    if (op !== 'hide') {
      S.target = null
      resume = true
    }
    send({ t: 'ticket', op, token: S.token })
  }
  $('#fold').onclick = () => {
    change('hide')
    toast('Ticket tucked away. Get it back in Help.')
  }
  stub.onclick = () => {
    if (!S.flight) return
    const action = direction(S, catalog).open
    if (action && action[1] !== -1) ui.open(...action)
    else ui.open('ticket')
  }
  function update(m) {
    const old = S.ticket
    S.ticket = m
    const key =
      m.room === 1 && m.mode === 'parts' && m.dir && (fresh || resume)
        ? 'wing'
        : ['button', 'fit', 'think'].includes(m.goal)
          ? m.goal
          : m.goal === 'file'
            ? { tower: 'memory', coils: 'memory', chart: 'here' }[m.stamps.at(-1)]
            : null
    const changed = old && (m.goal !== old.goal || m.mode !== old.mode)
    if (resume && m.mode && !m.room) toast('Your ticket will fly when you return to the city.')
    if (changed) {
      postmark = m.goal === 'file'
      // Never put the previous suggestion back on screen when closing
      // a dialog after the action has already succeeded.
      if (['button', 'fit', 'think'].includes(old.goal)) aside.hidden = true
    }
    if (changed || fresh || resume) {
      pending = key && !heard.has(key) ? { key } : null
    }
    if (!m.goal) {
      pending = null
      hush()
    }
    fresh = resume = false
    ui.refresh('ticket')
  }
  function speak(ms, visible, blocked) {
    // Let one sentence finish as the guest opens a slot. A clue or a
    // voice preview still takes priority over the private line.
    if (!speaking && !pending) return
    const panel = $('dialog')
    const inspect = panel.open && ['ticket', 'item', 'floor', 'combine'].includes(panel.dataset.page)
    if (speaking && ((blocked && !inspect) || ms >= speaking.end)) {
      hush()
      lastEnd = ms
    }
    if (!pending || !visible || !touched || blocked) return
    const key = pending.key
    pending.at ??= ms + { think: 1150, button: 550, fit: 630, wing: 280, memory: 520, here: 620 }[key]
    if (ms < pending.at || speaking || ms < lastEnd + 280) return
    heard.add(key)
    pending = null
    const choice = guestVoice()
    if (choice === 'off') return
    const stop =
      choice === 'quiet'
        ? null
        : innerVoice('guest' + choice + key, () => {
            if (speaking?.key === key && aside.hidden) speaking.end = 0
          })
    const end = ms + Math.max(3200, asides[key].length * 81)
    aside.textContent = asides[key]
    aside.hidden = false
    speaking = { key, end, stop }
  }
  function frame(ms, hidden) {
    const t = S.ticket
    const visible = t?.goal && t.room === S.room.id && S.target == null && !hidden
    S.flight = visible ? t : null
    speak(ms, visible, hidden || !broadcast.hidden || document.hidden)
    if (previous === S.flight && slots === S.pack.bag && place === S.room) return
    previous = S.flight
    place = S.room
    slots = S.pack.bag
    pass.hidden = !visible
    $('#rose .paperway')?.classList.remove('paperway')
    for (const b of document.querySelectorAll('#pack .paperway')) b.classList.remove('paperway')
    if (!visible) return
    const { label, title } = direction(S, catalog)
    pass.dataset.goal = t.goal
    stub.firstElementChild.toggleAttribute('hidden', t.goal === 'file')
    stub.querySelector('.seal')?.remove()
    if (t.goal === 'file') {
      stub.lastElementChild.insertAdjacentHTML('beforebegin', mark(t.stamps.at(-1)))
      if (postmark) {
        stub.querySelector('.seal').classList.add('freshInk')
        playCue('postmark')
        postmark = false
      }
    }
    stub.querySelector('small').textContent = label
    stub.querySelector('b').textContent = title
    stub.title = label + ' · ' + title
    if (t.dir) $('#rose .' + t.dir)?.classList.add('paperway')
    const keys = t.goal === 'fit' ? t.pair : ['button', 'think'].includes(t.goal) ? [t.k] : []
    for (const k of keys) $('#pack').children[slots.indexOf(k)]?.classList.add('paperway')
  }
  return {
    frame,
    update,
    change,
    welcome() {
      heard.add('wing')
      pending = null
      hush()
    },
    hello(isNew) {
      S.ticket = null
      fresh = isNew
      postmark = false
      pending = null
      hush()
    },
  }
}
