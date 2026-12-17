// Titles are also the complete list of game soundtrack URLs. They never
// come from a player, a room title or a saved free-form string.
export const tracks = {
  arrival: 'Arrival',
  atrium: 'Sunlit Atrium',
  canopy: 'Canopy',
  understory: 'Understory',
  storm: 'Thunder Veil',
  vault: 'Resonance',
  vesper: 'Vesper',
}
const themes = {
  port: 'arrival',
  city: 'atrium',
  jungle: 'canopy',
  storm: 'storm',
  spark: 'vault',
  lab: 'vesper',
  spire: 'vesper',
  coils: 'vault',
  void: 'vesper',
}

// Cross the tail into the first bar without a gap. The bundled synth
// already wraps all its notes and echoes at the seam.
function seam(buf) {
  const len = Math.min(Math.floor(buf.sampleRate * 3.2), Math.floor(buf.length / 3))
  if (len < 2) return 0
  for (let i = 0; i < buf.numberOfChannels; i++) {
    const a = buf.getChannelData(i)
    for (let j = 0; j < len; j++) {
      const at = a.length - len + j,
        phase = (j / (len - 1)) * Math.PI * 0.5
      a[at] = a[at] * Math.cos(phase) + a[j] * Math.sin(phase)
    }
  }
  return len / buf.sampleRate
}

export function soundtrack(ctx, bus) {
  let playing, pending, retiring, timer, retry
  let setting = 'auto',
    region,
    enabled = false,
    forest = 'canopy'
  const pick = () =>
    setting === 'auto' ? (region === 'jungle' ? forest : themes[region] || 'arrival') : setting
  function retire(player, fade) {
    if (!player) return
    const now = ctx.currentTime
    player.gate.gain.setTargetAtTime(0, now, fade)
    player.source.stop(now + fade * 6)
  }
  function rotate() {
    clearTimeout(timer)
    if (!enabled || !playing || setting !== 'auto' || region !== 'jungle') return
    // No musical tell when passing a loop, finding an item or changing
    // clearings. Alternate on the musical clock, even if standing still.
    const due = playing.end - ctx.currentTime - 4.5
    timer = setTimeout(
      () => {
        if (ctx.currentTime < playing.end - 4.6) return rotate()
        forest = forest === 'canopy' ? 'understory' : 'canopy'
        update()
      },
      Math.max(0, due * 1000),
    )
  }
  async function update() {
    const key = pick()
    if (pending && (pending.key !== key || !enabled)) {
      pending.controller.abort()
      pending = null
    }
    clearTimeout(timer)
    clearTimeout(retry)
    if (!enabled || pending) return
    if (playing?.key === key) return rotate()
    const task = (pending = { key, controller: new AbortController() })
    try {
      const response = await fetch('/' + key + '.mp3', { signal: task.controller.signal })
      if (!response.ok) throw Error('Music unavailable')
      const data = await response.arrayBuffer()
      if (task !== pending) return
      const buf = await ctx.decodeAudioData(data)
      if (task !== pending) return
      const studio = response.headers.get('X-Score') === 'studio'
      const gate = ctx.createGain(),
        source = ctx.createBufferSource()
      gate.gain.value = 0
      source.buffer = buf
      source.loop = true
      source.loopStart = studio ? seam(buf) : 0
      source.connect(gate).connect(bus)
      source.onended = () => {
        source.disconnect()
        gate.disconnect()
        if (retiring?.source === source) retiring = null
      }
      source.start(0, source.loopStart)
      const gain = studio ? (key === 'vesper' ? 0.3 : 0.37) : 0.66
      gate.gain.setTargetAtTime(gain, ctx.currentTime, 0.67)
      // Keep only the outgoing and incoming tracks. Holding all seven
      // decoded stereo buffers can otherwise exhaust a phone tab.
      retire(retiring, 0.012)
      retiring = playing
      retire(retiring, 0.63)
      playing = { key, source, gate, end: ctx.currentTime + buf.duration - source.loopStart }
      pending = null
      rotate()
    } catch {
      if (task !== pending) return
      pending = null
      // Keep the previous bed playing through a transient network loss.
      retry = setTimeout(update, 12000)
    }
  }
  return (zone, mode, active) => {
    if (zone === region && mode === setting && active === enabled) return
    region = zone
    setting = mode
    enabled = active
    update()
  }
}
