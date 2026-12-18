const $ = (id) => document.getElementById(id)
const dialog = $('panel')
const date = (t) => new Date(t).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const size = (v) =>
  v < 1e6
    ? (v / 1000).toFixed(1) + ' KB'
    : v < 1e9
      ? (v / 1e6).toFixed(1) + ' MB'
      : (v / 1e9).toFixed(1) + ' GB'
const el = (tag, txt, cls) => {
  const node = document.createElement(tag)
  if (txt) node.textContent = txt
  if (cls) node.className = cls
  return node
}
function say(text, error = false) {
  $('error').textContent = text
  $('error').dataset.error = String(error)
}
async function copy(value, note, target) {
  try {
    await navigator.clipboard.writeText(value)
    if (target) $('feedback').textContent = note
    else say(note)
  } catch {
    if (target) {
      $(target).select()
      $('feedback').textContent = 'Selected. Use Copy on your device.'
    } else say('Select the address above to copy it manually.')
  }
}
let info,
  operation = {},
  busy = false,
  poll = 0
const actions = {
  'erase-post': [
    'Remove message',
    'This erases the signed entry for everyone on the island.',
    'Remove message',
  ],
  invite: [
    'Create invite',
    'Choose how many new pilots can use this link. Returning pilots sign in without a code.',
    'Generate link',
  ],
  recover: [
    'Reset password',
    'Send this private link only to the verified owner. It expires in 30 minutes and replaces any earlier recovery link.',
    'Create recovery link',
  ],
  revoke: [
    'Revoke invite',
    'Unused places on this link will stop working. Existing travelers keep their accounts.',
    'Revoke link',
  ],
  rescue: [
    'Return to port',
    'Move this pilot to the spaceport with their pack. Offline pilots move when they next join.',
    'Return to port',
  ],
  disconnect: ['Sign out pilot', 'This ends all of their sessions. They can sign back in.', 'Sign out pilot'],
  suspend: [
    'Suspend access',
    'End all sessions and prevent sign-in. You can restore access later.',
    'Suspend',
  ],
  reinstate: ['Restore access', 'Allow this pilot to sign in again.', 'Restore'],
  reset: [
    'Reset the island',
    'This clears every pack, location, puzzle and discovery. Accounts stay. A verified save will be made first.',
    'Reset island',
  ],
  pause: [
    'Pause the island',
    'Sign everyone out of the game until you reopen it. No progress is lost.',
    'Pause island',
  ],
  resume: ['Reopen the island', 'Players can enter the game again.', 'Reopen'],
  backup: [
    'Back up the world',
    'Save a verified copy of accounts, player progress and the island on the host.',
    'Back up now',
  ],
}
function begin(action, id, label) {
  if (!info || busy) return
  if ((action === 'invite' || action === 'recover') && info.enabled && !info.connected)
    return say('Wait for the public address to be verified.', true)
  operation = { action, id }
  $('title').textContent = actions[action][0]
  $('message').textContent = (label ? label + ' · ' : '') + actions[action][1]
  $('submit').textContent = actions[action][2]
  $('form').reset()
  $('form').hidden = false
  $('options').hidden = action !== 'invite'
  $('seats').disabled = action !== 'invite'
  $('warning').hidden = action !== 'reset'
  $('confirm').required = action === 'reset'
  $('result').hidden = true
  $('problem').textContent = ''
  $('feedback').textContent = ''
  dialog.showModal()
  if (action === 'reset') $('confirm').focus()
}
function button(action, id, name, label) {
  const btn = el('button', name)
  btn.onclick = () => begin(action, id, label)
  return btn
}
function displayList(container, rows, empty) {
  const key = JSON.stringify(rows)
  if (container.latest === key) return
  container.latest = key
  container.replaceChildren()
  if (!rows.length) container.append(el('p', empty))
  for (const row of rows) {
    const line = el('div', null, container === $('crew') ? 'pilot' : 'pass')
    const data = el('div', null, 'entry')
    if (container === $('crew')) {
      const title = row.alias && row.alias !== row.handle ? row.alias + ' (' + row.handle + ')' : row.handle
      const status = row.suspended
        ? 'Suspended'
        : row.online
          ? 'Online'
          : row.lastPlay
            ? 'Seen ' + date(row.lastPlay)
            : 'Hasn’t played yet'
      data.append(
        el('b', title, row.online ? 'here' : ''),
        el(
          'small',
          [status, row.location, row.assisted ? 'Return queued' : null].filter(Boolean).join(' · '),
        ),
      )
      const ops = el('div', null, 'actions')
      if (!row.suspended) {
        if (row.location) ops.append(button('rescue', row.id, 'Rescue', title))
        if (row.online) ops.append(button('disconnect', row.id, 'Sign out', title))
        ops.append(button('recover', row.id, 'Recovery link', title))
      }
      ops.append(
        button(row.suspended ? 'reinstate' : 'suspend', row.id, row.suspended ? 'Restore' : 'Suspend', title),
      )
      line.append(data, ops)
    } else if (container === $('posts')) {
      const where = row.room === 1 ? 'Spaceport' : 'Jungle · ' + row.room
      const title = row.name + ' · ' + where + ' · ' + date(row.when)
      data.append(el('small', title), el('span', row.text))
      line.append(data, button('erase-post', row.id, 'Remove', title))
    } else {
      const title = row.recovery ? 'Recovery for ' + row.recovery : 'Invite ' + row.id
      data.append(
        el('b', title),
        el(
          'small',
          (row.recovery ? '' : row.usesLeft + ' of ' + row.seats + ' left · ') +
            'Expires ' +
            date(row.expires),
        ),
      )
      line.append(data, button('revoke', row.id, 'Revoke', title))
    }
    container.append(line)
  }
}
async function request(body) {
  const r = await fetch('/control', {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
  })
  const data = await r.json()
  if (!r.ok) throw new Error(data.error || 'Host unavailable.')
  return data
}
async function refresh() {
  const ticket = ++poll
  try {
    const s = await request()
    if (ticket !== poll) return
    info = s
    const publicReady = !!s.link && (s.fixed || s.connected)
    $('state').textContent = s.fixed
      ? 'Fixed player address'
      : publicReady
        ? 'Tunnel connected'
        : s.enabled
          ? 'Connecting to Cloudflare'
          : 'Local preview'
    $('state').dataset.online = String(s.connected)
    $('link').textContent = publicReady ? s.link : s.enabled ? 'Waiting for a verified address' : s.play
    $('tip').textContent = s.fixed
      ? 'Open the game to check public access. New pilots need an invitation.'
      : publicReady
        ? 'Share an invitation with new pilots. Returning pilots only need this address.'
        : s.enabled
          ? 'Cloudflare may take several minutes to publish the address. The game is available on the host.'
          : 'The game is only available on this computer.'
    $('open').href = s.link || s.play
    $('local').href = s.play
    $('local').hidden = !!s.fixed
    $('quickAdvice').hidden = !!s.fixed
    $('copy').disabled = !!s.enabled && !publicReady
    $('open').hidden = !publicReady
    $('invite').disabled = !!s.enabled && !publicReady
    $('online').textContent = s.users.filter((u) => u.online).length + ' / ' + s.capacity
    $('total').textContent = s.users.length
    $('peak').textContent = s.peak
    $('traffic').textContent = size(s.traffic)
    $('recent').textContent = s.today
    $('pause').textContent = s.paused ? 'Reopen island' : 'Pause island'
    $('pause').disabled = false
    $('uptime').textContent = (s.paused ? 'Paused' : 'Running') + ' · Started ' + date(s.started)
    $('health').dataset.error = String(s.warning)
    $('health').textContent = s.warning
      ? 'Backup failed. Check available disk space.'
      : s.saves.length
        ? 'Latest verified backup · ' + date(s.saves[0].created)
        : 'Waiting for the first daily backup.'
    $('saves').replaceChildren(
      ...s.saves.map((f) =>
        el('small', date(f.created) + ' · ' + size(f.bytes) + ' · ' + f.name.split('-')[0]),
      ),
    )
    displayList($('crew'), s.users, 'No pilots yet. Create an invite to get started.')
    displayList($('passes'), s.passes, 'No unused invites or recovery links.')
    $('postCount').textContent = '· ' + (s.posts || []).length
    displayList($('posts'), s.posts || [], 'No messages on this island yet.')
  } catch {
    if (ticket !== poll) return
    info = null
    $('state').textContent = 'Host unavailable'
    $('state').dataset.online = 'false'
    $('link').textContent = 'Check the host connection'
    $('tip').textContent = 'Waiting for the host to reconnect.'
    $('copy').disabled = $('invite').disabled = true
    $('open').hidden = true
  }
}
$('form').onsubmit = async (event) => {
  event.preventDefault()
  if (busy || !info) return
  busy = true
  $('close').disabled = $('submit').disabled = true
  const { action } = operation
  try {
    const result = await request({
      ...operation,
      days: Number($('days').value),
      seats: Number($('seats').value),
      confirm: $('confirm').value,
    })
    if (result.code) {
      const reset = action === 'recover'
      $('title').textContent = reset ? 'Recovery link' : 'Invite ' + result.id + ' is ready'
      $('message').textContent =
        'Copy it now. The host keeps only a hash of the code. Expires ' + date(result.expires) + '.'
      $('form').hidden = true
      $('result').hidden = false
      $('privateLink').value =
        (info.link || info.play) + '/#' + (reset ? 'recover' : 'invite') + '=' + result.code
      $('copyLink').textContent = reset ? 'Copy recovery link' : 'Copy invite link'
      $('code').value = result.code
      $('codeLabel').hidden = $('copyCode').hidden = reset
      $('copyLink').focus()
    } else {
      dialog.close()
      say(result.name ? 'Saved and verified ' + result.name : actions[action][2] + ' · Done')
    }
    await refresh()
  } catch (e) {
    $('problem').textContent = e.message
  } finally {
    busy = false
    $('close').disabled = $('submit').disabled = false
  }
}
dialog.oncancel = (e) => {
  if (busy) e.preventDefault()
}
dialog.onclose = () => {
  $('code').value = $('privateLink').value = ''
}
$('close').onclick = () => dialog.close()
$('copyLink').onclick = () => copy($('privateLink').value, 'Private link copied.', 'privateLink')
$('copyCode').onclick = () => copy($('code').value, 'Invite code copied.', 'code')
$('copy').onclick = () => info && copy(info.link || info.play, 'Game address copied.')
$('invite').onclick = () => begin('invite')
$('backup').onclick = () => begin('backup')
$('reset').onclick = () => begin('reset')
$('pause').onclick = () => info && begin(info.paused ? 'resume' : 'pause')
refresh()
setInterval(() => {
  if (!document.hidden) refresh()
}, 5000)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refresh()
})
