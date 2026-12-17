const $ = (id) => document.getElementById(id)
let reset = false,
  code = ''
const notice = new URLSearchParams(location.search).get('notice')
const messages = {
  4003: 'Sign in to continue your journey.',
  4004: 'Your host has paused the island.',
  4005: 'The island has been reset. Start a new journey with your pilot ID.',
  4006: 'Your host ended this session. Contact them for help.',
}
$('notice').textContent = messages[notice] || ''

const movie = $('sky')
movie.muted = true
const quiet = matchMedia('(prefers-reduced-motion: reduce)')
function playback() {
  const playing = !movie.paused
  const label = playing ? 'Pause scene' : 'Play scene'
  $('motion').title = label
  $('motion').setAttribute('aria-label', label)
  $('motion')
    .querySelector('path')
    .setAttribute('d', playing ? 'M3 2h3v12H3zm7 0h3v12h-3z' : 'M3 1 15 8 3 15Z')
}
const start = () => {
  if (!movie.src) movie.src = '/gate.mp4'
  movie.play().catch(playback)
}
movie.onpause = movie.onplay = playback
movie.onerror = () => {
  $('motion').hidden = true
}
$('motion').hidden = false
$('motion').onclick = () => (movie.paused ? start() : movie.pause())
if (!quiet.matches && !navigator.connection?.saveData) start()
playback()
quiet.addEventListener('change', () => {
  if (quiet.matches) movie.pause()
})
let status,
  active = '',
  inFlight = false
const dialog = $('panel')
async function api(name, data) {
  const response = await fetch('/api/' + name, {
    method: data ? 'POST' : 'GET',
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined,
    cache: 'no-store',
  })
  const body = await response.json()
  if (!response.ok) throw new Error(body.error || 'The island is unavailable.')
  return body
}
async function refresh() {
  try {
    const s = await api('status')
    status = s
    $('population').dataset.live = String(!s.paused)
    $('population').textContent = s.paused ? 'Paused' : s.online >= s.capacity ? 'Full' : s.online + ' online'
    $('session').textContent = s.account || 'Sign in'
    $('play').querySelector('span').textContent = s.account ? 'Continue' : 'Play Fazuul'
    $('condition').textContent = s.paused
      ? 'Island paused'
      : s.account
        ? 'Pilot ' + s.account
        : code
          ? 'Invitation ready'
          : 'Invite required'
    $('play').disabled = s.paused
    $('resume').disabled = s.paused
    if (!s.paused && $('notice').textContent === messages[4004]) $('notice').textContent = ''
    $('studio').hidden = !s.studio
    if (s.repository) {
      $('repo').href = s.repository
      $('repo').hidden = false
    }
    return true
  } catch {
    $('population').textContent = 'Reconnecting'
    $('population').dataset.live = 'false'
    return false
  }
}
const show = (mode) => {
  active = mode
  const recover = mode === 'recover'
  const sign = mode === 'login'
  const signup = mode === 'join'
  const auth = sign || recover || signup
  const pilot = status?.account
  const headings = {
    login: 'Welcome back',
    join: 'Create your pilot',
    account: pilot,
    help: 'Your first flight',
    credits: 'Credits & source',
    recover: 'Reset password',
  }
  const guides = {
    login: 'Use the same pilot ID on any device. Your progress travels with you.',
    join: 'Choose a pilot ID and save it with your password. You’ll need both to play on another device.',
    account: 'Your progress is saved on the island. Use this pilot ID and your password when you return.',
    recover: 'Choose a new password. This signs you out on all devices.',
  }
  $('panelTitle').textContent = headings[mode]
  $('guide').textContent = guides[mode] || ''
  $('account').hidden = mode !== 'account'
  $('about').hidden = mode !== 'credits'
  $('instructions').hidden = mode !== 'help'
  $('access').hidden = !auth
  $('invite').hidden = sign || recover
  $('code').disabled = sign
  $('code').value = code
  $('handleLabel').hidden = recover
  $('handle').disabled = recover
  $('password').value = ''
  $('password').autocomplete = sign ? 'current-password' : 'new-password'
  $('problem').textContent = ''
  $('other').hidden = recover
  $('other').textContent = sign ? 'Have an invite? Create a pilot' : 'Already a pilot? Sign in'
  $('submit').textContent = sign
    ? 'Sign in and play'
    : recover
      ? 'Save new password'
      : 'Create pilot and play'
  if (!dialog.open) dialog.showModal()
  dialog.scrollTop = 0
  if (auth && !recover && (!code || sign)) $(sign ? 'handle' : 'code').focus({ preventScroll: true })
}
$('play').onclick = () => {
  if (status?.account) location.assign('/play')
  else show('join')
}
$('session').onclick = () => show(status?.account ? 'account' : 'login')
$('credits').onclick = () => show('credits')
$('help').onclick = () => show('help')
$('other').onclick = () => {
  code = $('code').value
  show(active === 'login' ? 'join' : 'login')
}
$('close').onclick = () => dialog.close()
dialog.onclose = () => {
  $('password').value = ''
}
$('access').onsubmit = async (e) => {
  e.preventDefault()
  if (inFlight) return
  const mode = active
  inFlight = true
  $('submit').disabled = true
  $('problem').textContent = ''
  try {
    const form = Object.fromEntries(new FormData(e.currentTarget))
    const result = await api(mode, form)
    $('password').value = ''
    code = ''
    if (result.recovered) {
      show('login')
      $('guide').textContent = 'Password updated. Sign in with your pilot ID and new password.'
    } else location.assign('/play')
  } catch (error) {
    $('problem').textContent = error.message
  } finally {
    inFlight = false
    $('submit').disabled = false
  }
}
$('resume').onclick = () => location.assign('/play')
$('logout').onclick = async () => {
  try {
    await api('logout', {})
    dialog.close()
    if (code) {
      await refresh()
      show(reset ? 'recover' : 'join')
    } else location.replace('/')
  } catch {
    $('guide').textContent = 'Could not sign out. Check your connection and try again.'
  }
}
async function init() {
  const q = new URLSearchParams(location.hash.slice(1))
  reset = q.has('recover')
  code = q.get(reset ? 'recover' : 'invite') || ''
  if (location.hash || location.search) history.replaceState(null, '', '/')
  if ((await refresh()) && code) {
    if (status.account) {
      show('account')
      $('guide').textContent = 'Sign out first to use this ' + (reset ? 'recovery link.' : 'invitation.')
    } else show(reset ? 'recover' : 'join')
  }
}
init()
window.addEventListener('hashchange', init)
window.addEventListener('pageshow', (e) => {
  if (e.persisted) refresh()
})
setInterval(() => {
  if (!document.hidden) refresh()
}, 12000)
