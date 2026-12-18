// Capture the actual client and its server events at fixed animation
// timestamps. The actors use a disposable save. No recording permissions.
import { chromium } from 'playwright'
import { spawn } from 'node:child_process'
import { gameAudio } from '../audio/pack.js'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import { mkdtempSync, writeFileSync, existsSync, unlinkSync } from 'node:fs'
import { Game } from '../engine.js'
import { expedition, shoot } from './expedition.js'
import assert from 'node:assert/strict'
const output = process.argv[2]
const contact = process.env.PROOF
// Walking caps its simulation step. A sparse contact sheet still needs
// at least twelve movement updates per second to reach the next room.
const fps = contact ? (process.env.ISLAND_PREVIEW === '1' ? 12 : 4) : 30
const highlights = process.env.HIGHLIGHTS
const liftPreview = process.env.LIFT_PREVIEW === '1'
const living = process.env.ISLAND_PREVIEW === '1'
const synced = liftPreview || living
const liftTrip = {
  id: 293,
  title: 'Lift',
  pos: [0, 3.65, 0.23],
  friend: [-2.19, 2.25, 0.48],
  bag: [61, 25],
  seconds: 18,
  actions: [
    [0.79, '#tags .site'],
    [2.2, '[data-arg="lift lower"]'],
    [2.88, '@lift join'],
    [8.94, '#liftGo'],
  ],
}
const tours = highlights
  ? [
      {
        id: 285,
        title: 'Ruckus',
        bag: [25, 3, 0],
        pos: [-1.08, 3.91, 0],
        friend: [1.61, 0.27, -2.77],
        seconds: 6.3,
        actions: [
          [0.12, '#pack button:first-child'],
          [1.07, '[data-op=experiment][data-arg=kick]'],
        ],
      },
      {
        id: 104,
        title: 'Thought',
        bag: [11, 45],
        pos: [0.31, 2.18, 0.37],
        seconds: 4.7,
        actions: [
          [0.12, 'think #1'],
          [4.37, '#thoughtDone'],
        ],
      },
      {
        id: 346,
        title: 'Transporter',
        bag: [9, 0],
        pos: [0, 3.82, 0],
        friend: [-2.04, 0.39, 0],
        seconds: 10,
        actions: [
          [0.43, 'board'],
          [0.73, '@board'],
          [3.12, 'feed #1'],
          [7.29, 'E'],
        ],
      },
      {
        id: 301,
        title: 'Shaft',
        bag: [116],
        pos: [0.17, 1.5, 0.55],
        seconds: 4,
        actions: [[0.61, 'aim #1 up']],
      },
      {
        id: 318,
        title: 'Sparks',
        bag: [33],
        pos: [-1.14, 2.71, 0],
        friend: [1.46, 0.68, -2.64],
        seconds: 6,
        actions: [[0.31, 'kick #1']],
      },
    ]
  : [
      {
        id: 1,
        title: 'Assembly',
        bag: [0, 1, 58],
        pos: [2.85, 0, -Math.PI / 2],
        seconds: 4.1,
        actions: [
          [0.34, '#pack button:first-child'],
          [1.25, '[data-op=combine]'],
          [1.93, '[data-op=join][data-arg="1"]'],
        ],
      },
      {
        id: 286,
        title: 'Press',
        bag: [14, 3, 58],
        pos: [2.26, 2.25, -0.97],
        first: true,
        seconds: 4.236,
        actions: [
          [0.21, '#pack button:first-child'],
          [1.01, '[data-arg=press]'],
          [2.465, 'split #1'],
        ],
      },
      {
        id: 104,
        title: 'Thought',
        bag: [11, 34, 19],
        pos: [0.31, 2.18, 0.37],
        seconds: 6.21,
        actions: [
          [0.17, 'think #1'],
          [4.12, '#thoughtDone'],
          [4.45, 'kick #2'],
        ],
      },
      {
        id: 290,
        title: 'Share',
        bag: [0, 1, 5],
        pos: [-1.54, 1.55, 0],
        friend: [2.29, -0.73, -2.162],
        seconds: 5.41,
        actions: [
          [0.14, 'wave at Mira'],
          [1.91, 'throw #1 to Mira'],
          [3.45, '@give #1 to Juniper'],
        ],
      },
      {
        id: 336,
        title: 'Switch',
        pos: [0.71, -0.64, 0.65],
        bag: [0],
        seconds: 2.28,
        panel: true,
        actions: [[0.61, '[data-arg="press switch"]']],
      },
      {
        id: 306,
        title: 'Wheel',
        pos: [0.23, -0.45, 0.66],
        bag: [4],
        seconds: 2.98,
        panel: true,
        actions: [[0.391, '[data-arg=spin]']],
      },
      {
        id: 310,
        title: 'Dance',
        pos: [-1.43, 1.19, 0],
        friend: [1.95, -0.26, -2.65],
        bag: [],
        seconds: 3.84,
        actions: [
          [0.27, 'dance'],
          [0.38, '@dance'],
          [2.597, 'jump'],
          [2.64, '@jump'],
        ],
      },
    ]
const shots = living ? expedition : liftPreview ? [liftTrip] : tours
if (!contact) assert(output && !existsSync(output), 'Give a new movie filename')
const dir = mkdtempSync(join(tmpdir(), 'fa-film-'))
const file = join(dir, 'world.sqlite')
const db = new DatabaseSync(file)
const g = new Game(db)
for (const [i, shot] of shots.entries()) {
  const seed = (pos, other = false) => {
    const p = g.join(() => {})
    g.enter(p, shot.id)
    const [x, z, angle] = pos
    Object.assign(p.d, {
      bag: other ? [] : shot.bag || [],
      name: other ? 'Mira' : 'Juniper',
      x,
      z,
      angle,
      color: other ? 3 : 0,
    })
    g.save()
    g.leave(p)
    return p.key
  }
  shot.key = seed(shot.pos)
  if (shot.friend) shot.other = seed(shot.friend, true)
  g.world.floor[shot.id] = []
}
if (living) {
  g.world.winners = ['Polaris', 'Kestrel', 'Opal', 'Whistler', 'Evo'].map((name, i) => ({
    name,
    when: Date.now() - (i + 1) * 7200000,
  }))
}
g.save()
let timecode = Date.now()
if (synced) g.now = () => timecode
else db.close()
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: synced ? ':memory:' : file, PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser, encoder
try {
  const [out] = await once(server.stdout, 'data')
  const url = out.toString().match(/http:\/\/[^\s]*/)[0]
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  const errors = [],
    all = []
  const ffmpeg = process.env.FFMPEG || 'ffmpeg'
  let stop
  if (!contact) {
    encoder = spawn(
      ffmpeg,
      [
        '-nostdin',
        '-loglevel',
        'error',
        '-f',
        'image2pipe',
        '-framerate',
        String(fps),
        '-vcodec',
        'mjpeg',
        '-i',
        'pipe:0',
        '-an',
        '-c:v',
        'libx264',
        '-preset',
        'veryfast',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '17',
        join(dir, 'take.mp4'),
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    stop = once(encoder, 'exit')
  }
  let cursor = 0
  for (const [i, take] of shots.entries()) {
    const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 })
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error('Page error', e.message)
    })
    p.on('console', (e) => {
      if (e.type() === 'error') {
        errors.push(e.text().slice(0, 156))
        console.error(e.text().slice(0, 188))
      }
    })
    // The car and both pilots share the same game clock as each captured
    // frame. The live server has no replay mode, test guests or clock API.
    if (synced)
      await p.routeWebSocket('**/*', (socket) => {
        let actor
        socket.onMessage((raw) => {
          const m = JSON.parse(raw)
          if (!actor && m.t === 'join') actor = g.join((m) => socket.send(JSON.stringify(m)), m.key)
          else if (actor) g.receive(actor, m)
        })
      })
    await p.route('**/main.js', async (r) => {
      const response = await r.fetch()
      const js = (await response.text()).replace(/requestAnimationFrame\(frame\)/g, '')
      await r.fulfill({ response, body: js + '\nwindow.sceneTest={S,cmd,ui,frame,keys}' })
    })
    await p.route('**/sound.js', async (r) => {
      const response = await r.fetch()
      if (synced) {
        const js = (await response.text()).replace(
          'mix = foley(ctx, effects)',
          "mix={play:(m,opts={})=>{if(m.what!=='ready')window.notes.push([window.playhead,m,opts])},clear(){}}",
        )
        // Offline foley follows the film clock even on a slow GPU.
        return r.fulfill({
          response,
          body: living ? js.replace('const t = ctx.currentTime,', 'const t = window.playhead,') : js,
        })
      }
      const code = (await response.text()).replace(
        /export function score\([^)]*\)\s*\{/,
        '$&\n const mix={play:(m,options)=>{window.notes.push([window.playhead,m,options])}};',
      )
      const recorded = code
        .replace(
          /export function playCue\(what\)\s*\{/,
          (part) => part + "\n if(typeof what!=='string')window.notes.push([window.playhead,what,{}]);",
        )
        .replace('dialogue.play(m.outcome', 'window.speech(m.outcome')
      await r.fulfill({ response, body: recorded })
    })
    await p.addInitScript((k) => {
      sessionStorage.meridian = k
      window.notes = []
      window.playhead = 0
    }, take.key)
    await p.clock.install({ time: new Date('2026-07-03T15:55:00Z') })
    await p.clock.pauseAt(new Date('2026-07-03T15:55:02Z'))
    await p.goto(url)
    await p
      .waitForFunction(
        () => window.sceneTest?.S?.room && sceneTest.S.pack && sceneTest.S.visitors?.length,
        null,
        { polling: 50, timeout: 12500 },
      )
      .catch(async (e) => {
        console.error(
          await p.evaluate(() => [
            !!window.sceneTest,
            document.querySelector('#loading').textContent,
            window.sceneTest?.S?.room?.id,
            window.sceneTest?.S?.visitors?.length,
          ]),
        )
        throw e
      })
    if (take.other) {
      await p.evaluate(
        (other) =>
          new Promise((resolve) => {
            const friend = (window.friend = new WebSocket('ws://' + location.host))
            friend.onopen = () => friend.send(JSON.stringify({ t: 'join', key: other }))
            friend.onmessage = (e) => {
              const m = JSON.parse(e.data)
              if (m.t === 'position') window.otherToken = m.token
              if (m.t === 'hello') resolve()
            }
          }),
        take.other,
      )
      await p.waitForFunction(() => sceneTest.S.visitors.length > 1, null, { polling: 50, timeout: 5000 })
    }
    await p.evaluate(
      async (opts) => {
        const { S, ui, frame } = sceneTest
        S.zoom = opts.lift ? 7.3 : 6.105
        if (opts.living) {
          if (opts.zoom) S.zoom = opts.zoom[0]
          if (opts.pitch) S.pitch = opts.pitch[0]
          S.sunrise = 0.45 * S.room.center.x + 0.19 * S.room.center.z + (opts.front ? 184 : 58)
        }
        if (opts.first) document.querySelector('#view').click()
        if (opts.panel) ui.open('site')
        const peaks = []
        if (opts.ruckus) {
          const raw = await fetch('/voice/ruckus.mp3')
          const buffer = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(await raw.arrayBuffer())
          const audio = buffer.getChannelData(0)
          for (let i = 0; i < audio.length; i += 1470) {
            let sum = 0
            for (let j = i; j < Math.min(audio.length, i + 1470); j += 4) sum += audio[j] * audio[j]
            peaks.push(Math.min(1, Math.sqrt((sum * 4) / 1470) * 8.82))
          }
        }
        window.speech = (event) => {
          const start = playhead + event.delay
          return { stop() {}, beat: () => peaks[Math.floor((playhead - start) * 30)] ?? 0 }
        }
        await document.fonts.ready
        for (let j = 0; j < 26; j++) frame(3000 + j * 58)
      },
      {
        living,
        zoom: take.zoom,
        pitch: take.pitch,
        front: take.front,
        first: !!take.first,
        panel: !!take.panel,
        ruckus: take.title === 'Ruckus',
        lift: liftPreview,
      },
    )
    await p.evaluate(async () => (await import('/sound.js')).startSound())
    await p.waitForFunction(() => document.querySelector('#audio').classList.contains('on'), null, {
      polling: 50,
      timeout: 5000,
    })
    await p.clock.runFor(50)
    const last = Math.round(take.seconds * fps)
    let prev = 0
    for (let n = 0; n < last; n++) {
      const actions = take.actions.filter(([pos]) => Math.round(pos * fps) === n).map(([, q]) => q)
      const ms = Math.round((n * 1000) / fps)
      if (synced) {
        timecode += ms - prev
        await p.evaluate((s) => (window.playhead = s), cursor / fps)
        g.tick()
      }
      await p.clock.runFor(ms - prev)
      prev = ms
      if (living)
        await p.evaluate(shoot, [
          { seconds: take.seconds, zoom: take.zoom, pitch: take.pitch, front: take.front },
          cursor / fps,
          ms / 1000,
          actions,
        ])
      else
        await p.evaluate(
          ([index, actions]) => {
            window.playhead = index
            for (const q of actions) {
              if (q[0] === '[' || q[0] === '#') document.querySelector(q).click()
              else if (q[0] === '@') friend.send(JSON.stringify({ t: 'cmd', text: q.slice(1) }))
              else sceneTest.cmd(q)
            }
          },
          [cursor / fps, actions],
        )
      if (actions.length) await new Promise((r) => setTimeout(r, 48))
      await p.evaluate((ms) => sceneTest.frame(4508 + ms), ms)
      const shot = await p.screenshot({ type: 'jpeg', quality: contact ? 86 : 94, timeout: 12000 })
      if (!contact) {
        if (!encoder.stdin.write(shot)) await once(encoder.stdin, 'drain')
      } else writeFileSync(join(tmpdir(), 'resort-field' + contact + i + '-' + n + '.jpg'), shot)
      cursor++
    }
    const cues = await p.evaluate(() => window.notes)
    console.log(take.title, cues.map(([s, m]) => s.toFixed(2) + ' ' + m.what).join(' · '))
    if (!living || take.actions.length) assert(cues.length, take.title + ' was silent')
    if (living) {
      if (take.title === 'Sun gate to the pearl')
        assert.equal(await p.evaluate(() => sceneTest.S.room.id), 296)
      if (take.front) assert(cues.some(([, m]) => m.what === 'rain'))
      if (take.title === 'A visitor') assert(cues.some(([, m]) => m.what === 'ray'))
      if (take.actions.some(([, op]) => op.startsWith('@note ')))
        assert(cues.some(([, m]) => m.what === 'sign'))
      if (take.title === 'Rendezvous')
        assert.equal(await p.evaluate(() => sceneTest.S.calls[0]?.crew.length), 1)
      assert(!cues.some(([, m]) => m.what === 'miss'), take.title)
    }
    if (liftPreview) {
      for (const what of ['liftCall', 'liftStep', 'liftOpen', 'liftWarn', 'liftShut', 'ride', 'walk'])
        assert(
          cues.some(([, m]) => m.what === what),
          'missing ' + what,
        )
      assert.deepEqual(
        [...g.people.values()].map((p) => p.d.room),
        [335, 335],
      )
    }
    if (highlights)
      assert(!cues.some(([, m]) => m.what === 'miss'), 'Unexpected command during ' + take.title)
    if (take.title === 'Ruckus') assert.equal(cues.filter(([, m]) => m.outcome?.clip === 'ruckus').length, 1)
    assert.deepEqual(errors, [])
    all.push(...cues)
    if (i === shots.length - 1 && !contact) {
      encoder.stdin.end()
      assert.equal((await stop)[0], 0)
      const time = cursor / fps
      const bytes = await p.evaluate(
        async ({ all, time }) => {
          const { foley } = await import('/foley.js')
          const rate = 44100
          const ctx = new OfflineAudioContext(2, Math.ceil(rate * time), rate)
          const mix = foley(ctx, ctx.destination)
          for (const [when, event, pan] of all) {
            mix.play(event, pan, when)
            if (event.outcome?.clip) {
              const source = ctx.createBufferSource()
              const raw = await fetch('/voice/' + event.outcome.clip + '.mp3')
              source.buffer = await ctx.decodeAudioData(await raw.arrayBuffer())
              source.connect(ctx.destination)
              source.start(when + event.outcome.delay)
            }
          }
          const buffer = await ctx.startRendering()
          const samples = new Int16Array(buffer.length * 2)
          for (let k = 0; k < 2; k++) {
            const v = buffer.getChannelData(k)
            for (let n = 0; n < buffer.length; n++)
              samples[n * 2 + k] = Math.round(32767 * Math.min(1, Math.max(-1, v[n])))
          }
          const a = new Uint8Array(samples.buffer)
          let b = ''
          for (let i = 0; i < a.length; i += 32768) b += String.fromCharCode(...a.subarray(i, i + 32768))
          return btoa(b)
        },
        { all, time },
      )
      writeFileSync(join(dir, 'sounds.raw'), Buffer.from(bytes, 'base64'))
      const music = join(dir, 'arrival.mp3')
      writeFileSync(music, gameAudio().get(living ? '/atrium.mp3' : '/arrival.mp3'), { flag: 'wx' })
      try {
        const mix =
          '[1:a]volume=1.62[fx];[2:a]volume=.18,afade=t=in:d=0.85,afade=t=out:st=' +
          (time - 1.85).toFixed(3) +
          ':d=1.77[music];[fx][music]amix=inputs=2:duration=first:normalize=0,volume=8.8dB,alimiter=limit=0.74:level=0:latency=1[a]'
        const finish = spawn(
          ffmpeg,
          [
            '-nostdin',
            '-loglevel',
            'error',
            '-i',
            join(dir, 'take.mp4'),
            '-f',
            's16le',
            '-ar',
            '44100',
            '-ac',
            '2',
            '-i',
            join(dir, 'sounds.raw'),
            '-stream_loop',
            '-1',
            '-i',
            music,
            '-filter_complex',
            mix,
            '-map',
            '0:v',
            '-map',
            '[a]',
            '-c:v',
            'copy',
            '-c:a',
            'aac',
            '-b:a',
            '192k',
            '-movflags',
            '+faststart',
            '-shortest',
            output,
          ],
          { stdio: ['ignore', 'ignore', 'inherit'] },
        )
        assert.equal((await once(finish, 'exit'))[0], 0)
        console.log('Wrote', cursor, 'frames with stereo audio to', output)
      } finally {
        unlinkSync(music)
      }
    }
    await p.close()
    if (living) for (const actor of [...g.people.values()]) g.leave(actor)
  }
} finally {
  if (encoder?.exitCode === null) encoder.kill()
  await browser?.close()
  server.kill()
  if (synced) db.close()
}
