import { flyleaf } from './waybook.js'
import { registers, evidence } from './ledger.js'
import { bindVoice, flightDesk, stampLink } from './ticket.js'
import { song, replayVoice } from './sound.js'
import { spokenWords } from './speech.js'
import { tracks } from './soundtrack.js'
import { mouseOptions, bindMouseOptions } from './look.js'
import { instrument, toolStrip, keypad, dial, formatCoordinate } from './controls.js'
import { spots, syllables, field, sweep, letterAt } from './arcade.js'
import { exhibits } from './fixtures.js'
import { walkingRoute } from './routes.js'
import { toggleChart, surveyPlot } from './chart.js'
import { wilderness, bearing, colors, dockWalls } from './layout.js'
const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  )
const btn = (op, text, arg = '', style = '') =>
  '<button type="button" data-op="' +
  op +
  '" data-arg="' +
  esc(arg) +
  '" class="' +
  style +
  '">' +
  esc(text) +
  '</button>'
const row = (...children) => '<div class="row">' + children.join('') + '</div>'
const card = (content) => '<section class="card">' + content + '</section>'
const para = (t) => '<p>' + esc(t) + '</p>'
const lab = (t) => '<small>' + esc(t) + '</small>'
const letterTiles = (mask = '', fresh = []) =>
  mask
    .split(' ')
    .map((c, i) => {
      const turn = fresh.indexOf(i)
      return (
        '<span class="' +
        (c === '_' ? 'blank' : turn < 0 ? 'lit' : 'lit new') +
        '"' +
        (turn < 0 ? '' : ' style="--wait:' + letterAt(turn) + 's"') +
        '>' +
        esc(c) +
        '</span>'
      )
    })
    .join(' ')
const promptGuess = (mask) =>
  mask && !mask.includes('_')
    ? 'All letters are lit. Yell the complete word to claim the flungoon.'
    : 'Tap syllables or type. Letters in the right places stay lit. Yell the whole word to win.'
const title = (t) => '<h3>' + esc(t) + '</h3>'
const formInput = (placeholder, submit, name = 'action', value = '') =>
  '<form class="row" data-form="' +
  name +
  '"><input type="text" name="text" placeholder="' +
  esc(placeholder) +
  '" value="' +
  esc(value) +
  '" aria-label="' +
  esc(placeholder) +
  '" autocomplete="off" autocorrect="off" autocapitalize="off" maxlength="196"><button class="primary">' +
  esc(submit) +
  '</button></form>'
function levelControl(id, label) {
  return `<label>${label}<input type="range" id="${id}" min="0" max="1" step=".01"><span aria-hidden="true"></span></label>`
}
function courtPanel(device) {
  const { court } = device
  const coords = (i) => [145 + field[i][0] * 57, 75 + field[i][1] * 50]
  const path = (arr) => arr.map((i) => coords(i).join(',')).join(' ')
  return (
    '<section class="court"><svg viewBox="0 0 290 150" role="img" aria-label="Foon-Ball · seven positions on a figure eight">' +
    '<polyline points="' +
    path([...sweep, 0]) +
    '" stroke="#508187" stroke-width="3" fill="none"/>' +
    (court
      ? '<polyline points="' + path(court.history) + '" stroke="#ffe09c" stroke-width="4" fill="none"/>'
      : '') +
    spots
      .map((name, i) => {
        const [x, y] = coords(i)
        return (
          '<g transform="translate(' +
          x +
          ' ' +
          y +
          ')" class="' +
          (court?.history.at(-1) === i ? 'hot' : court?.history.includes(i) ? 'past' : '') +
          '"><circle r="13"/><text y="4.5">' +
          (i + 1) +
          '</text><text y="' +
          (y === 25 ? -15 : 26) +
          '">' +
          name +
          '</text></g>'
        )
      })
      .join('') +
    '</svg><p>Follow the crossing for three lights. A slap across either lobe ends the round.</p></section>'
  )
}
const actions = {
  think: 'Think of a colour',
  guess: 'Yell a guess',
  coordinates: 'Enter the three coordinates',
  aim: 'Aim at a target',
  teleport: 'Teleport to a station',
  chat: 'Speak to the room',
  loud: 'Yell to the area',
  whisper: 'Whisper a message',
  give: 'Hand over crackers',
}
export function menus({
  $,
  S,
  cmd,
  send,
  terminal,
  toast,
  catalog,
  thumbnail,
  inspect,
  tune,
  touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0,
  sample = () => {},
  preview = () => {},
  recall,
  navigate,
  guide,
  welcome,
}) {
  const panel = $('#panel'),
    dlg = $('dialog')
  let view,
    arg,
    selectedColor,
    activeSlot,
    pending,
    tip = 0,
    fullDeck = false,
    panelLights = '',
    shownBag = '',
    shownFloor = '',
    shownRoom,
    tab = 'notes'
  const register = registers(S, { btn, esc, row, para, lab })
  const bookLink = () =>
    btn(
      'book',
      S.room.id === 1
        ? 'Guestbook'
        : 'Trail marks' + (S.room.book.entries.length ? ' · ' + S.room.book.entries.length : ''),
    )
  const trail = []
  let radioTimer
  let playing, heard, nextLetters, endSample
  const readingSize = new ResizeObserver((entries) => {
    for (const { target } of entries) scrollHint(target)
  })
  function scrollHint(el) {
    if (!el?.isConnected) return
    el.parentElement.classList.toggle('above-text', el.scrollTop > 3)
    el.parentElement.classList.toggle('more-text', el.scrollHeight > el.scrollTop + el.clientHeight + 3)
  }
  const replayButton = (n) =>
    n.voice
      ? btn('replay', 'Replay voice', n.voice, 'recall')
      : n.vision
        ? btn('replay', 'Replay vision', n.vision, 'recall')
        : ''
  function back() {
    const last = trail.pop()
    if (!last) return dlg.close()
    activeSlot = last.slot
    open(last.page, last.payload, false, true)
    dlg.scrollTop = last.scroll
    if (last.op) {
      const restore = [...panel.querySelectorAll('[data-op]')].find(
        (b) => b.dataset.op === last.op && b.dataset.arg === last.value,
      )
      restore?.focus({ preventScroll: true })
    }
  }
  $('#back').onclick = back
  const go = (command, stay = false) => {
    cmd(command)
    if (!stay) dlg.close()
  }
  const player = (pid) => S.visitors.find((u) => u.id === pid)
  const others = () => S.visitors.filter((u) => u.id !== S.id)
  const name = (k) => catalog[k]?.name
  const rank = (k) => (catalog[k].tier ? 'Tier ' + catalog[k].tier : 'Special')
  const tier = (k) => ' data-tier="' + (catalog[k].tier ?? 'special') + '"'
  const chip = (k) => '<span class="rank"' + tier(k) + '>' + rank(k) + '</span>'
  const miniature = (k) =>
    '<span class="miniature"' +
    tier(k) +
    '><img src="' +
    thumbnail(k) +
    '" alt="">' +
    esc(name(k)) +
    chip(k) +
    '</span>'
  const tile = (k, i, op) =>
    '<button type="button" data-op="' +
    op +
    '" data-arg="' +
    i +
    '" class="item"' +
    tier(k) +
    '><img alt="" src="' +
    thumbnail(k) +
    '"><span>' +
    esc(name(k)) +
    '</span>' +
    chip(k) +
    '</button>'
  const tiles = (arr, op, skip = -1) =>
    '<div class="grid items">' + arr.map((k, i) => (i === skip ? '' : tile(k, i, op))).join('') + '</div>'
  const privateName = (u) =>
    '<span><span class="dot" style="background:' + colors[u.color] + '"></span> ' + esc(u.name) + '</span>'
  const profileList = (action = 'player') =>
    others()
      .map((u) => '<button data-op="' + action + '" data-arg="' + u.id + '">' + privateName(u) + '</button>')
      .join('')
  const nearby = () => (others().length ? title('Here with you') + row(profileList()) : '')
  const commands = (pairs, stay = false) =>
    row(
      ...pairs.map(([title, command]) =>
        btn(command.startsWith(':') ? 'action' : stay ? 'repeat' : 'cmd', title, command),
      ),
    )
  const details = (room, open = false, omit) =>
    room.observations
      .filter((o) => o.text !== omit)
      .map(
        (o) =>
          '<details class="bbs"' +
          (open ? ' open' : '') +
          '><summary>' +
          esc(o.name) +
          '</summary>' +
          para(o.text) +
          '</details>',
      )
      .join('')
  const tileSite = () => (S.room.site ? btn('site', S.room.site[0], '', 'primary') : '')
  function steps(target) {
    return walkingRoute(S.pack.seen, S.room, target)?.dirs ?? null
  }
  function open(page, payload, refresh = false, replace = false) {
    if (!S.room || !S.pack) return
    if (!refresh && !replace) heard = null
    endSample?.()
    endSample = undefined
    if (!refresh || page !== view) playing?.()
    const lastVerse = refresh && view === 'site' && panel.querySelector('[data-verse]')
    readingSize.disconnect()
    const room = S.room,
      pack = S.pack,
      bag = pack.bag,
      a = pack.profile
    if (!dlg.open || shownRoom !== room.id || page === 'win') trail.length = 0
    else if (!refresh && !replace && view && (page !== view || payload !== arg)) {
      const b = panel.contains(document.activeElement) ? document.activeElement.dataset : {}
      if (trail.at(-1)?.page === page && trail.at(-1)?.payload === payload) return back()
      if (trail.length >= 8) trail.shift()
      trail.push({
        page: view,
        payload: arg,
        slot: activeSlot,
        scroll: dlg.scrollTop,
        op: b.op,
        value: b.arg,
      })
    }
    $('#back').hidden = !trail.length
    shownRoom = room.id
    shownBag = bag.join()
    shownFloor = room.items.join()
    if (!refresh && page === 'notebook')
      tab = pack.notes.length ? 'notes' : pack.recipes.length ? 'recipes' : 'notes'
    const expanded = refresh
      ? [...panel.querySelectorAll('details[open] summary')].map((l) => l.textContent)
      : []
    const focused = refresh && panel.contains(document.activeElement) ? document.activeElement.dataset : null
    const top = refresh ? dlg.scrollTop : 0
    const changedLights = room.id === 318 && room.device.lights.join() !== panelLights
    panelLights = room.device.lights.join()
    // A changed relay invalidates a stale interlock message, but never the
    // flight announcement or a player's message to the operator.
    const last = refresh && $('.feedback')
    const keep = last && (!changedLights || ['news', 'chat', 'private'].includes(last.dataset.kind))
    const msg = keep ? last.textContent : ''
    inspect(null)
    view = page
    arg = payload
    if (page === 'thought') {
      trail.length = 0
      const source = payload.thought?.source
      const title =
        payload.title ??
        { platform: 'Spaceport', freenish: 'Freenish', echo: 'An echo' }[source] ??
        name(payload.thought)
      dlg.dataset.page = page
      if (source) dlg.dataset.memory = source
      else delete dlg.dataset.memory
      dlg.dataset.subject = 'thought'
      delete dlg.dataset.target
      dlg.classList.remove('wide')
      dlg.setAttribute('aria-describedby', 'thoughtText')
      panel.innerHTML =
        '<div id="thoughtOrb" aria-hidden="true"></div>' +
        '<section id="thoughtCard"><div class="thought-heading">' +
        '<h2 id="panelTitle"><svg viewBox="0 0 24 24" width="21" height="21" fill="currentColor" aria-hidden="true"><path d="M10 2Q11 12 20 12Q11 13 10 22Q9 13 0 12Q9 11 10 2M20 0Q20 4 24 5Q20 5 20 10Q19 5 15 5Q19 4 20 0"/></svg>' +
        esc(title) +
        '</h2>' +
        (source
          ? '<button type="button" aria-label="Replay vision" title="Replay vision" id="thoughtReplay"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" aria-hidden="true"><path d="M4 10a8 8 0 1 1 1.5 7M4 4v6h6"/></svg></button>'
          : '') +
        '<button type="button" id="thoughtDone" autofocus>Dismiss<span aria-hidden="true">×</span></button></div>' +
        '<p tabindex="0" id="thoughtText">' +
        (payload.thought?.intro ? '<span class="taste">' + esc(payload.thought.intro) + '</span>' : '') +
        esc(payload.text) +
        '</p></section>'
      $('#thoughtDone').onclick = () => dlg.close()
      if (source) $('#thoughtReplay').onclick = () => recall()
      if (!dlg.open) dlg.showModal()
      const reading = $('#thoughtText')
      reading.onscroll = () => scrollHint(reading)
      readingSize.observe(reading)
      $('#thoughtDone').focus({ preventScroll: true })
      dlg.scrollTop = 0
      return
    }
    dlg.removeAttribute('aria-describedby')
    dlg.removeAttribute('data-memory')
    delete dlg.dataset.side
    let h = '',
      body = '',
      sub = 'Meridian · Field edition',
      wide = false
    clearInterval(radioTimer)
    switch (page) {
      case 'writing':
      case 'removal':
      case 'hiding':
      case 'book':
        ;({ h, sub, body } = register.book(page, payload))
        break
      case 'departures':
        ;({ h, sub, body } = register.board())
        break
      case 'crew':
        ;({ h, sub, body } = register.crew(steps(1)))
        radioTimer = setInterval(() => register.clock(panel), 1000)
        break
      case 'room': {
        sub = wilderness(room.id) ? 'Under the canopy' : room.region
        h = room.title
        body = para(room.text)
        if (room.id === 1)
          body += row(btn('departures', 'Departures'), bookLink(), btn('crew', register.callLabel()))
        if (!room.site) body += details(room)
        if (room.id === 334) body += row(btn('recall', 'Emergency return', '', 'primary'))
        if (room.site || room.robot) body += row(tileSite(), room.robot ? btn('robot', 'Approach gwirg') : '')
        if (room.book && room.id !== 1) body += row(bookLink())
        body += evidence(room)
        if (!room.site && room.device.detail) body += para(room.device.detail)
        if (room.items.length) body += title('On the ground') + tiles(room.items, 'floor')
        if (Object.keys(room.exits).length)
          body +=
            title('Exits') +
            '<div class="grid">' +
            Object.entries(room.exits)
              .map(([d, u]) => btn('cmd', bearing(room, d), d))
              .join('') +
            '</div>'
        if (others().length) body += title('Here now') + row(profileList())
        break
      }
      case 'floor':
      case 'item':
      case 'robot': {
        const personal = page === 'item',
          robot = page === 'robot'
        const k = robot ? 116 : personal ? bag[payload] : room.items[payload]
        if (k === undefined || (robot && !room.robot)) return open('room')
        if (!refresh) {
          if (robot) preview('study', {})
          else preview('inspect', { k, i: personal ? undefined : payload, viewer: true })
        }
        const o = catalog[k],
          slot = '#' + (payload + 1)
        h = o.name
        sub = robot ? 'In motion' : personal ? 'In hand · ' + (payload + 1) + ' / 6' : 'On the ground'
        body =
          '<div id="viewer"' + tier(k) + '><small>Drag to turn</small>' + chip(k) + '</div>' + para(o.look)
        if (personal && pack.warm?.[payload])
          body += lab('Still warm · ' + pack.warm[payload] + (pack.warm[payload] === 1 ? ' turn' : ' turns'))
        if (k === 59)
          body += para(
            'Crack it for 2, 5 or 12 crackers. Trade them with nearby guests for parts, clues or help. You can escape without spending any.',
          )
        if (!personal) {
          const full = bag.length >= 6
          body += row(
            btn('cmd', robot ? 'Catch' : 'Take ' + name(k), robot ? 'take gwirg' : 'take ' + slot, 'primary'),
            full ? lab('Pack full') : lab(bag.length + ' / 6 held'),
          )
        } else {
          activeSlot = payload
          const main = toolStrip(o)
          const insert = room.device.actions.some(([, a]) => a === ':feed')
          body +=
            '<div class="row primary-actions">' +
            main +
            (k === 59 ? btn('cmd', 'Crack', 'crack ' + slot, 'fitted') : '') +
            (k === 61 ? btn('input', 'Set destination', 'teleport', 'fitted') : '') +
            (bag.length > 1 && o.tier ? btn('combine', 'Combine', '', 'primary') : '') +
            (o.canSplit ? btn('cmd', 'Split', 'split ' + slot) : '') +
            (insert ? btn('cmd', 'Insert here', 'feed ' + slot) : '') +
            '</div>'
          body += row(
            others().length ? btn('give', 'Give') : '',
            bag.length > 1 ? btn('arrange', 'Swap slots') : '',
            btn('cmd', 'Drop', 'drop ' + slot),
          )
          body +=
            '<details class="tools"><summary>Try ' +
            (main ? 'another' : 'an') +
            ' action</summary><div class="toolstrip">' +
            toolStrip(o, false) +
            '</div></details>'
        }
        break
      }
      case 'arrange':
        sub = 'Inventory · slot ' + (activeSlot + 1)
        h = 'Swap ' + name(bag[activeSlot])
        body =
          para('Choose the slot to exchange with this one. The order matters at some machines.') +
          tiles(bag, 'swap', activeSlot)
        break
      case 'useHere': {
        const { i, kind, pid, j } = payload
        const k = bag[i]
        if (k === undefined) return open('room')
        activeSlot = i
        sub = 'Slot ' + (i + 1) + ' · ' + rank(k)
        h = name(k)
        const hand = (key, label) =>
          '<div class="held"' +
          tier(key) +
          '><img src="' +
          thumbnail(key) +
          '" alt=""><b>' +
          esc(name(key)) +
          '</b>' +
          chip(key) +
          lab(label) +
          '</div>'
        const source = hand(k, 'Slot ' + (i + 1))
        const pair = (other, sign) =>
          '<div class="workbench">' +
          source +
          '<span aria-hidden="true">' +
          sign +
          '</span>' +
          other +
          '</div>'
        if (kind === 'pair') {
          if (bag[j] === undefined || j === i) return open('item', i)
          const m = bag[j],
            other = catalog[m]
          h = 'Workbench'
          body = pair(hand(m, 'Slot ' + (j + 1)), '+')
          const result = pack.recipes.find(([, parts]) => parts.includes(k) && parts.includes(m) && k !== m)
          if (result) body += card(lab('Known assembly') + miniature(result[0]))
          else if (!catalog[k].tier || !other.tier)
            body += para('Special items have no crafting tier. Try a tool or exchange the slots.')
          else if (catalog[k].tier !== other.tier)
            body += para('These are different tiers. You can still try them together.')
          else body += para('Do the parts fit? Try an assembly to find out.')
          body += row(
            btn('join', 'Combine', j, 'primary'),
            btn('swap', 'Swap slots', j),
            catalog[k].verbs.includes('aim') ? btn('aimslot', 'Aim at ' + name(m), j) : '',
          )
        } else if (kind === 'guest') {
          const u = player(pid)
          if (!u || u.id === S.id) return open('room')
          h = 'With ' + u.name
          body = pair('<div class="held">' + privateName(u) + lab('Here with you') + '</div>', '→')
          body += row(
            btn('giveTo', 'Give ' + name(k), pid, 'primary'),
            btn('throwTo', 'Toss', pid),
            catalog[k].verbs.includes('aim')
              ? btn('target', 'Aim at ' + u.name, pid)
              : k === 58
                ? btn('focus', 'Think of ' + u.name, pid)
                : '',
          )
        } else {
          if (!room.site) return open('item', i)
          h = room.site[0]
          body = pair('<div class="held"><b>' + esc(room.title) + '</b>' + lab(room.site[0]) + '</div>', '→')
          const slots = room.device.actions.some(
            ([, op]) => op === ':feed' || (op === 'ball' && k === 0) || (op === 'word' && k === 2),
          )
          const target =
            room.id === 301
              ? 'up'
              : room.id === 238
                ? 'roots'
                : room.id === 299 || room.id === 304
                  ? 'wall'
                  : null
          body += row(
            slots ? btn('insert', 'Insert ' + name(k), i, 'primary') : '',
            target
              ? btn('target', 'Aim ' + (target === 'up' ? 'up' : 'at ' + target), target, 'primary')
              : '',
            btn('site', 'Use device'),
          )
        }
        break
      }
      case 'combine':
        sub = 'Attach · ' + name(bag[activeSlot])
        h = 'Choose another object'
        body =
          '<div class="combine-tier">' +
          chip(bag[activeSlot]) +
          '<span>Pair two parts of the same tier.</span></div>' +
          tiles(bag, 'join', activeSlot)
        break
      case 'aim':
        sub = 'Aim · ' + name(bag[activeSlot])
        h = 'Choose a target'
        body = row(
          ...['wall', 'up', ...(room.id === 238 ? ['roots'] : [])].map((s) =>
            btn('target', s === 'up' ? 'Up' : 'At the ' + s, s),
          ),
          ...others().map((u) => btn('target', u.name, u.id)),
        )
        if (bag.length > 1) body += tiles(bag, 'aimslot', activeSlot)
        body += formInput('Another target', 'Aim', 'aim')
        break
      case 'focus':
        h = 'Think about…'
        sub = name(bag[activeSlot])
        body =
          row(
            btn('experiment', 'The object itself', 'self'),
            ...others().map((u) => btn('focus', u.name, u.id)),
          ) + formInput('Another guest’s name', 'Think', 'focus')
        break
      case 'give':
        h = 'Give ' + name(bag[activeSlot])
        body = others().length ? row(profileList('giveTo')) : para('Another guest must be in the same room.')
        break
      case 'social':
        h = 'Gestures'
        sub = room.title
        body =
          '<div class="grid">' +
          [
            'wave',
            'jump',
            'bow',
            'dance',
            'cheer',
            'clap',
            'spin',
            'salute',
            'wink',
            'laugh',
            'shrug',
            'whistle',
          ]
            .map((action) => btn('cmd', action[0].toUpperCase() + action.slice(1), action))
            .join('') +
          '</div>'

        break
      case 'player': {
        const u = player(payload)
        if (!u) return open('profile')
        h = u.name
        sub = room.title
        body = row(
          btn('cmd', 'Look', 'look ' + u.id),
          btn('whisper', 'Whisper', u.id),
          btn('cmd', 'Wave', 'wave at ' + u.id),
        )
        body += '<div id="localCrew">' + register.crewByGuest(u.id) + '</div>'
        if (bag.includes(58))
          body += row(btn('cmd', 'Think of ' + u.name, 'think #' + (bag.indexOf(58) + 1) + ' at ' + u.id))
        if (bag.length) body += title('Give one object') + tiles(bag, 'present')
        if (pack.crackers > 1)
          body +=
            title('Give crackers') +
            para('You have ' + pack.crackers + '. Keep at least one. Agree on a trade before paying.') +
            '<form data-form="give" class="row"><input type="number" inputmode="numeric" name="text" aria-label="Crackers to give" placeholder="1–' +
            (pack.crackers - 1) +
            '" min="1" max="' +
            (pack.crackers - 1) +
            '" required><button class="primary">Give</button></form>'
        break
      }
      case 'apply':
        h = 'Aim a tool'
        sub = room.title
        body = bag.length ? tiles(bag, 'aimHere') : para('Your hands are empty.')
        break
      case 'feed':
      case 'up':
        h =
          page === 'up'
            ? 'Point upwards'
            : room.id === 351
              ? 'Choose a navigation token'
              : dockWalls[room.id]
                ? 'Call the transporter'
                : 'Choose an offering'
        sub = room.title
        if (room.id === 351) body += para('The slot is egg-shaped. A matching token moves everyone aboard.')
        else if (dockWalls[room.id]) body += para('The call slot is hexagonal and about the size of a coin.')
        body += bag.length ? tiles(bag, page === 'up' ? 'sendUp' : 'insert') : para('Your hands are empty.')
        break
      case 'site': {
        if (!room.site) return open('room')
        h =
          {
            77: 'Metal platform',
            193: 'The orb',
            238: 'Tangled roots',
            303: 'Hall of voices',
            310: 'Spark chamber I',
            311: 'Spark chamber II',
            312: 'Spark chamber III',
          }[room.id] ?? room.site[0]
        sub = room.title.toLowerCase() === h.toLowerCase() ? room.region : room.title
        const record = room.device.record && room.site[1] !== 'statue'
        const discovered =
          room.device.record &&
          pack.notes.findLast((n) => n.room === room.id && n.title === room.device.record)
        const passive = room.site[1] === 'observe'
        if (passive) {
          if (!refresh && !replace && exhibits.includes(room.id)) preview('observe')
          const movie = room.device.screening
          if (movie) body += '<div class="inscription">' + lab(movie.title) + esc(movie.text) + '</div>'
          body += details(room, true)
          if (!room.observations.length && !movie && room.id !== 332) body += para(room.text)
        } else if (record) {
          if (!refresh && !replace) cmd(room.site[1])
          body += discovered
            ? '<div class="inscription">' + lab(discovered.title) + esc(discovered.text) + '</div>'
            : card('Tracing the inscription…')
          body += row(btn('notebook', 'Open notebook'))
        } else {
          const statue = room.site[1] === 'statue'
          const line = heard?.room === room.id ? heard : statue ? discovered : null
          if (line?.voice) {
            if (statue) h = 'Stone voice'
            const verse = spokenWords(line.voice, line.text)
              .split('\n')
              .map((s) => '<em>' + esc(s) + '</em>')
              .join('')
            body +=
              '<section role="status" class="inscription verse" data-verse="' +
              esc(line.voice) +
              '">' +
              verse +
              '</section>'
            const controls = statue
              ? [btn('repeat', pack.humming ? 'Stop humming' : 'Hum', 'hum'), btn('input', 'Speak', 'chat')]
              : room.id === 303
                ? [btn('repeat', 'Listen for another', 'listen')]
                : []
            body += row(replayButton(line), ...controls)
          } else body += instrument(room, pack, { esc, btn, row, commands })
          if ([77, 193, 238, 303].includes(room.id) && !refresh && !replace) cmd(room.site[1])
        }
        if (((room.id === 238 && !room.device.stage) || room.id === 299) && bag.length)
          body += row(btn('apply', 'Aim a tool'))
        if (passive && room.id === 332 && !room.device.screening)
          body += para('The north wall is blank. A bank of three bars leads through the east wall.')
        if (room.id === 298) body += courtPanel(room.device)
        if (room.id === 291)
          body += para(
            'Yell a guess to the room. Letters in the right places stay lit for everyone. The first guest to yell the whole word wins.',
          )
        if (room.id === 352) {
          body += para(
            'Speak through the panel to compare notes with your crew. An emergency return takes you and your passenger back to port. You will need another transfer.',
          )
          body += row(btn('input', 'Call the panel', 'chat'), btn('recall', 'Emergency return'))
          body += markerNotes(pack.notes)
        }
        if (room.book) body += row(bookLink())
        body += evidence(room)
        if (!passive) body += details(room, room.id === 351, discovered?.text)
        if (room.id === 318) body += row(btn('input', 'Speak through panel', 'chat'))

        break
      }
      case 'input': {
        h =
          payload === 'whisper'
            ? 'Whisper to ' + (player(pending)?.name ?? 'guest')
            : actions[payload] || 'Enter a command'
        sub = room.title
        if (payload === 'coordinates' || payload === 'teleport') {
          body = keypad(payload, btn)
          if (payload === 'coordinates') body += markerNotes(pack.notes)
          else {
            const seen = pack.seen.filter(
              (r) =>
                !wilderness(r.id) &&
                r.id !== room.id &&
                !(r.id >= 313 && r.id <= 319) &&
                ![334, 351, 352].includes(r.id),
            )
            if (seen.length)
              body +=
                title('Recent stops') +
                row(
                  ...seen
                    .slice(-12)
                    .reverse()
                    .map((r) => btn('cmd', r.title, 'teleport ' + r.id)),
                )
          }
          break
        }
        body = formInput(
          {
            guess: 'Your guess',
            think: 'Colour',
            whisper: 'Private message',
            chat: 'Message',
            loud: 'Message',
          }[payload] || 'Command',
          'Send',
          payload,
        )

        if (payload === 'guess') {
          body +=
            '<div class="wordBoard"><b id="wordMask" aria-live="polite">' +
            letterTiles(room.device.mask) +
            '</b><small id="wordClock">' +
            esc(room.device.detail.split(' · ')[1]) +
            '</small></div>' +
            '<p id="guessHint">' +
            esc(promptGuess(room.device.mask)) +
            '</p>'
          body +=
            '<div class="pairs">' +
            syllables.map((t) => btn('syllable', t, t)).join('') +
            '</div>' +
            row(btn('syllable', 'Undo pair', '-'), btn('syllable', 'Clear', '/'))
        }
        break
      }
      case 'profile':
        h = 'Players'
        sub = 'Your profile · ' + pack.crackers + (pack.crackers === 1 ? ' cracker' : ' crackers')
        selectedColor = a.color
        body =
          row(btn('crew', register.callLabel(), '', 'radioLink')) +
          '<form data-form="profile">' +
          lab('Display name') +
          '<div class="row"><input type="text" name="alias" value="' +
          esc(a.name) +
          '" aria-label="Display name" minlength="3" maxlength="16" required></div>' +
          lab('Suit color') +
          '<div class="row inks">' +
          colors
            .map(
              (c, i) =>
                '<button type="button" data-op="color" data-arg="' +
                i +
                '" aria-label="Suit ' +
                (i + 1) +
                '" class="' +
                (a.color === i ? 'current' : '') +
                '" style="background:' +
                c +
                '"></button>',
            )
            .join('') +
          '</div><label class="row"><input type="checkbox" name="consent" ' +
          (a.consent ? 'checked' : '') +
          '>Allow pranks</label>' +
          para('Other willing players can take, move or destroy objects.') +
          '<button class="primary">Save profile</button></form>'
        body +=
          '<div id="companions">' +
          nearby() +
          '</div>' +
          (location.pathname === '/play'
            ? row(btn('home', 'Account & sign out'), btn('source', 'Source code'))
            : row(btn('invite', 'New player in a tab')))
        break
      case 'history':
        h = 'History'
        sub = room.title
        wide = true
        body =
          '<div class="log" role="log">' +
          S.log.map(logLine).join('') +
          '</div>' +
          formInput('Type a command…', 'Send', 'terminal')
        break
      case 'flyleaf':
        h = 'The first page'
        sub = 'Spaceport guestbook · Old handwriting'
        body =
          '<div class="flyleaf">' +
          flyleaf.map((lines) => '<p>' + lines.join(' ').replace('  ', '<br />') + '</p>').join('') +
          '</div>' +
          (room.id === 1
            ? row(btn('welcome', 'Replay welcome'), btn('book', 'Guestbook'))
            : para('You can replay the resort welcome at the spaceport guestbook.'))
        break
      case 'ticket':
        ;({ h, sub, body } = flightDesk(S, catalog, { btn, esc, para, row }))
        break
      case 'notebook': {
        if (!refresh && S.ticket?.goal === 'file') guide('hide')
        h = 'Field notebook'
        sub =
          pack.places +
          (pack.places === 1 ? ' place' : ' places') +
          ' · ' +
          pack.learned.length +
          ' / 60 recipes · ' +
          a.wins +
          (a.wins === 1 ? ' return' : ' returns')
        body =
          '<div class="tabs">' +
          ['notes', 'recipes']
            .map((t) =>
              btn(
                'tab',
                t === 'notes' ? 'Clues · ' + pack.notes.length : 'Assemblies',
                t,
                t === tab ? 'selected' : '',
              ),
            )
            .join('') +
          '</div>'
        if (tab === 'notes') {
          body += stampLink(S.ticket)
          const notes = [...pack.notes].reverse()
          if (notes.length >= 6) body += formInput('Search your clues', 'Find', 'search')
          body += notes.length
            ? '<div id="notes">' + noteList(notes) + '</div>'
            : para(
                'Read inscriptions, study machines and try the objects you find. Clues you discover will appear here.',
              )
          body += row(btn('tips', 'Ask for a hint'))
          break
        }
        body +=
          '<div class="tier-key" aria-label="Crafting tiers">' +
          Array.from(
            { length: 8 },
            (_, i) =>
              '<span class="rank" data-tier="' +
              (i + 1) +
              '" title="Tier ' +
              (i + 1) +
              '">T' +
              (i + 1) +
              '</span>',
          ).join('') +
          '</div>' +
          para(
            'Slot colors show crafting tier. Pair parts of the same tier to make the next. A star marks special items.',
          )
        if (!pack.recipes.length) body += para('Your first assembly or split will reveal a recipe.')
        for (let i = 2; i <= 8; i++) {
          const known = pack.recipes.filter(([k]) => catalog[k].tier === i)
          if (!known.length) continue
          body +=
            '<details ' +
            (i === catalog[pack.learned.at(-1)]?.tier ? 'open' : '') +
            '><summary data-tier="' +
            i +
            '">Tier ' +
            i +
            ' · ' +
            known.length +
            '</summary>' +
            known
              .map(
                ([k, parts]) =>
                  '<p><b' +
                  tier(k) +
                  '>' +
                  esc(name(k)) +
                  '</b> · ' +
                  parts.map((n) => '<span' + tier(n) + '>' + esc(name(n)) + '</span>').join(' + ') +
                  '</p>',
              )
              .join('') +
            '</details>'
        }
        break
      }
      case 'tips': {
        const hints = [
          'Your transport only works in one direction. Explore the four city gates. Follow the wall into the jungle. Beyond the wall, paths can double back. Watch the trees and try leaving a spare part as a landmark.',
          'From the tarmac go west, then south twice. Look for something silver. Continue south, west, south, west and west. Search the ground on each stop.',
          'Try a cube against a six-sided disk. The result has a button. A silver ball and a crystal bar can make another supply of parts.',
          'The dome and the voices are in the northwest. The ozone chamber hides an extra passage. An old survey map near the middle of the city leads below it.',
          'Nine stones are scattered in the jungle. Read their inscriptions. Seek a wreck and a talking orb, then take a look at the little box below the city.',
        ]
        h = 'A folded tourist map'
        sub = 'Optional clue ' + (tip + 1) + ' of ' + hints.length
        body =
          card(para(hints[tip])) +
          row(
            tip ? btn('tip', 'Previous', tip - 1) : '',
            tip + 1 < hints.length ? btn('tip', 'Another hint', tip + 1) : '',
          )
        break
      }
      case 'map': {
        sub = pack.places + ' / 353 places visited'
        h = 'Map'
        wide = true
        body = mapView()
        body += row(
          S.target != null ? btn('clear', 'Clear route') : '',
          room.id !== 1 ? btn('recall', 'Emergency return') : '',
        )
        const visited = pack.seen.filter((r) => !wilderness(r.id))
        const districts = new Map()
        for (const r of visited.sort((a, b) => a.title.localeCompare(b.title))) {
          if (!districts.has(r.region)) districts.set(r.region, [])
          districts.get(r.region).push(btn('route', r.title, r.id, r.id === room.id ? 'primary' : ''))
        }
        const regions = [...districts.keys()].sort(
          (a, b) => Number(b === room.region) - Number(a === room.region) || a.localeCompare(b),
        )
        body +=
          title('Charted places') +
          (visited.length > 6 ? formInput('Place or district', 'Find', 'filter') : '') +
          '<div id="visited">' +
          regions
            .map(
              (region) =>
                '<section aria-label="' +
                esc(region) +
                '">' +
                (regions.length > 1 ? lab(region) : '') +
                '<div class="grid">' +
                districts.get(region).join('') +
                '</div></section>',
            )
            .join('') +
          '</div>'
        break
      }
      case 'route': {
        const destination = pack.seen.find((s) => s.id === payload),
          path = walkingRoute(pack.seen, room, payload),
          route = path?.dirs
        if (!destination) return open('map')
        h = destination.title
        sub = 'Route · ' + destination.region
        body = route?.length
          ? card(
              lab(
                path.distance + ' m · ' + route.length + (route.length === 1 ? ' crossing' : ' crossings'),
              ) +
                '<p class="route">' +
                route.join(' → ') +
                '</p>',
            ) + row(btn('walk', 'Walk there', payload, 'primary'), btn('pin', 'Show directions', payload))
          : para(
              route
                ? 'You are here.'
                : wilderness(room.id)
                  ? 'The canopy blocks the survey signal. Find a city gate to pick up directions again.'
                  : 'No continuous walking route is currently known. A lift or another device may connect these places.',
            )

        break
      }
      case 'recall':
        h = 'Return to the tarmac?'
        body =
          para(
            room.id === 352
              ? 'Bring the passenger back to the spaceport without finishing the flight. Your crew must power the lab and coils again for a new transfer.'
              : 'Leave this room and bring your pack to the spaceport. Other guests stay where they are.',
          ) + row(btn('cmd', 'Return to port', 'return to port', 'primary'), btn('cancel', 'Cancel'))
        break
      case 'win':
        h = 'A seat on the last flight'
        sub = 'Return logged'
        body =
          para(
            'The departure board at the spaceport clicks forward one minute. For the first time in years, a name disappears from the waiting list. Yours.',
          ) + row(btn('notebook', 'Read the log'), btn('room', 'Keep exploring'))
        break
      case 'help':
      default:
        h = 'How to play'
        sub = 'Fazuul'
        body =
          para(
            'You came to Fazuul for a holiday. The resort staff have vanished. Guests can beam in, but nobody can beam out. Try fitting alien parts together. It takes at least three guests to fly home.',
          ) +
          row(
            S.ticket?.mode || S.ticket?.stamps.length
              ? btn('ticket', 'Standby pass')
              : btn('guide', 'Follow my ticket', 'parts', 'primary'),
            room.id === 1 ? btn('welcome', 'Replay welcome') : btn('flyleaf', 'The first guestbook page'),
            btn('tips', 'Get a hint'),
            btn('history', 'History and commands'),
          ) +
          (S.physicalJungle
            ? ''
            : '<fieldset class="mouse-options crossings"><legend>Jungle crossings</legend>' +
              '<div><label><input type="radio" name="crossing" value="manual" id="manualCrossing"><span>Manual</span></label>' +
              '<label><input type="radio" name="crossing" value="straight" id="straightCrossing"><span>Straight</span></label></div>' +
              '<p id="crossingHelp" aria-live="polite"></p></fieldset>') +
          '<div class="mix">' +
          levelControl('volume', 'Music') +
          levelControl('effects', 'Effects') +
          levelControl('voices', 'Voices') +
          '<label>Score<select id="track" aria-label="Soundtrack"><option value="auto">By location</option>' +
          Object.entries(tracks)
            .map(([key, label]) => '<option value="' + key + '">' + esc(label) + '</option>')
            .join('') +
          '</select></label>' +
          '<div class="guestMix"><label for="guestVoice">Guest</label><select id="guestVoice" aria-label="Guest thoughts"><option value="0">Bright voice</option><option value="1">Deep voice</option><option value="quiet">Captions only</option><option value="off">Thoughts off</option></select>' +
          '<button type="button" id="guestSample" aria-label="Preview guest voice" title="Preview guest voice"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 3v18L21 12Z"/></svg></button></div><div id="guestLine" role="status" hidden></div>' +
          '</div>' +
          ($('#audio').getAttribute('aria-pressed') === 'false'
            ? para('Sound is off. Close Help and tap the speaker to hear the game.')
            : '') +
          (!touch || matchMedia('(any-pointer: fine)').matches ? mouseOptions() : '') +
          '<details open><summary>Move and explore</summary>' +
          para(
            touch
              ? 'Drag to look around. Push the stick to walk. Push it to the edge to run. Tap the camera beside the speaker to switch views.'
              : 'W walks forward, S steps back and A/D sidestep. Arrow keys also work. Shift runs. Q turns left, E turns right. Scroll to zoom.',
          ) +
          para(
            touch
              ? 'Tap a path or a compass direction to walk. Steer or tap Stop walking to take over. Tap the compass center for the map.'
              : 'Click an object or a player to interact. Click a compass direction to walk, or its center for the map. Steer or press Escape to stop.',
          ) +
          para(
            touch
              ? 'Tap the place name to see nearby objects and people. In the jungle, watch for landmarks.'
              : 'Click the place name to look around. Press F or Space for the nearby action. V changes your view. In the jungle, watch for landmarks.',
          ) +
          '</details>' +
          '<details><summary>Use objects</summary>' +
          para(
            'You can carry six parts. ' +
              (touch
                ? 'Tap a slot to inspect an item and try an action.'
                : 'Click a slot or press 1–6 to inspect an item and try an action.') +
              ' Drag a part onto another part, a machine or a guest to see your options.',
          ) +
          para(
            'Pair two different parts of the same tier to build something new. Open your notebook for clues and recipes.',
          ) +
          '</details>' +
          '<details><summary>Talk and play together</summary>' +
          para(
            'Tap the online count to find a crew. Leave notes in the guestbook at the port or on copper plates in the jungle. ' +
              (touch ? 'Tap the speech bubble to talk.' : 'Click Talk or press T to speak nearby.') +
              ' Yell reaches farther. Tap the hand to wave or dance. Choose a guest to whisper or share a part. Drag a part onto someone to toss it.',
          ) +
          '</details>' +
          '<details><summary>Shortcuts and classic commands</summary>' +
          para(
            touch
              ? 'Tap the speech bubble and change Say to Command. Typed directions cross instantly.'
              : 'L looks around. M opens the map, G the notebook, P your profile and H this guide. Use Enter or / to type a command. Typed directions cross instantly.',
          ) +
          [
            'LOOK',
            'W',
            'TAKE gwingus',
            'INSPECT #1',
            'ATTACH #1 TO #2',
            'SPLIT #1',
            'PRESS #1',
            'THINK ABOUT #1',
            'KICK #1',
            'AIM #1 AT wall',
            'PUT #1 IN slot',
            'READ #1',
            'GIVE #1 TO Sol',
            'DROP #1',
            'SHUFFLE 1 2',
            'INVENTORY',
            'WAVE',
            'DANCE',
            'SAY hello',
            'RETURN TO PORT',
          ]
            .map((t) => '<p class="route">' + t + '</p>')
            .join('') +
          '</details>'
    }
    dlg.classList.toggle('wide', wide)
    dlg.dataset.page = page
    dlg.dataset.subject =
      page === 'site' ||
      page === 'feed' ||
      page === 'apply' ||
      page === 'up' ||
      (page === 'input' && ['guess', 'coordinates', 'chat'].includes(payload) && room.site)
        ? 'site'
        : page === 'floor'
          ? 'floor'
          : page === 'player'
            ? 'guest'
            : 'self'
    dlg.dataset.target = payload ?? ''
    panel.innerHTML =
      lab(sub) +
      '<h2 id="panelTitle">' +
      esc(h) +
      '</h2>' +
      body +
      '<div role="status" class="feedback" data-kind="' +
      esc(keep ? last.dataset.kind : '') +
      '">' +
      esc(msg) +
      '</div>'
    // A room update can arrive halfway through a line. Keep the nodes
    // tied to playback so highlighting and the Stop button stay in sync.
    if (lastVerse) {
      const next = panel.querySelector('[data-verse]')
      if (next?.dataset.verse === lastVerse.dataset.verse) next.replaceWith(lastVerse)
    }
    if (playing) {
      const current = playing.button
      const next = [...panel.querySelectorAll('[data-op=replay]')].find(
        (button) => button.dataset.arg === current.dataset.arg,
      )
      if (next) next.replaceWith(current)
      else playing()
    }
    if (focused?.op) {
      const restore = [...panel.querySelectorAll('[data-op]')].find(
        (b) => b.dataset.op === focused.op && b.dataset.arg === focused.arg,
      )
      restore?.focus({ preventScroll: true })
    }
    if (refresh)
      for (const label of panel.querySelectorAll('details summary'))
        label.parentElement.open = expanded.includes(label.textContent)
    if (!dlg.open) dlg.showModal()
    else if (!refresh) $('#close').focus({ preventScroll: true })
    dlg.scrollTop = top
    if ($('#viewer'))
      inspect(page === 'robot' ? 116 : page === 'item' ? bag[payload] : room.items[payload], $('#viewer'))
    if ($('#volume')) {
      bindMouseOptions(panel)
      endSample = bindVoice($, tune)
      function chooseCrossing() {
        $('#straightCrossing').checked = !!S.straight
        $('#manualCrossing').checked = !S.straight
        $('#crossingHelp').textContent = S.straight
          ? 'Walk straight through the mist. Stop or turn back at any point.'
          : 'Steer around bends yourself or choose Follow trail for automatic turns.'
      }
      if (!S.physicalJungle) chooseCrossing()
      for (const button of panel.querySelectorAll('input[name="crossing"]')) {
        button.onchange = () => {
          S.straight = button.value === 'straight'
          localStorage.meridianJungle = button.value
          chooseCrossing()
        }
      }
      $('#track').value = song()
      $('#track').onchange = (e) => song(e.target.value)
      for (const [slider, channel] of [
        [$('#volume'), 'music'],
        [$('#effects'), 'effects'],
        [$('#voices'), 'voices'],
      ]) {
        const showLevel = () => {
          const percent = Math.round(slider.valueAsNumber * 100) + '%'
          slider.nextElementSibling.textContent = percent
          slider.setAttribute('aria-valuetext', percent)
        }
        slider.value = tune(undefined, channel)
        showLevel()
        slider.oninput = () => {
          tune(slider.valueAsNumber, channel)
          showLevel()
        }
      }
      $('#effects').onchange = () => {
        endSample?.()
        sample()
      }
    }
    if (page === 'history') {
      const l = $('.log')
      const selected = Number.isInteger(payload) && l.children[payload]
      if (selected) {
        selected.classList.add('selected')
        l.scrollTop = selected.offsetTop - l.firstElementChild.offsetTop
      } else {
        l.scrollTop = l.scrollHeight
        if (!refresh && !touch) panel.querySelector('input').focus({ preventScroll: true })
      }
    }
    if (page === 'crew') register.clock(panel)
    if (page === 'writing' && !touch) panel.querySelector('[name=text]').focus({ preventScroll: true })
    if (page === 'input' && !(['guess', 'coordinates', 'teleport'].includes(payload) && touch))
      panel.querySelector('input').focus({ preventScroll: true })
  }
  function logLine(m) {
    return (
      '<div class="' +
      esc(m.kind) +
      '">' +
      (m.from ? '<b>' + esc(m.from) + '</b> ' : '') +
      esc(m.text) +
      '</div>'
    )
  }
  function noteHeading(n) {
    const place = S.pack.seen.find((r) => r.id === n.room)?.title
    return place && place !== n.title && !wilderness(n.room) ? n.title + ' · ' + place : n.title
  }
  function noteList(arr) {
    return arr
      .map(
        (n) =>
          '<section class="card inscribed">' +
          lab(noteHeading(n)) +
          para(n.text) +
          replayButton(n) +
          '</section>',
      )
      .join('')
  }
  function markerNotes(notes) {
    const markers = notes
      .filter((n) => n.title.startsWith('Marker '))
      .sort((a, b) => a.title.localeCompare(b.title))
    const verses = notes.filter((n) => n.title.startsWith('Stone voice · '))
    return (
      title('Your notebook · ' + markers.length + ' / 9 markers · ' + verses.length + ' / 4 verses') +
      noteList([...markers, ...verses])
    )
  }
  function mapView() {
    const room = S.room
    if (wilderness(room.id)) return card(surveyPlot(S, esc))
    return (
      card(
        lab(room.region + ' · ' + room.title) +
          surveyPlot(S, esc, fullDeck, S.target == null ? null : steps(S.target)) +
          row(
            btn('scale', fullDeck ? 'Zoom in' : 'Whole deck'),
            btn('chart', $('#streetmap').hidden ? 'Show streets on compass' : 'Compass only'),
          ),
      ) + para('North is up. Choose a visited place to plan a walk.')
    )
  }
  panel.onclick = (e) => {
    const el = e.target.closest('[data-op]')
    if (!el || el.disabled) return
    const op = el.dataset.op,
      a = el.dataset.arg,
      slot = '#' + (activeSlot + 1)
    if (op === 'replay') {
      const note = S.pack.notes.find((n) => n.voice === a || n.vision === a)
      if (!note) return
      const stop = playing
      stop?.()
      if (note.vision) return recall(note)
      if (stop?.button === el) return
      const end = () => {
        el.textContent = 'Replay voice'
        delete el.dataset.playing
        if (playing?.button === el) playing = null
      }
      const cancel = replayVoice(note.voice, end)
      if (cancel) {
        playing = cancel
        playing.button = el
        el.textContent = 'Stop voice'
        el.dataset.playing = 'true'
      } else {
        el.textContent = 'Sound off'
        setTimeout(() => {
          if (!el.dataset.playing) end()
        }, 1700)
      }
      return
    }
    if (op === 'welcome') {
      dlg.close()
      welcome()
      return
    }
    if (op === 'guide') {
      guide(a)
      dlg.close()
      return
    }
    if (op === 'cancel') return back()
    const bookOp = { eraseNote: 'erase', hideNotes: 'hide', showNotes: 'show' }[op]
    if (bookOp) return send({ t: 'book', token: S.token, room: S.room.id, op: bookOp, id: a })
    const radio = { makeCall: 'start', standDown: 'leave', answerCall: 'join' }[op]
    if (radio) return send({ t: 'crew', token: S.token, op: radio, id: a, plan: a })
    if (op === 'tab') {
      tab = a
      open('notebook', null, true)
      dlg.scrollTop = 0
      return
    }
    if (op === 'focus') return go('think ' + slot + ' at ' + a)
    if (op === 'scale') {
      fullDeck = !fullDeck
      return open('map', null, true)
    }
    if (op === 'chart') {
      toggleChart()
      return open('map', null, true)
    }
    if (op === 'digit') {
      sample('key')
      return dial(el.form, a)
    }
    if (op === 'aimHere') return go('aim #' + (+a + 1) + ' at ' + (S.room.id === 238 ? 'roots' : 'wall'))
    if (op === 'syllable') {
      sample('key')
      const guess = $('[data-form="guess"] input')
      const size = S.room.device.detail.split(' · ')[0].replaceAll(' ', '').length
      guess.value = a === '/' ? '' : a === '-' ? guess.value.slice(0, -2) : (guess.value + a).slice(0, size)
      return
    }
    if (op === 'cmd' || op === 'repeat') return go(a, op === 'repeat')
    if (op === 'action') {
      const id = a.slice(1)
      if (id === 'feed' || id === 'up') return open(id)
      return open('input', id)
    }
    if (op === 'tip') {
      tip = +a
      return open('tips', null, false, true)
    }
    if (op === 'floor' || op === 'item' || op === 'route') return open(op, +a)
    if (op === 'experiment') {
      if (a === 'think' && S.pack.bag[activeSlot] === 58) return open('focus')
      if (a === 'self') return go('think ' + slot)
      if (a === 'aim') return open('aim')
      return go(a + ' ' + slot)
    }
    if (op === 'swap') return go('shuffle ' + slot + ' #' + (+a + 1))
    if (op === 'join') return go('attach ' + slot + ' to #' + (+a + 1))
    if (op === 'target' || op === 'aimslot')
      return go('aim ' + slot + ' at ' + (op === 'target' ? a : '#' + (+a + 1)))
    if (op === 'sendUp') return go('aim #' + (+a + 1) + ' up')
    if (op === 'insert') return go('feed #' + (+a + 1))
    if (op === 'throwTo') return player(a) ? go('throw ' + slot + ' to ' + a) : open('room')
    if (op === 'present' || op === 'giveTo') {
      const u = player(op === 'present' ? arg : a)
      if (!u) return open('room')
      return go('give ' + (op === 'present' ? '#' + (+a + 1) : slot) + ' to ' + u.id)
    }
    if (op === 'whisper') {
      pending = player(a)?.id
      return open('input', 'whisper')
    }
    if (op === 'color') {
      selectedColor = +a
      for (const b of panel.querySelectorAll('.inks button')) b.classList.toggle('current', b === el)
      return
    }
    if (op === 'pin' || op === 'clear' || op === 'walk') {
      navigate(op === 'clear' ? null : +a, op === 'walk')
      dlg.close()
      return
    }
    if (op === 'home') return location.assign('/')
    if (op === 'source') return location.assign('/source.tar.gz')
    if (op === 'invite') {
      window.open(location.origin + location.pathname, '_blank', 'noopener')
      return
    }
    open(op, a)
  }
  function filter(text) {
    const query = text.trim().toLowerCase()
    for (const group of panel.querySelectorAll('#visited section')) {
      const district = group.getAttribute('aria-label')
      for (const b of group.querySelectorAll('button')) {
        // Guests who learned a code on the Ceeveese can still look it up.
        const code = /^\d{1,3}$/.test(query) && Number(b.dataset.arg) === Number(query)
        b.hidden = !code && !(b.textContent + ' ' + district).toLowerCase().includes(query)
      }
      group.hidden = !group.querySelector('button:not([hidden])')
    }
    for (const card of panel.querySelectorAll('#notes .card'))
      card.hidden = !card.textContent.toLowerCase().includes(query)
  }
  panel.oninput = (e) => {
    if (e.target.form?.dataset.form === 'note')
      e.target.form.querySelector('output').textContent = e.target.value.length + ' / ' + e.target.maxLength
    if (e.target.form?.classList.contains('dial')) {
      sample('key')
      return dial(e.target.form)
    }
    if (['filter', 'search'].includes(e.target.form?.dataset.form)) filter(e.target.value)
  }
  panel.onsubmit = (e) => {
    e.preventDefault()
    const form = e.target,
      f = form.dataset.form,
      v = form.elements.text?.value?.trim()
    if (f === 'note') {
      if (v)
        send({
          t: 'book',
          op: 'sign',
          room: S.room.id,
          token: S.token,
          text: v,
          previous: form.dataset.previous,
        })
      return
    }
    if (f === 'profile') {
      send({
        t: 'profile',
        color: selectedColor,
        name: form.elements.alias.value,
        consent: form.elements.consent.checked,
      })
      dlg.close()
      return
    }
    if (f === 'filter' || f === 'search') return filter(v)
    if (!v) return
    if (f === 'coordinates' && !/^\d{4} \d{3} \d{4}$/.test(v)) return
    if (f === 'teleport' && !/^\d{1,3}$/.test(v)) return
    if (f === 'terminal') {
      terminal(v)
      form.elements.text.value = ''
      return
    }
    const target = player(arg)
    const text = {
      aim: 'aim #' + (activeSlot + 1) + ' at ' + v,
      whisper: 'whisper ' + v + ' to ' + pending,
      chat: 'say ' + v,
      loud: 'yell ' + v,
      think: 'think ' + v,
      guess: 'yell ' + v,
      coordinates: formatCoordinate(v),
      teleport: 'teleport ' + v,
      give: 'give ' + v + ' crackers to ' + target?.id,
      focus: 'think #' + (activeSlot + 1) + ' at ' + v,
    }[f]
    if (f === 'guess') {
      cmd(text)
      form.elements.text.value = ''
      if (!touch) form.elements.text.focus({ preventScroll: true })
      return
    }
    if (text) go(text, f === 'coordinates')
  }
  return {
    open,
    steps,
    dismiss() {
      if (!dlg.open) {
        clearInterval(radioTimer)
        endSample?.()
        endSample = undefined
        playing?.()
        heard = null
        readingSize.disconnect()
        dlg.removeAttribute('data-memory')
        if (view === 'thought') panel.replaceChildren()
        view = null
        nextLetters = null
        trail.length = 0
        dlg.removeAttribute('aria-describedby')
        delete dlg.dataset.side
        delete dlg.dataset.page
      }
    },
    signed(m) {
      if (!dlg.open || S.room.id !== m.room) return
      const page = { sign: 'writing', erase: 'removal', hide: 'hiding' }[m.op]
      if (page && view === page) {
        back()
        dlg.scrollTop = 0
      }
    },
    outcome(type, event) {
      if (!dlg.open) return
      if (type === 'letters' && view === 'input' && arg === 'guess') nextLetters = event.fresh
      if (
        type === 'wordwin' &&
        S.room.id === 291 &&
        (view === 'site' || (view === 'input' && arg === 'guess'))
      )
        dlg.close()
      if (type === 'scatter' && view === 'input' && arg === 'coordinates') {
        const f = $('[data-form="coordinates"] input')
        if (!f) return
        f.setAttribute('aria-invalid', 'true')
        if (!touch) {
          f.focus({ preventScroll: true })
          f.select()
        }
      }
    },
    feedback(m) {
      if (!dlg.open) return
      if (view === 'site' && m.voice) {
        heard = { ...m, room: S.room.id }
        if ($('.feedback')) $('.feedback').textContent = ''
        open('site', null, true)
        dlg.scrollTop = 0
        return
      }
      if (view === 'history') {
        const el = $('.log')
        el.insertAdjacentHTML('beforeend', logLine(m))
        while (el.children.length > 120) el.firstChild.remove()
        if (!el.querySelector('.selected')) el.scrollTop = el.scrollHeight
      } else if ($('.feedback')) {
        const msg = $('.feedback')
        if (
          m.kind === 'discovery' &&
          [...panel.querySelectorAll('.inscription')].some((n) => n.textContent.endsWith(m.text))
        )
          return
        msg.dataset.kind = m.kind
        msg.textContent = (m.from ? m.from + ' · ' : '') + m.text
      }
    },
    refresh(type) {
      if (!dlg.open) return
      if (type === 'pack' && view === 'site' && S.room.site && /^(read |look |statue)/.test(S.room.site[1])) {
        open('site', null, true)
        if (
          $('.inscription') &&
          $('.feedback')?.textContent ===
            S.pack.notes.findLast((n) => n.room === S.room.id && n.title === S.room.device.record)?.text
        )
          $('.feedback').textContent = ''
      }
      if (type === 'room' && view === 'input' && arg === 'guess' && $('#wordMask')) {
        if (!S.room.device.actions.some((pair) => pair[1] === ':guess')) return open('site', null, true)
        const { mask, detail } = S.room.device
        const node = $('#wordMask')
        if (node.textContent !== mask) {
          node.innerHTML = letterTiles(mask, nextLetters || [])
          $('#guessHint').textContent = promptGuess(mask)
        }
        nextLetters = null
        $('#wordClock').textContent = detail.split(' · ')[1] || ''
      }
      // Winning sends the celebration before the room snapshot of the return.
      if (view === 'win') {
        shownRoom = S.room.id
        return
      }
      if (shownRoom !== S.room.id) return dlg.close()
      if (view === 'ticket' && ['ticket', 'room', 'pack'].includes(type)) return open(view, arg, true)
      if (type === 'online') {
        if (view === 'crew') open(view, arg, true)
        if (view === 'player' && $('#localCrew')) $('#localCrew').innerHTML = register.crewByGuest(arg)
        if (view === 'profile') $('.radioLink').textContent = register.callLabel()
      }
      if (type === 'room') {
        if (view === 'floor' && shownFloor !== S.room.items.join()) {
          dlg.close()
          toast('The items here changed. Pick again.')
          return
        }
        if (dockWalls[S.room.id]) {
          if (view === 'feed' && S.room.device.stage) return open('site', null, true)
          if (view === 'item' || view === 'useHere') return open(view, arg, true)
        }
        if (['site', 'room', 'robot', 'floor', 'book', 'departures'].includes(view)) open(view, arg, true)
      }
      if (type === 'visitors') {
        if (view === 'profile') $('#companions').innerHTML = nearby()
        if (
          (view === 'player' && !player(arg)) ||
          (view === 'useHere' && arg.pid && !player(arg.pid)) ||
          (view === 'input' && arg === 'whisper' && !player(pending))
        ) {
          dlg.close()
          toast('That guest has left.')
          return
        }
        if (['room', 'give', 'item', 'aim'].includes(view)) open(view, arg, true)
      }
      if (
        type === 'pack' &&
        shownBag !== S.pack.bag.join() &&
        [
          'combine',
          'aim',
          'item',
          'give',
          'feed',
          'up',
          'useHere',
          'arrange',
          'player',
          'focus',
          'apply',
        ].includes(view)
      ) {
        dlg.close()
        toast('Your pack changed. Choose an object again.')
      }
    },
  }
}
