import { announce, innerVoice, playCue } from './sound.js'
import { asides, greeting } from './speech.js'
import { guestVoice } from './ticket.js'
import { flyleaf } from './waybook.js'

// One private view of the actual tarmac. The world clock, other guests,
// account, ticket route and public book never depend on this playback.
export function resortWelcome({ $, S, pass, steeringKeys, stopWalking }) {
  const root = $('#welcome'),
    start = $('#beam'),
    words = $('#arrivalWords'),
    skip = $('#skipWelcome'),
    next = $('#turnPage'),
    audio = $('#audio')
  const quiet = matchMedia('(prefers-reduced-motion: reduce)')
  const narrow = matchMedia('(max-width: 670px) and (max-aspect-ratio: 13/10)')
  const sounds = new Set()
  let pending = false,
    began = 0,
    previous = -1,
    paused = false
  // These are two separate clocks. The book between them stays open as
  // long as the reader wants. Background tabs spend no time on either one.
  const greetingAt = 0.54,
    thoughtAt = 0.42
  const remember = (stop) => {
    if (stop) sounds.add(stop)
  }
  function speakGreeting(t) {
    remember(announce('welcome', Math.max(0, greetingAt - t), Math.max(0, t - greetingAt)))
  }
  function speakThought(t) {
    const voice = guestVoice()
    if (voice !== 'off') caption(asides.wing)
    if (voice === '0' || voice === '1')
      remember(innerVoice('guest' + voice + 'wing', undefined, t - thoughtAt))
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && S.welcome) paused = true
  })
  const effect = (what) => {
    remember(playCue(what))
  }
  function end() {
    pending = false
    if (!S.welcome) return
    for (const stop of sounds) stop()
    sounds.clear()
    paused = false
    S.welcome = null
    root.hidden = true
    document.body.classList.remove('arriving')
    $('#help').before(audio)
    if (document.activeElement === audio) audio.blur()
    words.textContent = ''
  }
  function stage(name) {
    S.welcome.stage = root.dataset.stage = name
    start.hidden = name !== 'postcard'
    next.hidden = name !== 'leaf'
    if (name === 'postcard') start.focus({ preventScroll: true })
    if (name === 'leaf') next.focus({ preventScroll: true })
  }
  function caption(text, printed = false) {
    words.classList.toggle('readOut', printed)
    words.hidden = !text
    if (words.textContent !== text) words.textContent = text
  }
  function show(replay = false) {
    if (S.room?.id !== 1 || !S.id || S.welcome || $('dialog').open) return
    pending = false
    stopWalking()
    pass.welcome()
    S.welcome = { t: 0, stage: '', quiet: quiet.matches, page: 0, replay }
    root.hidden = false
    document.body.classList.add('arriving')
    $('#arrivalTools').prepend(audio)
    caption('')
    stage('postcard')
    if (replay) play()
  }
  function ready() {
    if (pending && S.room?.id === 1 && S.pos?.room === 1) show()
  }
  function play() {
    if (S.welcome?.stage !== 'postcard') return
    stage('sky')
    began = performance.now()
    previous = -1
    effect('holiday')
    paused = false
    speakGreeting(0)
  }
  function page() {
    const w = S.welcome
    w.page = narrow.matches ? (w.turnedAt == null ? 1 : 2) : 0
    next.textContent = w.page === 1 ? 'Turn the page' : w.replay ? 'See the ticket' : 'Take my ticket'
    const text = w.page ? flyleaf[w.page - 1] : flyleaf.flat()
    caption((w.page === 2 ? '' : 'From an earlier guest. ') + text.join(' '), true)
  }
  function take() {
    const w = S.welcome
    if (w?.stage !== 'leaf') return
    if (w.page === 1) {
      w.turnedAt = performance.now()
      page()
      effect('paper')
      return
    }
    caption('')
    stage('fold')
    began = performance.now()
    previous = -1
    paused = false
    w.t = 0
    effect('paper')
  }
  start.onclick = play
  next.onclick = take
  skip.onclick = end
  const read = () => {
    if (S.welcome?.stage === 'leaf') page()
  }
  narrow.addEventListener('change', read)

  function frame(ms, blocked) {
    if (S.steering || S.room?.id !== 1 || S.pos?.room !== 1 || (blocked && S.welcome)) {
      end()
      return
    }
    if (blocked) return
    const w = S.welcome
    if (!w) return
    w.quiet = quiet.matches
    if (document.hidden || w.stage === 'leaf' || w.stage === 'postcard') return
    const fold = w.stage === 'fold'
    if (paused) {
      paused = false
      began = ms - w.t * 1000
      if (!fold && w.t < 7.23) speakGreeting(w.t)
      if (fold && w.t >= thoughtAt) speakThought(w.t)
    }
    const t = (w.t = Math.max(0, ms - began) / 1000)
    const crossed = (n) => previous < n && t >= n
    // Do not stack old sounds on a slow frame or after a suspended phone.
    const cue = (n, name) => {
      if (crossed(n) && t - n < 0.35) effect(name)
    }
    if (fold) {
      if (t >= 4.24) return end()
      if (crossed(thoughtAt)) speakThought(t)
      cue(1.67, 'crease')
      cue(3.32, 'paperFlight')
    } else {
      if (crossed(greetingAt)) caption(greeting[0])
      if (crossed(3.63)) stage('beam')
      cue(3.63, 'resortBeam')
      if (crossed(4.19)) caption(greeting[1])
      if (crossed(5.63)) stage('desk')
      cue(6.94, 'deskBell')
      if (crossed(7.23)) caption('')
      if (crossed(7.97)) stage('board')
      cue(8.55, 'flaps')
      if (crossed(9.48)) caption('Beam in online. Beam out offline. Please stand by.', true)
      if (crossed(10.97)) {
        page()
        stage('leaf')
        effect('paper')
      }
    }
    previous = t
  }
  function key(e) {
    const w = S.welcome
    if (!w || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || e.key === 'Tab' || e.key === 'Shift')
      return false
    if (['Enter', ' ', 'f', 'F'].includes(e.key)) {
      if (e.key !== 'f' && e.key !== 'F' && (e.target === skip || e.target === audio)) return true
      e.preventDefault()
      if (!e.repeat) {
        if (w.stage === 'postcard') play()
        else if (w.stage === 'leaf') take()
        else end()
      }
      return true
    }
    // A movement or menu shortcut takes effect on this very press.
    // Media keys, modifiers and unrelated shortcuts leave the story alone.
    const key = e.key.toLowerCase()
    if (key !== 'escape' && !steeringKeys.includes(key) && !/^[/tv1-6h?mgli`p]$/.test(key)) return false
    end()
    if (e.key === 'Escape') {
      e.preventDefault()
      return true
    }
    return false
  }
  return {
    ready,
    frame,
    end,
    key,
    replay: () => show(true),
    hello(fresh) {
      end()
      pending = fresh
    },
  }
}
