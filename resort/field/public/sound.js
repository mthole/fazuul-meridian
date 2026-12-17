import { speakers } from './speech.js'
import { foley } from './foley.js'
// Only local files. Playback starts with an explicit gesture.
const clamp = (v) => Math.min(1, Math.max(0, v))
function setting(key, fallback) {
  const v = Number(localStorage[key] ?? fallback)
  return Number.isFinite(v) ? clamp(v) : fallback
}
let ctx,
  master,
  effects,
  mix,
  dialogue,
  current,
  on = false
let volume = setting('meridianVolume', 0.45),
  level = setting('meridianEffects', 0.69)
// The mastered tracks are much louder than a short synthesized click.
const effectScale = 1.82
const players = new Map()
const tracks = {
  port: 'arrival',
  jungle: 'canopy',
  storm: 'canopy',
  city: 'arrival',
  spark: 'vault',
  lab: 'vesper',
  spire: 'vesper',
  coils: 'vault',
  void: 'vesper',
}
function adjust(g, n) {
  if (g) g.gain.setTargetAtTime(n, ctx.currentTime, 0.039)
}
export function tune(n, group = 'music') {
  const music = group === 'music'
  if (Number.isFinite(n)) {
    if (music) {
      localStorage.meridianVolume = volume = clamp(n)
      adjust(master, volume)
    } else {
      localStorage.meridianEffects = level = clamp(n)
      adjust(effects, level * effectScale)
      if (!level) dialogue?.clear()
    }
  }
  return music ? volume : level
}
export async function switchSound(zone) {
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
    dialogue = speakers(ctx, effects, duck)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        dialogue.clear()
        mix.clear()
      }
    })
  }
  if (on) {
    on = false
    mix.clear()
    dialogue.clear()
    await ctx.suspend()
  } else {
    // Accept the next action as soon as the user opts in. WebKit can
    // finish resuming the graph after the first physical kick arrives.
    on = true
    nextRain = nextBell = 0
    const resume = ctx.resume()
    dialogue.load('ruckus')
    try {
      await resume
    } catch (e) {
      on = false
      mix.clear()
      dialogue.clear()
      throw e
    }
    if (!on) return false
    playCue('ready')
    music(zone)
  }
  return on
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
export function score(m, origin, target, listener, eye) {
  if (!on || !level || !listener || document.hidden) return
  const owner = m.id === listener.p.id
  if (owner && m.trip) return
  const ear = listener.root.position
  const a = owner ? { gain: 1, pan: 0 } : distance(origin, ear, eye)
  const b = target ? distance(target, ear, eye) : a
  const take = m.what === 'take'
  const close = owner || m.target === listener.p.id
  const gain = close ? 1 : Math.max(a.gain, b.gain) * 0.76
  if (m.outcome) {
    const stopMix = mix.play(m, { pan: a.pan, gain })
    const voice = m.outcome.clip ? dialogue.play(m.outcome, a.pan, owner ? 1 : Math.sqrt(gain) * 0.94) : null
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
    mix.play(m, { pan: take ? b.pan : a.pan, end: take ? a.pan : b.pan, gain })
  } else if (m.site) mix.play(m, { pan: a.pan, end: b.pan, gain })
  else mix.play(m, { pan: a.pan, gain })
}
let nextRain = 0,
  nextBell = 0
export function environment(room, avatars, me, eye) {
  if (!on || !level || document.hidden) return
  const own = avatars.get(me)
  if (!own) return
  const listener = own.root.position
  for (const a of avatars.values()) {
    const n = Math.floor(a.phase / Math.PI + 0.5)
    const foot = a.step !== undefined && n !== a.step
    a.step = n
    if (!foot || a.run < 0.32 || a.p.afar) continue
    const pos = distance(a.root.position, listener, eye)
    const gain = (a === own ? 0.55 : 0.34) * pos.gain * a.run
    if (gain < 0.051) continue
    const zone = room.zone
    mix.play(
      {
        what: 'walk',
        foot: n % 2,
        soft: zone === 'jungle' || zone === 'storm',
        wet: zone === 'storm' || room.id === 251,
        metal: ['lab', 'coils', 'spark'].includes(zone),
      },
      { pan: a === own ? (n % 2 ? 0.12 : -0.12) : pos.pan, gain },
    )
  }
  const t = ctx.currentTime,
    cue = room.cue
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
  if ((storm || distant || room.id === 251) && t > nextRain) {
    mix.play(
      { what: 'rain' },
      { gain: storm ? 0.58 : 0.29, pan: distant ? balance() : 0.21 * Math.sin(t * 2.44) },
    )
    nextRain = t + (distant ? 1.67 : 0.776)
  }
}
export async function music(zone) {
  const key = tracks[zone] || 'arrival'
  if (!on || current === key) return
  current = key
  if (!players.has(key)) {
    const level = ctx.createGain()
    level.gain.value = 0
    level.connect(master)
    players.set(key, level)
    try {
      const res = await fetch('/' + key + '.mp3')
      const buf = await ctx.decodeAudioData(await res.arrayBuffer())
      const src = ctx.createBufferSource()
      if (key !== 'vault') {
        const len = Math.floor(buf.sampleRate * 3.2)
        for (let i = 0; i < buf.numberOfChannels; i++) {
          const a = buf.getChannelData(i)
          for (let j = 0; j < len; j++) {
            const at = a.length - len + j,
              phase = (j / (len - 1)) * Math.PI * 0.5
            a[at] = a[at] * Math.cos(phase) + a[j] * Math.sin(phase)
          }
        }
        src.loopStart = len / buf.sampleRate
      }
      src.loop = true
      src.buffer = buf
      src.connect(level)
      src.start(0, src.loopStart)
    } catch {
      players.delete(key)
      level.disconnect()
      if (current === key) current = null
      return
    }
  }
  for (const [k, l] of players)
    l.gain.setTargetAtTime(
      k === current ? (k === 'vault' ? 0.68 : k === 'vesper' ? 0.29 : 0.38) : 0,
      ctx.currentTime,
      0.71,
    )
}
