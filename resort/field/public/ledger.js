import { colors } from './layout.js'
import { limitFor, plans, residues } from './waybook.js'

const stamp = (when) =>
  new Date(when).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
export function evidence(room) {
  if (!room.trace || !residues[room.id]) return ''
  const { age } = room.trace
  const label = age < 300000 ? 'Just used' : age < 3600000 ? 'Within the hour' : 'Earlier today'
  return '<aside class="trace"><small>' + label + '</small>' + residues[room.id][1] + '</aside>'
}
export function registers(S, { btn, esc, row, para, lab }) {
  const person = (p) =>
    '<b class="byline"><i style="--ink:' +
    (colors[p.color] || colors[0]) +
    '"></i><bdi>' +
    esc(p.name) +
    '</bdi></b>'
  function board() {
    const list = S.room.book?.departures || []
    let content = '<div class="lastFlights">' + lab('Passenger') + lab('Departed')
    for (const w of list) content += '<bdi>' + esc(w.name) + '</bdi><time>' + esc(stamp(w.when)) + '</time>'
    if (!list.length) content += '<bdi>– – –</bdi><time>WAITING</time>'
    content += '</div>'
    return {
      h: 'Departures',
      sub: 'Fazuul Spaceport',
      body:
        content +
        para(
          list.length
            ? 'The board keeps the last ten flights home.'
            : 'No one has made it home from this island yet.',
        ) +
        row(btn('crew', 'Find a crew', '', 'primary'), btn('book', 'Guestbook')),
    }
  }
  function entry(n) {
    const controls = n.mine
      ? btn('writing', 'Edit', n.id) + btn('removal', 'Erase', n.id)
      : btn('hiding', 'Hide writer', n.id)
    return (
      '<article class="postcard">' +
      person(n) +
      '<time>' +
      esc(stamp(n.when)) +
      '</time><p dir="auto">' +
      esc(n.text) +
      '</p><footer>' +
      (n.mine ? '<small>Your entry</small>' : '') +
      controls +
      '</footer></article>'
    )
  }
  function book(page, id) {
    const port = S.room.id === 1
    const { entries = [], muted } = S.room.book || {}
    const mine = entries.find((n) => n.mine)
    const chosen = entries.find((n) => n.id === id)
    const h = port ? 'Guestbook' : 'Trail marks'
    const sub = port ? 'Spaceport · Arrivals' : 'Scratched into copper'
    if (page === 'writing') {
      const limit = limitFor(S.room.id)
      const tip = port ? 'Leave a note for the next guest' : 'Scratch a few words on the plate'
      return {
        h: mine ? 'Edit your note' : port ? 'Sign the book' : 'Leave a mark',
        sub,
        body:
          '<form class="composeNote" data-form="note" data-previous="' +
          esc(mine?.id) +
          '">' +
          person(S.pack.profile) +
          '<input required type="text" name="text" maxlength="' +
          limit +
          '" autocomplete="off" aria-label="' +
          tip +
          '" placeholder="' +
          tip +
          '" value="' +
          esc(mine?.text) +
          '"><div class="postTools"><output>' +
          (mine?.text.length || 0) +
          ' / ' +
          limit +
          '</output><button class="primary">' +
          (mine ? 'Save changes' : port ? 'Sign guestbook' : 'Etch note') +
          '</button></div></form>' +
          para(
            'Everyone who visits can read your display name and message. Keep secrets and puzzle answers to yourself.',
          ),
      }
    }
    if ((page === 'removal' || page === 'hiding') && chosen) {
      const erase = page === 'removal'
      return {
        h: erase ? 'Erase your note?' : 'Hide this writer?',
        sub: h,
        body:
          para(
            erase
              ? 'This removes your entry for all visitors.'
              : 'Hide this guest’s writing in the guestbook and on all trail plates. You can show hidden writers again later.',
          ) +
          row(
            btn(
              erase ? 'eraseNote' : 'hideNotes',
              erase ? 'Erase my note' : 'Hide writer',
              chosen.id,
              'primary',
            ),
            btn('cancel', 'Cancel'),
          ),
      }
    }
    let body = ''
    if (!entries.length)
      body += para(
        port
          ? 'The pages after the first leaf are blank. What would you tell the next guest?'
          : 'A bare copper plate hangs beside the ruins. There’s room for a few words.',
      )
    if (port) body += row(btn('flyleaf', 'Read the first page'), btn('welcome', 'Replay welcome'))
    if (!mine) body += row(btn('writing', port ? 'Sign guestbook' : 'Leave a mark', '', 'primary'))
    if (muted) body += row(btn('showNotes', 'Show hidden writers · ' + muted))
    const recent = mine ? [mine, ...entries.filter((n) => n !== mine)] : entries
    body += '<div class="postcards">' + recent.map(entry).join('') + '</div>'
    if (port) body += row(btn('departures', 'Departures'), btn('crew', 'Find a crew'))
    return { h, sub, body }
  }
  const belongs = (c) => c.id === S.id || c.crew.some((p) => p.id === S.id)
  const callLabel = () => {
    const calls = S.calls || []
    if (calls.some(belongs)) return 'Your crew'
    return calls.length ? 'Crew calls · ' + calls.length : 'Find a crew'
  }
  function crewByGuest(id) {
    const calls = S.calls || []
    const c = calls.find((c) => c.id === id)
    if (!c) return ''
    const joined = belongs(c)
    const label = joined ? 'Your crew' : 'Crew call'
    const action =
      joined || calls.some(belongs)
        ? btn('crew', 'Open radio')
        : btn('answerCall', 'I’ll join', id, 'primary')
    return row(lab(label + ' · ' + plans[c.plan]), action)
  }
  function call(c, active) {
    const owner = c.id === S.id
    const leave = owner ? 'End call' : 'Leave crew'
    const people = c.crew.length
      ? '<p>' + c.crew.map((p) => '<bdi>' + esc(p.name) + '</bdi>').join(' · ') + '</p>'
      : para('Waiting for a reply')
    const action = belongs(c)
      ? btn('standDown', leave)
      : active
        ? ''
        : btn('answerCall', 'I’ll join', c.id, 'primary')
    return (
      '<article class="radioCall">' +
      lab(plans[c.plan]) +
      person(c) +
      '<time data-until="' +
      Number(c.until) +
      '"></time>' +
      people +
      action +
      '</article>'
    )
  }
  function crew(route) {
    const calls = S.calls || []
    const active = calls.find(belongs)
    let body =
      '<p>Crews meet at the <b>Spaceport Tarmac</b>. Calls last ten minutes. Everyone online can see the plan and crew names. The radio keeps your location private.</p>'
    if (active) {
      body += call(active, true)
      if (S.room.id === 1) body += row(btn('book', 'Guestbook'), btn('departures', 'Departures'))
      else if (route?.length) body += row(btn('walk', 'Walk to spaceport', 1, 'primary'))
      else body += para('Head back to the port when you find your way out.')
    }
    if (calls.length)
      body += calls
        .filter((c) => c !== active)
        .map((c) => call(c, !!active))
        .join('')
    if (!active) {
      body += lab(calls.length ? 'Or make your own call' : 'Start a crew call')
      body +=
        '<div class="purpose">' +
        Object.entries(plans)
          .map(([plan, label]) => btn('makeCall', label, plan))
          .join('') +
        '</div>'
    }
    return { h: 'Crew radio', sub: 'Rendezvous · Spaceport', body }
  }
  function clock(panel) {
    const now = Date.now() + (S.radioOffset || 0)
    for (const t of panel.querySelectorAll('time[data-until]')) {
      const left = Math.max(0, Math.ceil((+t.dataset.until - now) / 1000))
      const text = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
      if (t.textContent !== text) t.textContent = text
    }
  }
  return { board, book, crew, crewByGuest, callLabel, clock }
}
