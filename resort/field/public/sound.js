import { lineFor } from './orchestra.js'
import { tracks, soundtrack } from './soundtrack.js'
import { speakers, recital } from './speech.js'
import { foley, stepGain } from './foley.js'
// Only local files. Playback starts with an explicit gesture.
const clamp = (v) => Math.min(1, Math.max(0, v))
function setting(key, fallback) {
  const v = Number(localStorage[key] ?? fallback)
  return Number.isFinite(v) ? clamp(v) : fallback
}
let ctx,
  master,
  effects,
  speech,
  mix,
  chamber,
  dialogue,
  player,
  zone,
  wanted = localStorage.meridianSound !== 'off',
  choice = Object.hasOwn(tracks, localStorage.meridianTrack) ? localStorage.meridianTrack : 'auto',
  on = false
let volume = setting('meridianVolume', 0.45),
  level = setting('meridianEffects', 0.69),
  // Older guests had a single effects fader. Carry its balance (including
  // silence) into their first visit, then remember each channel separately.
  voices = setting('meridianVoices', Math.round(level * 80) / 100)
// The mastered tracks are much louder than a short synthesized click.
const effectScale = 1.82,
  voiceScale = effectScale / 0.8
function adjust(g, n) {
  if (g) g.gain.setTargetAtTime(n, ctx.currentTime, 0.039)
}
export function tune(n, group = 'music') {
  const isMusic = group === 'music'
  if (Number.isFinite(n)) {
    if (isMusic) {
      localStorage.meridianVolume = volume = clamp(n)
      adjust(master, volume)
      if (!volume) chamber?.clear()
      music(zone)
    } else if (group === 'voices') {
      const silent = !voices
      localStorage.meridianVoices = voices = clamp(n)
      adjust(speech, voices * voiceScale)
      if (!voices) dialogue?.clear()
      if (silent !== !voices) ++epoch
    } else {
      localStorage.meridianVoices ??= voices
      localStorage.meridianEffects = level = clamp(n)
      adjust(effects, level * effectScale)
      if (!level) mix?.clear()
    }
  }
  return isMusic ? volume : group === 'voices' ? voices : level
}

export function music(place) {
  zone = place
  player?.(zone, choice, on && volume > 0 && !document.hidden)
}
export function song(name) {
  if (name === 'auto' || Object.hasOwn(tracks, name)) {
    localStorage.meridianTrack = choice = name
    music(zone)
  }
  return choice
}
let epoch = 0
function pause() {
  ++epoch
  on = false
  chamber?.clear()
  mix?.clear()
  dialogue?.clear()
  music(zone)
  if (ctx?.state !== 'closed') return ctx?.suspend()
}
// Start from the gesture itself. A mobile browser can revoke activation
// before the next network response or game event.
export async function startSound() {
  if (!wanted || document.hidden) return false
  if (!ctx) {
    ctx = new AudioContext()
    const limit = ctx.createDynamicsCompressor()
    limit.threshold.value = -13
    limit.knee.value = 8
    limit.ratio.value = 6
    limit.attack.value = 0.003
    limit.release.value = 0.21
    limit.connect(ctx.destination)
    master = ctx.createGain()
    master.gain.value = volume
    const duck = ctx.createGain()
    master.connect(duck).connect(limit)
    effects = ctx.createGain()
    effects.gain.value = level * effectScale
    effects.connect(limit)
    mix = foley(ctx, effects)
    speech = ctx.createGain()
    speech.gain.value = voices * voiceScale
    speech.connect(limit)
    dialogue = speakers(ctx, speech, duck)

    player = soundtrack(ctx, master)
  }
  const starting = !on
  const ticket = epoch
  on = true
  if (starting) nextRain = nextBell = 0
  if (ctx.state !== 'running') await ctx.resume()
  if (!on || !wanted || document.hidden || ticket !== epoch) return false
  if (starting && voices > 0) dialogue.load('ruckus')
  music(zone)
  return true
}
export async function switchSound() {
  wanted = !wanted
  localStorage.meridianSound = wanted ? 'on' : 'off'
  if (!wanted) {
    await pause()
    return false
  }
  if (await startSound()) playCue('ready')
  return wanted
}
// Remember mute across reloads, reconnects and iOS interruptions. A
// click on the speaker itself is only ever a toggle.
export function armSound(button, show, fail) {
  show(wanted)
  const error = () => {
    wanted = false
    pause()?.catch(() => {})
    show(false)
    fail()
  }
  const wake = (e) => {
    if (!wanted || document.hidden || button.contains(e.target)) return
    if (e.type === 'pointerdown' && e.pointerType !== 'mouse') return
    if (e.type === 'keydown' && (e.repeat || e.metaKey || e.altKey || e.ctrlKey)) return
    if (!on || ctx?.state !== 'running') startSound().catch(error)
  }
  for (const name of ['keydown', 'pointerdown', 'pointerup', 'touchend', 'click'])
    document.addEventListener(name, wake, { capture: true, passive: true })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()?.catch(() => {})
    else if (wanted && ctx)
      startSound().catch(() => {
        on = false
      })
  })
  button.onclick = () => {
    const task = switchSound()
    show(wanted)
    task.catch(error)
  }
}
let lastAnnouncement, lastRecital
// A memory never sends a game command. Give the new words a clear
// channel even if the last speaker is still finishing a verse.
export function replayVoice(clip, end) {
  if (!on || !voices || document.hidden || !recital(clip)) return
  lastRecital?.stop()
  lastRecital = dialogue.play({ clip, delay: 0 }, 0, 1, end)
  return lastRecital?.stop
}
export function announce(clip, delay = 0, seek) {
  if (!on || !voices || document.hidden || !clip) return
  lastAnnouncement?.stop()
  const voice = (lastAnnouncement = dialogue.play({ clip, delay, seek }, 0, 1))
  return voice.stop
}
// No networked action or dialogue history for a guest thinking aloud.
export function innerVoice(clip, onEnd, seek) {
  if (!on || !voices || document.hidden) return
  return dialogue?.play({ clip, seek }, 0, 0.55, onEnd)?.stop
}
export function playCue(what) {
  if (on && level > 0) return mix.play(typeof what === 'string' ? { what } : what)
}
// Keep the listener at the suit even when the camera is pulled back.
// The camera's right vector defines the stereo field in either view.
function distance(point, listener, eye) {
  const x = point.x - listener.x,
    z = point.z - listener.z
  const d = Math.hypot(x, z),
    e = eye.matrixWorld.elements
  return { pan: (0.86 * (x * e[0] + z * e[2])) / Math.max(d, 1.96), gain: 1 / (1 + (d / 6.8) ** 2) }
}
// Long lines stay attached to their source, even if the listener turns
// the camera or wanders away. The listener stays at the suit.
function atSource(line, point, ear, eye, gain, width, floor = 0) {
  const track = () => {
    const { pan, gain } = distance(point, ear, eye)
    const x = point.x - ear.x,
      z = point.z - ear.z,
      axis = eye.matrixWorld.elements
    const behind = Math.max(0, (x * axis[8] + z * axis[10]) / Math.max(2, Math.hypot(x, z)))
    return {
      pan: width * pan,
      level: floor + (1 - floor) * Math.sqrt(gain),
      tone: (0.72 + 0.28 * gain) * (1 - 0.29 * behind),
    }
  }
  return dialogue.play({ ...line, zone, track }, track().pan, gain)
}
// Only distant players recede into the white mist. Keep local feedback,
// a voice or an item aimed at the listener clear.
function mist(room, near, gain) {
  return room === 350 && !near && gain < 0.8 ? 710 + 15100 * gain ** 3 : undefined
}
export function score(m, origin, target, listener, eye) {
  if (!on || !(level || voices) || !listener || document.hidden) return
  const owner = m.id === listener.p.id
  if ((owner && m.trip) || (!owner && m.k === 62 && m.what === 'press')) return
  const ear = listener.root.position
  const a = owner ? { gain: 1, pan: 0 } : distance(origin, ear, eye)
  const b = target ? distance(target, ear, eye) : a
  const take = m.what === 'take'
  const close = owner || m.target === listener.p.id
  const cue =
    m.response ??
    (m.bot
      ? m.bad
        ? null
        : 'catch'
      : m.what === 'tumble' && !m.bad
        ? m.small
          ? 'shrink'
          : 'restore'
        : null)
  const gain = close ? 1 : Math.max(a.gain, b.gain) * 0.76
  const cutoff = mist(m.room, close, a.gain)
  if (cue) mix.play({ what: 'room', cue }, { pan: a.pan, end: b.pan, gain, cutoff })
  if (m.response === 'warm') return
  if (m.vocal) {
    lastRecital?.stop()
    const nearEar = m.vocal.clip.startsWith('echo')
    const voice = (lastRecital = !voices
      ? null
      : nearEar
        ? dialogue.play({ ...m.vocal, zone }, 0.08, 1)
        : atSource(m.vocal, target || origin, ear, eye, 1, 0.78, 0.72))
    const stopMix = mix.play(m, {
      pan: nearEar ? -0.8 : b.pan,
      end: nearEar ? 0.08 : b.pan,
      gain: nearEar ? 1 : Math.max(0.55, gain),
    })
    return {
      beat: voice?.beat,
      stop() {
        voice?.stop()
        stopMix?.()
      },
    }
  }
  if (m.vision) {
    const stop = mix.play(m, { pan: a.pan, end: b.pan, gain })
    return { stop }
  }
  if (m.outcome) {
    const stopMix = mix.play(m, { pan: a.pan, gain, cutoff })
    const voice =
      !voices || !m.outcome.clip
        ? null
        : owner
          ? dialogue.play({ ...m.outcome, zone }, 0.09, 1)
          : atSource({ ...m.outcome, cutoff }, origin, ear, eye, 0.82, 1)
    return {
      beat: voice?.beat,
      stop() {
        voice?.stop()
        stopMix?.()
      },
    }
  }
  if (
    m.what === 'give' ||
    m.what === 'throw' ||
    m.what === 'feed' ||
    take ||
    m.what === 'drop' ||
    m.what === 'aim'
  ) {
    mix.play(m, { pan: take ? b.pan : a.pan, end: take ? a.pan : b.pan, gain, cutoff })
  } else if (m.site) mix.play(m, { pan: a.pan, end: b.pan, gain, cutoff })
  else mix.play(m, { pan: a.pan, gain, cutoff })
}

// Room cues are not gestures. They can keep playing while a guest works,
// but must stop when the listener crosses the boundary.
export const soundEpoch = () => (on && (level || voices) && !document.hidden ? epoch : -1)
export function roomSound(m, origin, target, listener, eye, points) {
  if (!listener || !on || document.hidden || m.silent) return
  const pipes = m.cue === 'choral'
  if (pipes ? !volume : !(level || voices)) return
  // A separate bus lets music survive muting effects and vice versa.
  const source = pipes ? (chamber ??= foley(ctx, master)) : mix
  const ear = listener.root.position
  const a = distance(origin, ear, eye),
    b = target ? distance(target, ear, eye) : a
  const voice = lineFor(m)
  const leak = m.cue === 'hunger' && m.room !== 299
  const home = m.local && !target
  const pan = home ? 0 : a.pan
  const gain =
    (m.gain ?? 1) *
    (home ? 1 : m.ambient ? Math.sqrt(a.gain) : 0.46 + 0.54 * Math.sqrt(a.gain)) *
    (leak ? 0.57 : 1)
  const pans = points?.map((point) => distance(point, ear, eye).pan)
  const stop = source.play({ ...m, what: 'room', pans, id: undefined }, { pan, end: b.pan, gain })
  const spoken =
    !voices || !voice
      ? null
      : home
        ? dialogue.play({ ...voice, zone }, 0, Math.sqrt(gain))
        : atSource(
            voice,
            origin,
            ear,
            eye,
            m.cue === 'movie' ? 0.97 : leak ? 0.51 : m.cue === 'wind' ? 0.68 : Math.sqrt(m.gain ?? 1),
            leak ? 0.95 : 0.6,
            m.cue === 'movie' ? 0.82 : leak ? 0.7 : 0.52,
          )
  return {
    beat: spoken?.beat,
    stop() {
      spoken?.stop()
      stop?.()
    },
  }
}

let nextRain = 0,
  nextBell = 0
let nextChirp = 0
export function environment(room, avatars, me, eye, shower = 0, flock = []) {
  if (!on || !level || document.hidden) return
  const own = avatars.get(me)
  if (!own) return
  const listener = own.root.position
  const sheltered = room.id === 137 || room.id === 284
  for (const a of avatars.values()) {
    if (a.obscured) continue
    if (a.rustle) {
      const leaf = a.rustle
      const d = Math.hypot(leaf.x - listener.x, leaf.z - listener.z)
      if (d < 10) {
        const pos = distance(leaf, listener, eye)
        const gain = (a === own ? 0.43 : 0.72) * a.run * pos.gain * Math.min(1, (10 - d) / 4)
        mix.play({ what: 'rustle', size: leaf.size }, { pan: pos.pan, gain })
      }
    }
    if (!a.contact || a.p.afar) continue
    const { foot, wet, sprint = 0 } = a.contact
    const pos = distance(a.root.position, listener, eye)
    const gain = stepGain(a === own, sprint) * pos.gain * a.run
    if (gain < 0.03) continue
    const zone = room.zone
    mix.play(
      {
        what: 'walk',
        foot,
        sprint,
        carpet: room.id === 314,
        soft: zone === 'jungle' || zone === 'storm',
        wet: !sheltered && (wet || zone === 'storm' || room.id === 251 || shower > 0.32),
        metal: ['lab', 'coils', 'spark'].includes(zone),
      },
      { pan: a === own ? (foot ? 0.12 : -0.12) : pos.pan, gain, cutoff: mist(room.id, a === own, pos.gain) },
    )
  }
  const t = ctx.currentTime,
    cue = room.cue
  if (!cue && room.zone === 'jungle' && t > nextChirp)
    for (const ray of flock) {
      if (!ray.sound || ray.dist > 15) continue
      const pos = distance(ray, listener, eye)
      mix.play(
        { what: 'ray', fright: ray.sound === 'flush', high: ray.blue },
        { pan: pos.pan, gain: pos.gain * 0.53 },
      )
      nextChirp = t + 2.35
      break
    }
  const balance = () => {
    const a = (cue.heading * Math.PI) / 4,
      e = eye.matrixWorld.elements
    return (Math.sin(a) * e[0] - Math.cos(a) * e[2]) * 0.8
  }
  if (cue?.type === 'bells' && t > nextBell) {
    mix.play({ what: 'bells' }, { gain: 0.42, pan: balance() })
    nextBell = t + 13.41
  }
  const storm = room.zone === 'storm',
    distant = cue?.type === 'rain'
  if (!sheltered && (storm || distant || room.id === 251 || shower > 0.08) && t > nextRain) {
    mix.play(
      { what: 'rain' },
      {
        gain: storm ? 0.58 : shower > 0 ? shower * 0.48 : 0.29,
        pan: distant ? balance() : 0.21 * Math.sin(t * 2.44),
      },
    )
    nextRain = t + (distant ? 1.67 : 0.776)
  }
}
