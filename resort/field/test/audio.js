// Render the shipped synthesizer via the browser's real audio graph.
// Headless CI can detect a silent cue without a microphone or sound card.
import { chromium } from 'playwright'
import { announcements, recitals, roomTakes, innerVoices } from '../public/speech.js'
import { recordings } from '../outcomes.js'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import assert from 'node:assert/strict'
const proc = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: ':memory:', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
try {
  const [out] = await once(proc.stdout, 'data')
  const url = out.toString().match(/http:\/\/[^\s]*/)[0]
  browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL || 'chrome', headless: true })
  const p = await browser.newPage()
  await p.route('**/main.js', (r) => r.fulfill({ body: '', contentType: 'text/javascript' }))
  await p.goto(url)
  const results = await p.evaluate(async () => {
    const { foley } = await import('/foley.js')
    const { duration, timing } = await import('/acting.js')
    const list = [
      ...new Set([
        ...Object.keys(timing),
        'laugh',
        'wink',
        'giggle',
        'sigh',
        'nod',
        'smile',
        'blush',
        'yawn',
        'snort',
        'sit',
        'grin',
        'salute',
        'travel',
        'bells',
        'rain',
        'ready',
        'win',
        'key',
        'postmark',
        'teleport',
      ]),
    ]
    const metrics = {}
    const visions = [
      'coils',
      'tower',
      'probe',
      'particles',
      'galaxies',
      'dancers',
      'stars',
      'hunter',
      'contact',
      'haze',
      'statues',
    ]
    const { recital } = await import('/speech.js')
    const extra = {
      step: { what: 'walk' },
      padded: { what: 'walk', carpet: true },
      misted: { what: 'walk' },
      steam: { what: 'loss', cause: 'steam' },
      beam: { what: 'loss', cause: 'beam' },
      wongum: { what: 'loss', cause: 'wongum' },
      cloak: { what: 'loss', cause: 'cloak' },
      stone: { what: 'recital', vocal: recital('stone3') },
      oracle: { what: 'recital', vocal: recital('oracle') },
      whispering: { what: 'recital', vocal: recital('echo5') },
      sip: { what: 'drink', vision: 'particles' },
      dry: { what: 'drink', bad: true },
      memory: { what: 'recall', vision: 'dancers' },
      port: { what: 'stand', vision: 'port' },
      dismissed: { what: 'stand', vision: 'port' },
    }
    for (const k of [2, 8, 11, 12, 13, 15, 18, 19, 21, 23, 32, 35, 38, 49, 52, 58, 60, 61, 63, 64, 68])
      extra['inspect/' + k] = { what: 'inspect', k }
    for (const k of [6, 9, 29]) extra['read/' + k] = { what: 'read', k }
    extra.ratchet = { what: 'kick', k: 44, out: 17 }
    extra.noTicket = { what: 'feed', room: 351, bad: true, k: 4 }
    extra.copy = { what: 'aim', k: 28, out: 13 }
    const { lifetime, lineFor } = await import('/orchestra.js')
    // Render all environmental cues, plus the short answers that follow
    // the actor's own timeline (so don't need a room lifetime).
    const responses = [
      'warm',
      'blur',
      'fan',
      'antenna',
      'snap',
      'dodge',
      'catch',
      'mesh',
      'shield',
      'burst',
      'full',
      'grab',
      'shrink',
      'restore',
    ]
    const variations = {
      choral2: { cue: 'choral', phrase: 1 },
      choral3: { cue: 'choral', phrase: 2 },
      choral4: { cue: 'choral', phrase: 3 },
      near: { cue: 'rumble', near: true },
      empty: { cue: 'pinpricks', parts: [] },
      return: { cue: 'lid', room: 193 },
      echo: { cue: 'hunger', room: 304 },
      squeeze: { cue: 'converter', room: 137 },
      rain: { cue: 'converter', room: 251 },
      bubble: { cue: 'converter', room: 284 },
      cold: { cue: 'pulse', warm: false },
      fade: { cue: 'chorus', count: 2, rising: false },
      retract: { cue: 'globes', count: 0, previous: 5 },
      ready: { cue: 'relay', lights: [true, true, true, true] },
      ring: { cue: 'refused', fault: 'ring' },
      load: { cue: 'refused', fault: 'load' },
      darkness: { cue: 'pulses', count: 0 },
      late: { cue: 'movie', frame: 843, elapsed: 18.1 },
    }
    for (const room of [7, 24, 86, 152, 172, 202, 262, 294, 295, 296, 314, 315, 317, 319, 329, 337, 338])
      variations['study' + room] = { cue: 'reading', room }
    for (const frame of [836, 837, 838, 840, 841, 842, 843, 845, 846, 847, 848])
      variations[frame] = { cue: 'movie', frame }
    for (const cue of [
      'flow',
      'seam',
      'cloak',
      'detector',
      'seal',
      'link',
      'flood',
      'circuit',
      'resonate',
      'shaft',
    ])
      variations[cue + 'Off'] = { cue, on: false }
    for (const name of [...Object.keys(lifetime), ...responses, ...Object.keys(variations)]) {
      const cue = variations[name]?.cue ?? name
      const room = { hunger: 299, lid: 349, chorus: 303, pulses: 311, projector: 333 }[cue]
      const m = {
        what: 'room',
        cue,
        room,
        frame: 835,
        on: true,
        rising: true,
        count: cue === 'payout' ? 12 : 3,
        fresh: [0, 2, 5, 9],
        number: 27,
        previous: 2,
        trail: [5, 4, 1],
        want: 14,
        parts: [{ index: 2 }, { index: 1 }, { index: 0 }],
        pans: [-0.82, 0, 0.77, 0.29],
        warm: true,
        charged: true,
        swap: true,
        lights: [false, true, false, false],
        switched: [0, 1, 2, 3],
        fault: 'channels',
        ...variations[name],
      }
      if (name === 'echo' && !lineFor(m)?.cutoff) throw Error('No wall filter')
      if (name === 'hunger' && lineFor(m)?.cutoff) throw Error('Voice filtered in own room')
      if (name === 'late' && lineFor(m)?.seek !== m.elapsed) throw Error('Voice missed the start offset')
      extra['room/' + name] = m
    }
    for (const kind of [...list, 'rejected', 'sweep', 'mute', 'busy', ...visions, ...Object.keys(extra)]) {
      const vision = visions.includes(kind) ? kind : null
      const rate = 24000,
        what = vision ? 'think' : kind === 'sweep' ? 'give' : kind === 'rejected' ? 'combine' : kind
      const cue = extra[kind] ?? (vision ? { what, vision, k: 50 } : { what, bad: kind === 'rejected' })
      const ctx = new OfflineAudioContext(
        2,
        Math.ceil(
          (cue.what === 'room'
            ? (lifetime[cue.cue] ?? 2) + 0.21 - (cue.elapsed || 0)
            : Math.max(
                duration(cue.what, cue) + 1.56,
                extra[kind] ? (cue.vision === 'port' ? 17 : 6) : 3.2,
              )) * rate,
        ),
        rate,
      )
      const bus = ctx.createGain()
      bus.connect(ctx.destination)
      const mix = foley(ctx, bus)
      if (kind === 'busy') {
        for (let i = 0; i < 36; i++) mix.play({ id: i + 1, what: 'press' }, { gain: 0.1 })
      } else {
        const stop = mix.play(
          cue,
          kind === 'sweep' ? { pan: -0.85, end: 0.85 } : kind === 'misted' ? { cutoff: 1200 } : {},
        )
        if (kind === 'dismissed') stop()
        if (kind === 'mute') mix.clear()
      }
      const queued = mix.active
      const buf = await ctx.startRendering()
      const l = buf.getChannelData(0),
        r = buf.getChannelData(1)
      let peak = 0,
        total = 0,
        treble = 0,
        first = Infinity,
        last = 0,
        at = 0,
        L = 0,
        R = 0
      for (let i = 0; i < l.length; i++) {
        const val = Math.max(Math.abs(l[i]), Math.abs(r[i]))
        if (!Number.isFinite(val)) throw Error(kind + ' has invalid samples')
        if (val > 0.001) {
          first = Math.min(first, i / rate)
          last = i / rate
        }
        if (peak < val) {
          peak = val
          at = i / rate
        }
        total += val * val
        if (i) treble += (l[i] - l[i - 1]) ** 2 + (r[i] - r[i - 1]) ** 2
        if (i < rate * 0.35) L += l[i] ** 2 - r[i] ** 2
        if (i > rate * 0.95) R += r[i] ** 2 - l[i] ** 2
      }
      metrics[kind] = {
        vision,
        peak,
        treble,
        rms: Math.sqrt(total / l.length),
        at,
        first,
        last,
        L,
        R,
        queued,
      }
    }
    return metrics
  })
  for (const [what, m] of Object.entries(results)) {
    if (what === 'mute' || what === 'dismissed') {
      assert.equal(m.peak, 0)
      assert.equal(m.queued, 0)
    } else if (what === 'busy') assert.equal(m.queued, 24)
    else {
      assert(m.peak < 0.95, what + ' clips at ' + m.peak)
      assert(m.rms > (what.startsWith('room/') ? 0.0001 : 0.00065), what + ' is too quiet at ' + m.rms)
      if (m.vision) assert(m.last > 2.5, 'Missing private sound for ' + m.vision)
      assert(m.queued === 1, what + ' scheduled ' + m.queued + ' voices')
    }
  }
  assert(results.padded.rms < results.step.rms * 0.81, 'Carpet failed to muffle footfalls')
  const walk = await p.evaluate(async () => {
    const { foley, stepGain } = await import('/foley.js')
    // Check the actual mix at game cadence. One isolated footstep won't
    // catch a loop repeating the same pair of left and right sounds.
    const rate = 44100,
      count = 18,
      interval = 0.294
    const ctx = new OfflineAudioContext(2, Math.ceil((count * interval + 0.36) * rate), rate)
    const bus = foley(ctx, ctx.destination)
    const own = stepGain(true)
    for (let i = 0; i < count; i++)
      bus.play({ what: 'walk', foot: i % 2 }, { gain: own, pan: i % 2 ? 0.12 : -0.12 }, 0.12 + i * interval)
    const data = (await ctx.startRendering()).getChannelData(0)
    const db = (a) => 10 * Math.log10(a.reduce((s, x) => s + x * x, 0) / a.length)
    const hits = Array.from({ length: count }, (_, i) =>
      db(data.subarray((0.12 + i * interval) * rate, (0.24 + i * interval) * rate)),
    )
    return {
      own,
      run: stepGain(true, 1),
      other: stepGain(false),
      peak: data.reduce((s, x) => Math.max(s, Math.abs(x)), 0),
      db: db(data),
      hits,
    }
  })
  assert(walk.db > -59 && walk.db < -51 && walk.peak < 0.045, 'Check walking mix ' + walk.db + ' dBFS')
  assert(walk.other < walk.own && walk.run < walk.own)
  for (const side of [0, 1]) {
    const hits = walk.hits.filter((_, i) => i % 2 === side)
    assert(Math.max(...hits) - Math.min(...hits) > 2.5 && new Set(hits.map((v) => v.toFixed(1))).size >= 6)
  }
  assert(
    results.misted.treble < results.step.treble * 0.58,
    'Mist did not attenuate distant high frequencies',
  )
  assert(results['room/canopy'].L > 0, 'Missing call from the first bearing')
  assert(results['room/late'].first > 0.3 && results['room/late'].last < 2, 'Replayed an earlier movie cue')
  assert(results['room/ready'].last > 1.2)
  assert(results['room/pinpricks'].last > results['room/empty'].last)
  const { sweep, combine, press, clap, kick, think } = results
  assert(sweep.L > 0.2 && sweep.R > 0.2, 'Object did not move left to right')
  assert(Math.abs(combine.at - 1.86 * 0.47) < 0.18)
  assert(Math.abs(press.at - 1.25 * 0.4) < 0.1)
  assert(Math.abs(kick.at - 1.54 * 0.43) < 0.12)
  assert(think.last > 1.2 && clap.last > 1)
  assert(results.sip.last > 3.3 && results.dry.last < 1.8, 'The empty spring should stop at the last bubbles')
  assert(results.port.last > 14.5 && results.memory.last > 2.7, 'The timeline stopped when the gesture ended')
  console.log(
    Object.keys(results).length,
    'checks for audible, unclipped actions, contact timing, stereo, overlap and mute',
  )
  if (process.env.DETAIL)
    console.table(
      Object.entries(results).map(([what, b]) => ({
        what,
        peak: b.peak.toFixed(2),
        rms: b.rms.toFixed(4),
        peakAt: b.at.toFixed(2),
        last: b.last.toFixed(2),
      })),
    )
  const takes = await p.evaluate(
    async (clips) => {
      const { speakers } = await import('/speech.js')
      const ctx = new OfflineAudioContext(2, 44100 * 6, 44100)
      const voices = speakers(ctx, ctx.destination, ctx.createGain())
      const lengths = {}
      for (const clip of clips) {
        const take = await voices.load(clip)
        if (!take || take.buf.duration < 0.5 || Math.max(...take.beats) < 0.39)
          throw Error('Silent or missing ' + clip)
        lengths[clip] = take.buf.duration
      }
      const aside = voices.play({ clip: 'pilot0think', delay: 0.25 }, 0, 0.55)
      if (!aside) throw Error('Missing pilot voice')
      voices.play({ clip: 'ruckus', delay: 1.37 }, 0.64, 0.47)
      if (voices.play({ clip: 'pilot1think' }, 0, 0.55)) throw Error('Pilot interrupted another speaker')
      await Promise.resolve()
      const output = await ctx.startRendering()
      const energy = (i, a, b) =>
        output
          .getChannelData(i)
          .subarray(Math.round(a * 44100), Math.round(b * 44100))
          .reduce((s, v) => s + v * v, 0)
      if (energy(1, 0, 1.31) > 0 || energy(1, 1.39, 2.26) < 1 || energy(1, 2.91, 3.94) < 1)
        throw Error('Voice missed its cue')
      if (energy(1, 1.4, 4.1) < 2 * energy(0, 1.4, 4.1)) throw Error('No voice panning')
      return lengths
    },
    [
      ...recordings,
      ...Object.keys(innerVoices),
      ...Object.keys(announcements),
      ...Object.keys(recitals),
      ...Object.keys(roomTakes),
    ],
  )
  assert.equal(Object.keys(takes).length, 78)
  for (const [clip, seconds] of Object.entries({ ...recitals, ...roomTakes }))
    assert(Math.abs(takes[clip] - seconds) < 0.09, 'Check the duration of ' + clip)
  console.log('Decoded all 78 local voice clips. Ruckus delay, setup, punchline and panning passed.')
  const space = await p.evaluate(async () => {
    const { soundstage } = await import('/soundstage.js')
    const result = {}
    // Send an impulse down each real voice path and a steady control
    // signal through the music fader on its own channel.
    for (const [name, clip, kind, zone] of [
      ['visor', 'pilot0fit', 'pilot', 'city'],
      ['lift', 'closing', 'lift', 'lab'],
      ['hall', 'echo4', 'clue', 'city'],
      ['square', 'snuge', 'device', 'city'],
      ['trees', 'snuge', 'device', 'jungle'],
    ]) {
      const rate = 44100,
        ctx = new OfflineAudioContext(3, rate * 3, rate)
      const fader = ctx.createGain(),
        bus = ctx.createGain()
      const merge = ctx.createChannelMerger(3),
        split = ctx.createChannelSplitter(2)
      bus.connect(split)
      for (let c = 0; c < 2; c++) split.connect(merge, c, c)
      fader.connect(merge, 0, 2)
      merge.connect(ctx.destination)
      const music = ctx.createConstantSource()
      music.connect(fader)
      music.start()
      const src = ctx.createBufferSource()
      src.buffer = ctx.createBuffer(1, rate, rate)
      src.buffer.getChannelData(0)[0.3 * rate] = 1
      const stage = soundstage(ctx, bus, fader)
      const cue = stage.start(src, { clip, kind, zone, when: 0.65, offset: 0, gain: 1, pan: 0 })
      src.start(0.65)
      const buf = await ctx.startRendering()
      const strength = (t0, t1) => {
        const a = buf.getChannelData(0),
          b = buf.getChannelData(1)
        let total = 0,
          width = 0
        for (let i = Math.floor(rate * t0); i < rate * t1; i++) {
          total += a[i] * a[i] + b[i] * b[i]
          width += (a[i] - b[i]) ** 2
        }
        return { total, width }
      }
      const bg = buf.getChannelData(2)
      result[name] = {
        first: strength(0.95, 0.954).total,
        reflections: strength(0.955, 1.23),
        tail: strength(1.23, 1.85).total,
        before: bg[rate / 2],
        during: bg[rate],
        after: bg[rate * 2.9],
      }
      cue.disconnect()
    }
    return result
  })
  for (const r of Object.values(space)) {
    assert(r.first > 0.007 && r.first < 0.63)
    assert(r.reflections.width > 0 && r.reflections.total < r.first * 0.33, 'Reflection masked direct speech')
    assert.equal(r.before, 1, 'Ducked before playback')
    assert(r.during > 0.79 && r.during < 0.96 && r.after > 0.99, 'Check the score during speech')
  }
  assert(space.hall.tail > space.lift.tail * 10 && space.lift.tail > space.visor.tail)
  assert(space.square.tail > space.trees.tail)
  console.log('Five voice spaces, stereo reflection, direct clarity and music lead-in and recovery passed')
  const settings = await p.evaluate(async () => {
    const a = await import('/sound.js')
    const events = []
    const hook = AudioScheduledSourceNode.prototype.start
    for (const C of [OscillatorNode, AudioBufferSourceNode]) {
      const start = C.prototype.start ?? hook
      C.prototype.start = function (...args) {
        events.push(this.context.state)
        return start.apply(this, args)
      }
    }
    a.playCue('ready')
    if (events.length) throw Error('Started before a gesture')
    a.tune(0.14)
    a.tune(0.72, 'effects')
    if (a.tune(undefined, 'voices') !== 0.55) throw Error('Speech follows changed effects level')
    a.tune(0.41, 'voices')
    a.music('city')
    await a.startSound()
    await new Promise((r) => setTimeout(r, 400))
    const ctx = events.length
    if (!ctx) throw Error('Audio was not enabled')
    await a.switchSound()
    a.playCue('win')
    if (events.length !== ctx) throw Error('Playing while muted')
    await a.switchSound()
    a.tune(0, 'voices')
    if (a.innerVoice('pilot1here')) throw Error('Voices mute leaked a thought')
    a.tune(0.41, 'voices')
    a.tune(0, 'effects')
    if (!a.innerVoice('pilot1here')) throw Error('Effects mute hid the voice')
    const count = events.length
    a.playCue('win')
    if (events.length !== count) throw Error('Effects disabled')
    await a.switchSound()
    a.tune(0.72, 'effects')
    return [a.tune(), a.tune(undefined, 'effects'), a.tune(undefined, 'voices')]
  })
  assert.deepEqual(settings, [0.14, 0.72, 0.41])
  await p.reload()
  assert.deepEqual(
    await p.evaluate(async () => {
      const { tune } = await import('/sound.js')
      return [tune(), tune(undefined, 'effects'), tune(undefined, 'voices')]
    }),
    settings,
  )
  console.log('Audio activation, mute, resume and independent volume settings passed')
  const motion = await p.evaluate(async () => {
    const a = await import('/sound.js')
    const pans = []
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (node, ...args) {
      if (this instanceof GainNode && node instanceof StereoPannerNode) pans.push([this, node])
      return connect.call(this, node, ...args)
    }
    try {
      if (!(await a.startSound())) await a.switchSound()
      pans.length = 0 // Ignore the speaker's unmute chime.
      const origin = { x: 5, z: 0 },
        ear = { x: 0, z: 0 }
      const eye = { matrixWorld: { elements: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1] } }
      const source = a.roomSound(
        { cue: 'hunger', room: 299, want: 1 },
        origin,
        null,
        { root: { position: ear } },
        eye,
      )
      const start = performance.now()
      while (pans.length < 2 && performance.now() - start < 2400) await new Promise((r) => setTimeout(r, 25))
      if (pans.length < 2) throw Error('No voice panner')
      const [trim, position] = pans.at(-1)
      const read = () => [position.pan.value, trim.gain.value]
      const first = read()
      eye.matrixWorld.elements[0] = -1
      ear.x = -8.3
      for (let i = 0; i < 22; i++) {
        source.beat()
        await new Promise((r) => setTimeout(r, 42))
      }
      const last = read()
      source.stop()
      await a.switchSound()
      return { first, last }
    } finally {
      AudioNode.prototype.connect = connect
    }
  })
  assert(
    motion.first[0] > 0.33 && motion.last[0] < -0.33 && motion.last[1] < motion.first[1] * 0.89,
    JSON.stringify(motion),
  )
  console.log('Camera turn reverses the voice. Walking away lowers it.')
  await p.evaluate(() => {
    localStorage.clear()
    localStorage.meridianEffects = '0'
  })
  await p.reload()
  assert.equal(await p.evaluate(async () => (await import('/sound.js')).tune(undefined, 'voices')), 0)
  const listen = await browser.newPage()
  await listen.route('**/main.js', (r) => r.fulfill({ body: '', contentType: 'text/javascript' }))
  const fetched = []
  listen.on('request', (r) => {
    const song = new URL(r.url()).pathname.match(/^\/(\w+)\.mp3$/)
    if (song) fetched.push(song[1])
  })
  const prepare = async () => {
    await listen.goto(url)
    await listen.evaluate(async () => {
      document.querySelector('#cover').remove()
      const a = (window.audioTest = await import('/sound.js'))
      const button = document.querySelector('#audio')
      window.loops = []
      const start = AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.loop) window.loops.push({ source: this, at: this.context.currentTime })
        return start.apply(this, args)
      }
      a.music('jungle')
      a.armSound(
        button,
        (b) => button.setAttribute('aria-pressed', String(b)),
        () => {
          throw Error('Audio failed')
        },
      )
    })
  }
  const played = (n) => listen.waitForFunction((n) => window.loops.length === n, n)
  const speaker = () => listen.evaluate(() => document.querySelector('#audio').click())
  const enabled = () => listen.getAttribute('#audio', 'aria-pressed')
  await prepare()
  assert.equal(await enabled(), 'true')
  assert.deepEqual(fetched, [])
  await listen.keyboard.press('Shift')
  await played(1)
  for (let i = 0; i < 4; i++) await listen.keyboard.press('w')
  await listen.evaluate(() => {
    for (let i = 0; i < 40; i++) window.audioTest.music('jungle')
  })
  assert.deepEqual(fetched, ['canopy'])
  // Choose a score, change zones, then mute and reload.
  await listen.evaluate(() => {
    window.audioTest.song('storm')
    window.audioTest.music('port')
  })
  await played(2)
  await speaker()
  assert.equal(await enabled(), 'false')
  await listen.waitForFunction(() => window.loops[1].source.context.state === 'suspended')
  await prepare()
  assert.equal(await enabled(), 'false')
  await listen.keyboard.press('Shift')
  await listen.waitForTimeout(180)
  assert.deepEqual(fetched, ['canopy', 'storm'])
  await speaker()
  await played(1)
  assert.equal(await enabled(), 'true')
  assert.deepEqual(fetched, ['canopy', 'storm', 'storm'])
  await listen.evaluate(() => window.audioTest.tune(0))
  await prepare()
  await listen.keyboard.press('Shift')
  await listen.waitForTimeout(190)
  assert.deepEqual(fetched, ['canopy', 'storm', 'storm'])
  await listen.evaluate(() => {
    window.audioTest.song('auto')
    window.audioTest.tune(0.3)
  })
  await played(1)
  assert.deepEqual(fetched, ['canopy', 'storm', 'storm', 'canopy'])
  await listen.close()
  console.log(
    'First gesture, repeated clearings, score override, mute and silent music across reloads passed.',
  )
} finally {
  await browser?.close()
  proc.kill()
}
