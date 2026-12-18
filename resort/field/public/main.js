import { island } from './island.js'
import { lookControls } from './look.js'
import { directManipulation } from './gestures.js'
import { boundary, lead } from './paths.js'
import { track } from './chart.js'
import {
  applyDistrict,
  wilderness,
  bearing,
  cardinal,
  directions,
  nearest,
  portalSide,
  portalPlane,
  constrain,
  freeStep,
  trailTurn,
  offset,
  speed,
  pace,
  side,
} from './layout.js'
import { boarding, landingSound } from './passage.js'
import { lookIn, lookOut, liftButtons } from './lift.js'
import {
  ride,
  sync,
  pick,
  district,
  rebuild,
  draw,
  flash,
  discovery,
  lowerDevice,
  bubble,
  thumbnail,
  inspect,
} from './view.js'
import { armSound, playCue, music, tune } from './sound.js'
import { spokenWords } from './speech.js'
import { lostSlots } from './response.js'
import { menus } from './menus.js'
import { standby } from './ticket.js'
import { resortWelcome } from './welcome.js'

const $ = (s) => document.querySelector(s),
  dlg = $('dialog'),
  cover = $('#cover'),
  promptBar = $('#prompt'),
  field = $('#command'),
  canvas = $('#scene')
const paths = {
  history: 'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',
  back: 'M20 12H4m7-7-7 7 7 7',
  talk: 'M4 4h16q2 0 2 2v10q0 2-2 2H10l-6 4v-4q-2 0-2-2V6q0-2 2-2Zm3 6h.2m4.7 0h.2m4.7 0h.2',
  gesture:
    'M2 8l3-5m-4 8L0 9m20-6 2 3M8 12 5 7q-1-2 1-2l5 6-3-7q0-2 2-1l4 7-2-7q1-2 2-1l4 9-1-5q1-2 2 0l2 7a7 7 0 0 1-11 8l-7-6q-1-2 1-2l5 2m5-3q-4 1-3 5',
  book: 'M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15',
  eye: 'M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3V5Zm7-3v17m6 3V5',
  sound: 'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M2 9h4l5-5v16l-5-5H2zM16 9l6 6m0-6-6 6',
  terminal: 'M4 5l7 7-7 7m9 0h8',
  send: 'M4 13 20 4l-6 16-3-7zM11 13l9-9',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14m0 3v.2',
  view: 'M3 9V4h5M16 4h5v5m0 6v5h-5M8 20H3v-5M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  close: 'M5 5l14 14M19 5 5 19',
  go: 'M5 5c-3 1-3 8-2 10l5-1c2-3 1-10-3-9ZM4 18l5-1v2q-2 4-5 1ZM17 2c3 1 4 8 3 10l-5-1c-2-3-2-10 2-9Zm2 13-5-1v2q2 4 5 1Z',
}
const icon = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  paths[name] +
  '"/></svg>'
for (const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon)
const S = {
  id: null,
  room: null,
  pack: null,
  token: 0,
  pos: null,
  // Ground movement and the guest use heading. Only the camera and
  // view-relative UI see the extra yaw from a left-button drag.
  heading: 0,
  orbit: 0,
  get yaw() {
    return this.heading + this.orbit
  },
  pitch: 0.03,
  first: false,
  physicalJungle: island.plan.physicalJungle,
  straight: !island.plan.physicalJungle && localStorage.meridianJungle === 'straight',
  zoom: 7.1,
  visitors: [],
  calls: [],
  log: [],
  target: null,
}
const catalog = await fetch('/items.json').then((r) => r.json())
let ws,
  toastTimer,
  currentAction,
  previousSlots = 'empty',
  lastAction = '',
  joyX = 0,
  joyY = 0,
  padId,
  online = 0,
  leaving = false,
  walking = null
const hosted = location.pathname === '/play'
let key = hosted ? undefined : sessionStorage.meridian || localStorage.meridian
let previous
// Keep R as a secondary binding for returning guests. Each turn direction
// counts once, even when both keys for the same direction are held.
const rightTurn = ['e', 'r']
const turns = ['q', ...rightTurn]
const steeringKeys = ['a', 's', 'd', 'w', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', ...turns]
const interactKey = 'f'
const keys = new Set(),
  history = []
let cursor = 0
const send = (m) => {
  if (ws?.readyState === 1 && S.id) ws.send(JSON.stringify(m))
}
function cmd(text, check = true) {
  if (!S.id) return
  lowerDevice()
  if (check && directions.includes(text)) return travel(text)
  if (/^lift\b/i.test(text)) walking = null
  if (check && /^take\s+[#1-6]/i.test(text)) send({ t: 'cmd', text, token: S.token, floor: S.room.items })
  else send({ t: 'cmd', text, token: S.token, bag: check ? S.pack?.bag : undefined })
}
function toast(text, lifetime = 4000) {
  clearTimeout(toastTimer)
  $('#notice').textContent = text
  toastTimer = setTimeout(() => ($('#notice').textContent = ''), lifetime)
}
// Long discoveries can run to several paragraphs. Keep the preview short
// enough to leave the player visible, and link it to this exact entry.
const clippedLines = new ResizeObserver((entries) => {
  // Write only on the next frame. Adding the disclosure also resizes
  // the region reserved for labels in WebKit.
  requestAnimationFrame(() => {
    const measured = entries.map(({ target }) => [target, target.scrollHeight > target.clientHeight + 2])
    for (const [target, clipped] of measured) target.parentElement?.classList.toggle('clipped', clipped)
  })
})
function log(text, kind = 'info', from, quiet = false, voice, replace) {
  const entry = { text, kind, from }
  S.log.push(entry)
  if (S.log.length > 120) S.log.shift()
  if (quiet) return
  const line = document.createElement('span')
  const copy = document.createElement('i')
  if (from) {
    const b = document.createElement('b')
    b.textContent = from + ' '
    copy.append(b)
  }
  // The notebook and History keep the full stage directions. A voice in
  // the world gets a compact, legible transcript of the actual words.
  const spoken = voice ? spokenWords(voice, text) : text
  copy.append(document.createTextNode(spoken))
  line.append(copy)
  line.className = kind
  if (!from && /^(Taken · |Assembled · )/.test(text)) line.classList.add('receipt')
  if (voice) line.classList.add('recited')
  line.entry = entry
  if (kind === 'discovery' && text.length > 130) line.classList.add('passage')
  const list = $('#transcript')
  list.append(line)
  clippedLines.observe(copy)
  const remove = (el) => {
    clippedLines.unobserve(el.firstElementChild)
    el.remove()
  }
  if (replace === 'court') {
    line.dataset.run = 'court'
    for (const prev of list.querySelectorAll('[data-run=court]:not(:last-child)')) remove(prev)
  }
  if (line.classList.contains('passage')) {
    for (const older of list.querySelectorAll('.discovery:not(:last-child)')) remove(older)
  }
  while (list.children.length > 3) remove(list.firstChild)
  setTimeout(
    () => {
      if (line.isConnected) remove(line)
    },
    voice ? 18500 : kind === 'discovery' ? 12500 : kind === 'chat' || kind === 'private' ? 9000 : 5600,
  )
}
function terminal(text) {
  const s = text.trim()
  if (!s) return
  if (history.length >= 80) history.shift()
  history.push(s)
  cursor = history.length
  log('› ' + s, 'input', null, true)
  if (s === 'v' || s === 'camera') cameraMode()
  else cmd(s, false)
}
const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0
const ui = menus({
  $,
  touch,
  S,
  cmd,
  send,
  terminal,
  toast,
  catalog,
  icon,
  thumbnail,
  inspect,
  tune,
  guide: (op) => pass.change(op),
  welcome: () => welcome.replay(),
  sample: (what = 'ready') => playCue(what),
  recall: (note) => {
    // Replaying a memory stays entirely on this device. No new turn,
    // discovery, public gesture or machine activation.
    const vision = note?.vision ?? S.thought?.vision
    if (!vision) return
    if (note)
      readVision({
        thought: { source: vision === 'port' ? 'platform' : 'echo' },
        title: note.title,
        text: note.text,
      })
    S.thought = { room: S.room.id, id: S.id, what: 'recall', vision }
    flash(S.thought)
  },
  preview: (what, props) =>
    flash(
      what === 'observe'
        ? { t: 'moment', cue: 'reading', room: S.room.id, local: true }
        : { room: S.room.id, id: S.id, what, ...props },
    ),
  navigate: (target, start) => {
    walking = null
    S.target = target
    if (start) {
      const path = ui.steps(target)
      if (path?.length) travel(path[0], target)
      else toast('That route is no longer open.')
    }
  },
  close: () => dlg.close(),
})
const pass = standby({ $, S, ui, send, catalog, toast })
const welcome = resortWelcome({
  $,
  S,
  pass,
  steeringKeys,
  stopWalking() {
    walking = null
    resetControls()
  },
})
const clearDrag = directManipulation({ pack: $('#pack'), ui, S, pick, toast })
function readVision(line) {
  walking = null
  clearDrag()
  resetControls()
  if (!promptBar.hidden) promptVisible(false)
  S.reading = line
  ui.open('thought', line)
}
function inventory() {
  const bag = S.pack.bag,
    key = bag.join() + '|' + (S.pack.warm?.join() || '')
  if (previousSlots === key) return
  previousSlots = key
  $('#pack').hidden = !bag.length
  clearDrag()
  $('#pack').replaceChildren()
  for (let i = 0; i < 6; i++) {
    const k = bag[i],
      item = catalog[k],
      el = document.createElement('button')
    if (item) {
      el.className = 'has'
      el.dataset.item = k
      el.dataset.tier = item.tier ?? 'special'
      const img = new Image()
      img.src = thumbnail(k)
      img.alt = ''
      el.append(img)
      const rank = document.createElement('span')
      rank.className = 'rank'
      rank.ariaHidden = 'true'
      rank.textContent = item.tier ? 'T' + item.tier : '✦'
      el.append(rank)
    }
    el.title = el.ariaLabel =
      i + 1 + ' · ' + (item ? item.name + ' · ' + (item.tier ? 'Tier ' + item.tier : 'Special') : 'Empty')
    const warm = S.pack.warm?.[i]
    if (warm) el.title = el.ariaLabel = el.title + ' · Ready in ' + warm + (warm === 1 ? ' turn' : ' turns')
    el.insertAdjacentHTML('beforeend', '<em>' + (i + 1) + '</em>')
    if (item) el.onclick = () => ui.open('item', i)
    else el.disabled = true
    $('#pack').append(el)
  }
}
function travel(d, follow = null) {
  if (!S.room || !S.room.exits[d] || leaving) return
  const road = S.room.roads?.[d]
  if (!road) {
    // Boarding, lifts and other non-spatial exits remain machine actions.
    walking = null
    leaving = true
    cmd(d, false)
    setTimeout(() => (leaving = false), 650)
    return
  }
  const c = cardinal[d],
    p = S.pos
  const across = Math.abs(c.x * p.z - c.z * p.x)
  walking = { from: S.room.id, to: road.id, d, follow, road, center: across > 1.5, freeLook: false }
}
function steerToGate(p, dt) {
  const trip = walking
  if (!trip) return
  const c = cardinal[trip.d],
    here = S.room
  const arriving = trip.crossed && here.id === trip.to
  const road = arriving && trip.road.curve ? trip.road : here.roads?.[arriving ? c.back : trip.d]
  if (
    !road ||
    road.id !== (arriving && !trip.road.curve ? trip.from : trip.to) ||
    (!arriving && here.id !== trip.from)
  ) {
    walking = null
    return
  }
  if (trip.center && Math.hypot(p.x, p.z) < 0.24) trip.center = false
  const goal = arriving ? -3.78 : trip.center ? 0 : boundary(road) + 2
  const depth = p.x * c.x + p.z * c.z
  const ahead = trip.center || !road.bend ? goal : Math.min(goal, depth + 2.15)
  const right = trip.center ? 0 : arriving ? -offset(road, -ahead) : offset(road, ahead)
  const dx = ahead * c.x - c.z * right - p.x,
    dz = ahead * c.z + c.x * right - p.z
  const len = Math.hypot(dx, dz)
  if (arriving && len < 0.105) {
    walking = null
    if (trip.follow !== null && trip.follow !== here.id && trip.follow === S.target) {
      const path = ui.steps(trip.follow)
      if (path?.length && here.roads[path[0]]) travel(path[0], trip.follow)
      else {
        S.target = null
        toast('The route has closed.')
      }
    }
    return
  }
  if (!len) return
  if (!trip.freeLook) {
    const target = trip.center || (road.bend && len > 0.5) ? Math.atan2(dx, -dz) : c.angle
    const turn = Math.atan2(Math.sin(target - S.heading), Math.cos(target - S.heading))
    const delta = Math.sign(turn) * Math.min(Math.abs(turn) * (1 - Math.exp(-dt * 7)), dt * 3.35)
    S.heading += delta
    if (look.looking) S.orbit -= delta
  }
  const step = Math.min(1, (dt * speed) / len)
  return [dx * step, dz * step]
}
function rose() {
  const el = $('#exits')
  el.replaceChildren()
  for (const [d, info] of Object.entries(cardinal)) {
    const to = S.room.exits[d],
      piece = document.createElement(to ? 'button' : 'span')
    piece.className = d
    piece.textContent = d
    if (to) {
      piece.title = piece.ariaLabel = bearing(S.room, d)
      piece.onclick = () => travel(d)
    }
    el.append(piece)
  }
}
function sceneClick(o) {
  if (S.welcome) return
  if (o.kind === 'register') ui.open(o.page)
  else if (o.kind === 'gate') travel(o.d)
  else if (o.kind === 'guest') ui.open('player', o.pid)
  else if (o.kind === 'site') {
    const action = liftButtons(S.room.id, S.room.device.cab, S.pack)
    if (action.command === 'lift join') cmd(action.command)
    else ui.open('site')
  } else if (o.kind === 'robot') ui.open('robot')
  else if (o.kind === 'take') ui.open('floor', o.i)
}
// A transfer is authoritative immediately. Hold only the short outgoing
// portion of the trip on this client. Apply the ordered WebSocket messages
// under cover, so the actual destination renders before the doors reopen.
let crossingTrip = null
let landing = null,
  nextSync = 0
function clearLanding() {
  if (!landing) return
  clearTimeout(landing.retry)
  clearTimeout(landing.reconnect)
  landing = null
}
// Travel has already been committed on the server. Missing messages only
// require a fresh snapshot of this player, never another use of the lift.
function watchLanding(trip) {
  clearLanding()
  landing = trip
  trip.retry = setTimeout(() => send({ t: 'resync' }), 1700)
  trip.reconnect = setTimeout(() => {
    if (landing === trip) ws.close()
  }, 5500)
}
function receive(m) {
  if (m.t === 'room') m.received ??= performance.now() / 1000
  if (landing) {
    if (m.t === 'position') landing.position = m.room
    if (m.t === 'room') landing.address = m.id
    if (
      m.t === 'frame' &&
      m.room === landing.address &&
      m.room === landing.position &&
      (!landing.to || m.room === landing.to)
    ) {
      landing.ready = true
      clearLanding()
    }
  }
  if (crossingTrip?.pending) {
    if (m.t === 'fx' && m.what === 'feed' && crossingTrip.sail) return deliver(m)
    crossingTrip.pending.push(m)
    if (crossingTrip.pending.length > 160) finishTrip()
    return
  }
  if (
    (m.t === 'voyage' || (m.t === 'fx' && m.id === S.id && m.what === 'depart' && m.trip)) &&
    !document.hidden &&
    S.room &&
    S.id
  ) {
    if (crossingTrip) finishTrip()
    // Someone else can call the capsule or complete a transfer while a
    // passenger is reading. Bookmark the private thought across the ride.
    const reading =
      dlg.open && dlg.dataset.page === 'thought' && S.thought
        ? { fx: S.thought, line: S.reading, scroll: $('#thoughtText').scrollTop }
        : null
    walking = null
    resetControls()
    clearDrag()
    if (dlg.open) dlg.close()
    if (!promptBar.hidden) promptVisible(false)
    crossingTrip = { pending: [], sail: m.trip === 'sail', to: m.to, reading }
    watchLanding(crossingTrip)
    try {
      ride.start(m, S.id, S.room, S.first)
    } catch (e) {
      console.warn('Travel preview unavailable', e)
      finishTrip()
    }
    return
  }
  if (m.t === 'win' && crossingTrip) {
    crossingTrip.win = m
    return
  }
  deliver(m)
}
function unpackTrip(trip) {
  if (!trip?.pending) return
  const pending = trip.pending
  trip.pending = null
  for (const m of pending) receive(m)
}
function finishTrip(discard = false) {
  if (!crossingTrip) return
  const previous = crossingTrip
  crossingTrip = null
  try {
    ride.close()
  } catch (e) {
    console.warn('Travel preview cleanup failed', e)
  }
  if (discard) clearLanding()
  else {
    if (!previous.ready && landing === previous) {
      // Skip acts immediately, even if a room packet is missing. Don't let
      // the old room accept input while we wait for the server to catch up.
      cover.hidden = false
      $('#loading').textContent = 'Opening the landing…'
      send({ t: 'resync' })
    }
    unpackTrip(previous)
    if (previous.win) receive(previous.win)
    else if (previous.reading && !dlg.open) {
      if (crossingTrip) crossingTrip.reading = previous.reading
      else {
        const { fx, line, scroll } = previous.reading
        readVision(line)
        $('#thoughtText').scrollTop = scroll
        S.thought = { ...fx, room: S.room.id, resumed: true }
        flash(S.thought)
      }
    }
  }
}
$('#passage button').onclick = () => finishTrip()
$('#liftAction').onclick = () => {
  if (S.room.id === 351) return travel(portalSide(S.room))
  const action = liftButtons(S.room.id, S.room.device.cab, S.pack)
  if (action.command) cmd(action.command)
}
$('#liftGo').onclick = () => cmd('lift go')
function connect() {
  const socket = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host)
  ws = socket
  socket.onopen = () => socket.send(JSON.stringify({ t: 'join', key, previous }))
  socket.onclose = (e) => {
    if (ws !== socket) return
    clearLanding()
    finishTrip(true)
    welcome.end()
    S.id = null
    leaving = false
    walking = null
    resetControls()
    dlg.close()
    $('#online').classList.remove('connected')
    $('#online span').textContent = e.code === 1013 ? 'Full' : 'Offline'
    cover.hidden = false
    $('#loading').textContent =
      e.code === 4001 ? 'This guest moved to another window. Reload to join again.' : 'Trying to reconnect…'
    if (hosted) {
      if ([4003, 4004, 4005, 4006].includes(e.code)) return location.replace('/?notice=' + e.code)
      if (e.code === 1006)
        fetch('/api/status', { cache: 'no-store' })
          .then((r) => (r.ok ? r.json() : null))
          .then((s) => {
            if (ws === socket && s && !s.account) location.replace('/?notice=4003')
          })
          .catch(() => {})
    }
    if (e.code !== 4001) setTimeout(connect, e.code === 1013 ? 7000 : 1400)
  }
  socket.onmessage = (e) => {
    if (socket === ws) receive(JSON.parse(e.data))
  }
}
function deliver(m) {
  switch (m.t) {
    case 'ticket':
      pass.update(m)
      break
    case 'hello':
      pass.hello(m.fresh)
      welcome.hello(m.fresh)
      S.id = previous = m.id
      if (!hosted) {
        key = m.key
        sessionStorage.meridian = key
        if (!localStorage.meridian) localStorage.meridian = key
      }
      $('#online').classList.add('connected')
      break
    case 'position': {
      clearDrag()
      const changed = S.pos?.room !== m.room
      if (m.via && S.pos && S.room?.roads?.[m.via]?.id === m.room) {
        // Keep locally predicted steps during a WebSocket round trip. The
        // offset changes but the world-space point under the boots does not.
        if (walking?.d === m.via && walking.to === m.room && walking.from === S.pos.room)
          walking.crossed = true
        const shift = side(m.via, S.room.roads[m.via].length)
        const nx = S.pos.x - shift.x,
          nz = S.pos.z - shift.z
        if (Math.hypot(nx - m.x, nz - m.z) < 2.6) {
          m.x = nx
          m.z = nz
          m.angle = S.pos.angle
        }
      }
      S.pos = m
      lastPose = ''
      S.token = m.token
      leaving = false
      if (changed && !m.via) {
        walking = null
        S.orbit = 0
        S.heading = m.angle
        S.pitch = m.room === 1 ? -0.008 : 0.084
        keys.clear()
        if (dlg.open) dlg.close()
      }
      break
    }
    case 'pack':
      if (m.guide !== S.pack?.guide) {
        S.freeLook = false
        S.stoppingGuide = false
        if (m.guide) walking = null
      }
      if (!m.riding) S.faceDoor = false
      else if (S.first && m.guide === 'board' && !S.pack?.riding && !S.freeLook) S.faceDoor = true
      if (m.losses?.length && S.pos && S.id && !document.hidden) {
        lostSlots(m.losses, catalog, thumbnail)
        for (const [index, loss] of m.losses.entries())
          flash({ what: 'loss', room: S.pos.room, id: S.id, index, count: m.losses.length, ...loss })
      }
      S.pack = m
      boarding(S.room, m)
      inventory()
      ui.refresh('pack')
      break
    case 'signed':
      ui.signed(m)
      break
    case 'online': {
      online = m.count
      const old = S.calls
      S.calls = m.calls || []
      S.radioOffset = m.now ? m.now - Date.now() : 0
      S.sunrise = ((m.now || Date.now()) - performance.now()) / 1000
      const crew = S.calls.length
      const prior = old.find((c) => c.id === S.id)
      const mine = S.calls.find((c) => c.id === S.id)
      const reply = mine && prior && mine.crew.find((u) => !prior.crew.some((p) => p.id === u.id))
      const fresh = S.calls.find((c) => c.id !== S.id && !old.some((u) => c.id === u.id))
      const answered =
        S.calls.some((c) => c.crew.some((u) => u.id === S.id)) &&
        !old.some((c) => c.crew.some((u) => u.id === S.id))
      if (S.room && !ride.active && !document.hidden && (reply || answered || (mine && !prior)))
        playCue('radio')
      if (!dlg.open && S.room && !ride.active) {
        if (reply) toast(reply.name + ' answered your crew call.')
        else if (fresh) toast(fresh.name + ' is looking for a crew · Players')
      }
      const button = $('#online')
      button.classList.toggle('calling', !!crew)
      button.querySelector('span').innerHTML =
        '<b>' + Number(online) + '</b> ' + (crew ? 'online · Crew' : 'online')
      button.setAttribute(
        'aria-label',
        online + ' online · Players and profile' + (crew ? ' · Crew call active' : ''),
      )
      ui.refresh('online')
      break
    }
    case 'room': {
      const entered = S.room?.id !== m.id
      // The custodian or another guest can refresh this street between
      // pointerdown and click. Leave an unchanged compass under the finger.
      const exitsChanged =
        entered || Object.keys(cardinal).some((d) => S.room.exits[d]?.id !== m.exits[d]?.id)
      // On arrival the door can be on a different wall in the same room.
      // Turn toward the new opening while the tunnel still covers the view.
      if (m.id === 351 && !entered && S.pos?.room === 351 && portalSide(S.room) !== portalSide(m)) {
        const door = side(portalSide(m), portalPlane(m.id))
        S.orbit = 0
        S.heading = S.pos.angle = Math.atan2(door.x - S.pos.x, S.pos.z - door.z)
        S.pitch = 0.084
      }
      landingSound(m, S.room, ride.active)
      S.room = m
      boarding(m, S.pack)
      if (entered) {
        $('#title').textContent = m.title
        $('#district').textContent = m.region
        $('#look').setAttribute('aria-label', 'Look around · ' + m.title)
        $('#look').title = m.title + ' · Look around (L)'
        log(m.text, 'room', m.title, true)
        music(m.zone)
      }
      rebuild(m, catalog, sceneClick)
      if (exitsChanged) rose()
      ui.refresh('room')
      break
    }
    case 'district':
      if (m.room === S.room?.id) {
        S.region = applyDistrict(S.region, m)
        district(S.region)
      }
      break
    case 'frame': {
      if (
        !landing &&
        !ride.active &&
        m.token != null &&
        performance.now() >= nextSync &&
        (m.token !== S.token ||
          m.room !== S.pos?.room ||
          m.room !== S.room?.id ||
          m.guide !== S.pack?.guide ||
          m.riding !== S.pack?.riding)
      ) {
        nextSync = performance.now() + 1650
        send({ t: 'resync' })
      }
      if (m.room !== S.pos?.room) break
      const changedRoster =
        S.visitors.length !== m.visitors.length ||
        S.visitors.some(
          (u, i) =>
            u.id !== m.visitors[i].id || u.name !== m.visitors[i].name || u.color !== m.visitors[i].color,
        )
      S.visitors = m.visitors
      if (changedRoster) ui.refresh('visitors')
      sync(m.visitors, S.id, (pid) => ui.open('player', pid), m.passers)
      if (!landing) {
        welcome.ready()
        cover.hidden = true
      }
      break
    }
    case 'moment':
      ui.outcome(m.cue, m)
      flash(m)
      break
    case 'fx':
      if (m.vision && m.id === S.id && dlg.open && dlg.dataset.page === 'thought') S.thought = m
      flash(m)
      break
    case 'line':
      if (m.staged) {
        log(m.text, m.kind, m.from, true)
        break
      }
      if (m.thought != null && (catalog[m.thought] || ['freenish', 'platform'].includes(m.thought.source))) {
        log(m.text, m.kind, m.from, true)
        readVision(m)
        break
      }
      if (m.kind === 'discovery') discovery(S.id)
      log(
        m.text,
        m.kind,
        m.from,
        dlg.open || /^Welcome back, /.test(m.text) || (m.kind === 'chat' && bubble(m.from, m.text)),
        m.voice,
        m.replace,
      )
      ui.feedback(m)
      break
    case 'open':
      ui.open(m.view)
      break
    case 'win':
      playCue('win')
      ui.open('win')
      break
  }
}
function cameraMode() {
  S.first = !S.first
  S.faceDoor = !!(S.first && S.pack?.riding)
  $('#view').setAttribute('aria-pressed', String(S.first))
  const mode = S.first ? 'First person' : 'Third person'
  toast(touch ? mode : mode + ' · V to change', 1600)
}
$('#view').onclick = cameraMode
$('#online').onclick = () => ui.open('profile')
$('#look').onclick = () => ui.open('room')
$('#journal').onclick = () => ui.open('notebook')
$('#map').onclick = () => ui.open('map')
$('#help').onclick = () => ui.open('help')
$('#talk').onclick = () => promptVisible(true, 'say')
$('#gesture').onclick = () => ui.open('social')
const channel = $('#channel'),
  drafts = {}
let mode = 'cmd'
function compose(value) {
  drafts[mode] = field.value
  channel.value = mode = value
  field.value = drafts[mode] || ''
  const hint = value === 'cmd' ? 'Type a command…' : 'Message…'
  field.placeholder = hint
  field.setAttribute('aria-label', hint)
  $('#send').title = value === 'cmd' ? 'Send command' : 'Send message'
  field.focus({ preventScroll: true })
}
function promptVisible(show, value = 'cmd') {
  promptBar.hidden = !show
  $('#radio').hidden = show
  document.body.classList.toggle('composing', show)
  if (show) {
    cursor = history.length
    compose(value)
  } else field.blur()
}
channel.onchange = () => compose(channel.value)
function keyboardSpace() {
  const inset = window.visualViewport
    ? Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop)
    : 0
  document.body.style.setProperty('--keyboard', inset + 'px')
}
window.visualViewport?.addEventListener('resize', keyboardSpace)
window.visualViewport?.addEventListener('scroll', keyboardSpace)
$('#leavePrompt').onclick = () => promptVisible(false)
$('#history').onclick = () => ui.open('history')
$('#transcript').onclick = (e) => {
  const selected = e.target.closest('span')?.entry
  const index = selected ? S.log.indexOf(selected) : S.log.length - 1
  ui.open('history', index >= 0 ? index : undefined)
}
$('#close').onclick = () => dlg.close()
dlg.addEventListener('close', () => {
  if (!dlg.open) {
    inspect(null)
    S.thought = S.reading = null
  }
  ui.dismiss()
})
dlg.addEventListener('click', (e) => {
  if (dlg.dataset.page === 'thought' && e.target.closest('#thoughtOrb')) return dlg.close()
  if (e.target === dlg) {
    const b = dlg.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) dlg.close()
  }
})
armSound(
  $('#audio'),
  (enabled) => {
    const button = $('#audio')
    button.innerHTML = icon(enabled ? 'sound' : 'mute')
    button.classList.toggle('on', enabled)
    button.setAttribute('aria-pressed', String(enabled))
    button.title = enabled ? 'Mute sound' : 'Enable sound'
  },
  () => toast('Sound could not start. Tap the speaker to try again.'),
)
promptBar.onsubmit = (e) => {
  e.preventDefault()
  const text = field.value.trim()
  if (mode === 'cmd') terminal(text)
  else if (text) cmd(mode + ' ' + text)
  field.value = ''
  promptVisible(false)
}
field.onkeydown = (e) => {
  if (e.key === 'Escape') {
    promptVisible(false)
    return
  }
  if (mode === 'cmd' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
    cursor = Math.max(0, Math.min(history.length, cursor + (e.key === 'ArrowUp' ? -1 : 1)))
    field.value = history[cursor] || ''
    e.preventDefault()
  }
}
const stick = $('#stick')
function resetControls() {
  keys.clear()
  joyX = joyY = 0
  padId = undefined
  look.reset()
  $('#stick div').style.transform = ''
}
function steer(e) {
  if (padId !== e.pointerId) return
  const b = stick.getBoundingClientRect(),
    dx = e.clientX - b.x - b.width / 2,
    dz = e.clientY - b.y - b.height / 2
  const r = Math.max(b.width * 0.29, Math.hypot(dx, dz))
  joyX = dx / r
  joyY = dz / r
  $('#stick div').style.transform = 'translate(' + joyX * b.width * 0.3 + 'px,' + joyY * b.width * 0.3 + 'px)'
}
stick.onpointerdown = (e) => {
  walking = null
  look.takeView()
  padId = e.pointerId
  stick.setPointerCapture(padId)
  steer(e)
}
stick.onpointermove = steer
stick.onlostpointercapture = () => {
  padId = undefined
  joyX = joyY = 0
  $('#stick div').style.transform = ''
}
const guestAngle = () => Math.atan2(Math.sin(S.heading), Math.cos(S.heading))
const look = lookControls({
  canvas,
  tags: $('#tags'),
  S,
  pick,
  select: sceneClick,
  toast,
  start: () => promptVisible(false),
  turn: (mode) => {
    welcome.end()
    if (mode === 'face') {
      walking = null
      // A deliberate mouse turn takes over from a held keyboard turn.
      // Preserve the movement keys, including a strafe or backstep.
      for (const key of turns) keys.delete(key)
      // Commit even a quick stationary drag between animation frames.
      if (S.pos && !S.pack?.guide) S.pos.angle = guestAngle()
    } else if (mode === 'touch' && walking) walking.freeLook = true
    if (S.pack?.guide) S.freeLook = true
    S.faceDoor = false
  },
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    finishTrip()
    walking = null
    resetControls()
  }
})
window.onblur = field.onfocus = () => {
  walking = null
  resetControls()
}
let keyboardFocus = false
window.addEventListener('pointerdown', () => (keyboardFocus = false), true)
window.onkeyup = (e) => keys.delete(e.key.toLowerCase())
window.onkeydown = (e) => {
  if (welcome.key(e)) return
  if (ride.active) {
    if (e.key === 'Escape' && !e.repeat) {
      e.preventDefault()
      finishTrip()
    }
    return
  }
  if (dlg.open && dlg.dataset.page === 'thought') {
    if (e.target.id === 'thoughtReplay' && e.key !== 'Escape') return
    if (['Escape', 'Enter', ' '].includes(e.key)) {
      e.preventDefault()
      if (!e.repeat) dlg.close()
    }
    return
  }
  if (
    dlg.open ||
    !S.id ||
    e.ctrlKey ||
    e.altKey ||
    e.metaKey ||
    e.target === field ||
    e.target === channel ||
    e.isComposing
  )
    return
  if (
    (e.key === 'Enter' || e.key === ' ') &&
    e.target.closest?.('button') &&
    e.target.matches(':focus-visible') &&
    keyboardFocus
  )
    return
  const k = e.key.toLowerCase()
  keyboardFocus = k === 'tab'
  if (k === 'shift' || steeringKeys.includes(k)) {
    e.preventDefault()
    // A key held through a mouse takeover, dialog or focus change must
    // wait for a fresh press. OS key repeat cannot restart a turn.
    if (e.repeat) return
    if (k !== 'shift') {
      if (!walking && !look.forward && !steeringKeys.some((key) => keys.has(key))) look.takeView()
      walking = null
      S.faceDoor = false
    }
    keys.add(k)
    return
  }
  if (k === interactKey || k === ' ') {
    e.preventDefault()
    if (!e.repeat) interact()
    return
  }
  if (e.repeat) return
  if (k === 'enter' || k === '/') {
    e.preventDefault()
    promptVisible(true)
    return
  }
  if (k === 'escape') {
    if (S.pack.guide === 'board') cmd('lift cancel')
    walking = null
    S.target = null
    look.reset()
    return
  }
  if (k === 't') {
    e.preventDefault()
    return promptVisible(true, 'say')
  }
  if (k === 'v') return cameraMode()
  if (/^[1-6]$/.test(k)) {
    if (S.pack?.bag[+k - 1] !== undefined) ui.open('item', +k - 1)
    return
  }
  const page = {
    h: 'help',
    '?': 'help',
    m: 'map',
    g: 'notebook',
    l: 'room',
    i: 'room',
    '`': 'history',
    p: 'profile',
  }[k]
  if (page) {
    e.preventDefault()
    ui.open(page)
  }
}
function interact() {
  if (walking) {
    walking = null
    return
  }
  const lift = liftButtons(S.room.id, S.room.device.cab, S.pack)
  const a = currentAction
  if (!a && lift.command === 'lift join') return cmd(lift.command)
  if (!a || a.room !== S.room.id || a.type === 'room') return ui.open('room')
  if (a.type === 'register') ui.open(a.at.page)
  if (a.type === 'take') cmd('take #' + (a.i + 1))
  if (a.type === 'go') travel(a.d)
  if (a.type === 'site') sceneClick({ kind: 'site' })
  if (a.type === 'guess' && S.room.device.mask) ui.open('input', 'guess')
  if (a.type === 'prize') {
    const slot = S.pack.bag.indexOf(59)
    if (slot >= 0) ui.open('item', slot)
  }
}
$('#interact').onclick = interact
$('#interact').setAttribute('aria-keyshortcuts', interactKey.toUpperCase() + ' Space')
let lastRoute
function hint() {
  const r = S.room,
    p = S.pos,
    n = nearest(p, r)
  let signal = '',
    desc = '',
    a = n
  if (S.target != null) {
    if (r.id === S.target) {
      S.target = null
      toast('Arrived · ' + r.title)
    } else {
      if (lastRoute?.target !== S.target || lastRoute.pack !== S.pack || lastRoute.room !== r) {
        $('#rose .follow')?.classList.remove('follow')
        lastRoute = { target: S.target, pack: S.pack, room: r, next: ui.steps(S.target) }
      }
      const next = lastRoute.next
      if (next?.length) {
        $('#rose .' + next[0])?.classList.add('follow')
        signal =
          cardinal[next[0]].label +
          ' · ' +
          next.length +
          ' crossings to ' +
          S.pack.seen.find((s) => s.id === S.target)?.title
      } else S.target = null
    }
  }
  if (lastRoute && S.target === null) {
    $('#rose .follow')?.classList.remove('follow')
    lastRoute = null
  }
  if (walking) {
    desc = 'Stop walking'
    a = { type: 'stop' }
    const destination = walking.crossed ? null : r.exits[walking.d]?.title
    if (r.id === walking.from && destination) {
      signal =
        wilderness(walking.from) || wilderness(walking.to)
          ? walking.road.curve
            ? 'Following trail'
            : 'Walking ' + cardinal[walking.d].label.toLowerCase()
          : cardinal[walking.d].label + ' · ' + destination
    }
  } else if (n && n.r < 2.96 && !(r.id === 291 && n.type === 'site')) {
    if (n.type === 'register') desc = n.at.label
    if (n.type === 'take') desc = 'Take ' + catalog[n.k].name
    if (n.type === 'go') {
      const dir = cardinal[n.d]
      // Crossing the halfway point mustn't immediately invite the guest
      // to turn around and re-enter the clearing they've just left.
      if (!S.physicalJungle || !wilderness(r.id) || Math.cos(S.yaw - dir.angle) > 0.3)
        desc = r.roads?.[n.d]?.curve && p.x * dir.x + p.z * dir.z > lead ? 'Follow trail' : bearing(r, n.d)
    }
    if (n.type === 'site' && !r.device.cab) desc = r.site[0]
  } else if (r.id === 1) {
    a = { type: 'go', d: 'W' }
    desc = 'Go west'
    if (!signal && S.pack.places === 1 && !S.pack.bag.length)
      signal = touch
        ? 'Drag to look · Tap a path to walk'
        : 'Left-drag to look · Right-drag to turn · Both to walk'
  } else if (r.id === 352) {
    a = { type: 'site' }
    desc = 'Set coordinates'
  } else if (r.id === 291) {
    // Follow the shared board, then the winner's own pack. Inspecting
    // the prize never spends it. Nearby objects and exits still win.
    if (r.device.mask) {
      signal ||= r.device.detail
      desc = r.device.mask.includes('_') ? 'Yell a guess' : 'Yell the word'
      a = { type: 'guess' }
    } else if (S.pack.bag.includes(59)) {
      desc = 'Inspect flungoon'
      a = { type: 'prize' }
    } else {
      desc = S.pack.bag.includes(2) ? 'Play Umflungoo' : 'About Umflungoo'
      a = { type: 'site' }
    }
  } else if (r.device.detail && !signal && [298, 302, 310, 311, 312, 318, 332].includes(r.id))
    signal = r.device.detail
  if ($('#intro').textContent !== signal) $('#intro').textContent = signal
  currentAction = desc ? { ...a, room: r.id } : null
  if (desc !== lastAction) {
    const b = $('#interact')
    b.hidden = !desc
    if (desc)
      b.innerHTML =
        '<kbd aria-hidden="true">' +
        interactKey.toUpperCase() +
        '</kbd>' +
        desc +
        (a.type === 'go' ? icon('go') : '')
    lastAction = desc
  }
}
const reduceLiftMotion = matchMedia('(prefers-reduced-motion: reduce)')
function followLift(dt) {
  const p = S.pos,
    guide = S.pack.guide
  const target = guide && S.visitors.find((u) => u.id === S.id)
  if (target && !ride.active && !landing) {
    const gain = 1 - Math.exp(-dt * 26)
    p.x += (target.x - p.x) * gain
    p.z += (target.z - p.z) * gain
    p.angle = target.angle
  }
  if (S.freeLook || dlg.open || ride.active) return
  const out = guide === 'arrive' || (S.first && (guide === 'leave' || S.faceDoor))
  const yaw = out ? lookOut(p.room) : lookIn(p.room)
  S.orbit = 0
  const turn = Math.atan2(Math.sin(yaw - S.heading), Math.cos(yaw - S.heading))
  if (reduceLiftMotion.matches) S.heading = yaw
  else
    S.heading +=
      Math.sign(turn) * Math.min(Math.abs(turn) * (1 - Math.exp(-dt * 7)), dt * (S.faceDoor ? 4.2 : 3.4))
  if (S.faceDoor && !guide && Math.abs(turn) < 0.015) S.faceDoor = false
  S.pitch += (0.11 - S.pitch) * (1 - Math.exp(-dt * 5))
}
let prev = performance.now(),
  lastSent = 0,
  lastPose = ''
function frame(ms) {
  if (crossingTrip) {
    try {
      renderFrame(ms)
    } catch (e) {
      // A failed preview frame must not stop the world loop or keep the
      // Skip control alive after arrival.
      console.warn('Finishing interrupted trip', e)
      finishTrip()
    }
  } else if (S.welcome) {
    // The welcome is optional. A failure in its art must never strand
    // someone on the postcard or break the next normal frame.
    try {
      renderFrame(ms)
    } catch (e) {
      console.warn('Leaving interrupted welcome', e)
      welcome.end()
    }
  } else renderFrame(ms)
  requestAnimationFrame(frame)
}
function renderFrame(ms) {
  const elapsed = Math.max(0, (ms - prev) / 1000)
  // A long frame must not move the walker through a wall. Travel and
  // its audio, however, run in real time even on a slow renderer.
  const dt = Math.min(0.092, elapsed)
  prev = ms
  if (crossingTrip) {
    const u = ride.advance(elapsed, crossingTrip.ready)
    if (u >= 1) finishTrip()
    else if (u >= 0.435 && crossingTrip.ready) unpackTrip(crossingTrip)
  }
  const p = S.pos
  if (S.id && p && S.room?.id === p.room && S.pack) {
    if (S.pack.guide || S.faceDoor) followLift(dt)
    if (!dlg.open && !leaving && !ride.active && !landing) {
      const down = (...k) => +k.some((t) => keys.has(t))
      const turn = down(...rightTurn) - down('q')
      const rotation = turn * dt * 2.295
      S.heading += rotation
      if (look.looking) S.orbit -= rotation
      const x = joyX + down('d', 'arrowright') - down('a', 'arrowleft'),
        z = joyY + down('s', 'arrowdown') - (look.forward ? 1 : down('w', 'arrowup'))
      const hyp = Math.hypot(x, z)
      if (hyp > 0.07) S.faceDoor = false
      let delta
      if (S.pack.guide) {
        if (turn) S.freeLook = true
        if ((hyp > 0.07 || walking) && !S.stoppingGuide) {
          S.stoppingGuide = true
          send({ t: 'cmd', text: 'lift cancel', token: S.token })
        }
      } else if (hyp > 0.07) {
        walking = null
        const step =
          (dt * (keys.has('shift') || Math.hypot(joyX, joyY) > 0.9 ? speed : pace)) / Math.max(1, hyp)
        delta = [
          (Math.cos(S.heading) * x - Math.sin(S.heading) * z) * step,
          (Math.cos(S.heading) * z + Math.sin(S.heading) * x) * step,
        ]
      } else if (walking) delta = steerToGate(p, dt)
      if (delta) {
        const [dx, dz] = delta
        // A/D strafe and S backs up. Facing stays the same when either
        // mouse button comes up. Guided walks and the stick face the path.
        p.angle = walking || padId !== undefined ? Math.atan2(dx, -dz) : guestAngle()
        const next =
          walking || S.straight
            ? constrain({ x: p.x + dx, z: p.z + dz }, S.room, p)
            : freeStep(S.room, p, dx, dz)
        // Straight crossings use the unfolded coordinates of the trail
        // directly. Only the outdoor bend needs a change of reference.
        if (!S.straight && (!walking || walking.freeLook)) {
          const correction = trailTurn(S.room, p) - trailTurn(S.room, next)
          S.heading += correction
          if (!walking) p.angle += correction
        }
        if (walking && Math.hypot(next.x - p.x, next.z - p.z) < dt * 0.033) {
          walking.stuck = (walking.stuck || 0) + dt
          if (walking.stuck > 1.3) {
            walking = null
            toast('Move around the obstacle to continue.')
          }
        } else if (walking) walking.stuck = 0
        p.x = next.x
        p.z = next.z
      } else if ((S.first || turn) && !S.pack.guide) p.angle = guestAngle()
      look.follow(dt, !!delta || !!turn)
      if (!S.pack.guide && ms - lastSent > 48) {
        const pose = [p.x, p.z, p.angle].join(',')
        if (pose !== lastPose) {
          send({ t: 'move', token: S.token, x: p.x, z: p.z, angle: p.angle })
          lastPose = pose
        }
        lastSent = ms
      }
      hint()
    } else resetControls()
    if (!dlg.open || dlg.dataset.page !== 'thought') S.thought = null
    S.steering = !!(
      look.steering ||
      S.pack.guide ||
      walking ||
      Math.hypot(joyX, joyY) > 0.07 ||
      steeringKeys.some((key) => keys.has(key))
    )
    const blocked = dlg.open || leaving || ride.active || !!landing || !promptBar.hidden || !cover.hidden
    welcome.frame(ms, blocked)
    pass.frame(ms, blocked || !!S.welcome)
    draw(ms / 1000, dt, S)
    if (!dlg.open && !S.welcome) track(S, ms, walking?.from === S.room.id ? walking.d : lastRoute?.next?.[0])
  }
}
connect()
requestAnimationFrame(frame)
