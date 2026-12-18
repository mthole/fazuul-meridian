// Record our own scene on a disposable server without the HUD. No player data.
import { launchBrowser } from '../../field/test/browser-engine.js'
import { Game } from '../../field/engine.js'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import { mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const dir = process.argv[2] || '.runtime/film'
const proof = process.argv.includes('--proof')
mkdirSync(dir, { recursive: true })
const service = spawn(process.execPath, ['server.js'], {
  cwd: new URL('../../field/', import.meta.url),
  env: { ...process.env, DB: ':memory:', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
const db = new DatabaseSync(':memory:')
let now = Date.now()
const game = new Game(db, () => now)
const fps = 24,
  length = 12
let browser, movie
try {
  const [out] = await once(service.stdout, 'data')
  const origin = out.toString().match(/http:\/\/[^\s]*/)[0]
  browser = await launchBrowser()
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 }, deviceScaleFactor: 1 })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  let guest, friend
  await page.routeWebSocket('**/*', (socket) => {
    socket.onMessage((data) => {
      const msg = JSON.parse(data)
      if (!guest && msg.t === 'join') {
        guest = game.join((m) => {
          // The landing page shows two returning guests with their tickets stowed.
          if (m.t === 'ticket') return true
          socket.send(JSON.stringify(m.t === 'hello' ? { ...m, fresh: false } : m))
          return true
        })
        friend = game.join(() => true)
        Object.assign(friend.d, { color: 3, x: 1.26, z: -1.05, angle: -1.76 })
        Object.assign(guest.d, { x: 3.2, z: 0.67, angle: -1.405 })
        game.locate(guest)
        game.touch(1)
        game.flush()
      } else if (guest && msg.t !== 'move') game.receive(guest, msg)
    })
  })
  await page.route('**/main.js', async (r) => {
    const response = await r.fetch()
    const body =
      (await response.text()).replaceAll('requestAnimationFrame(frame)', '') + '\nwindow.post={S,frame}'
    await r.fulfill({ response, body })
  })
  await page.route('**/view.js', async (r) => {
    const response = await r.fetch()
    const body = (await response.text()).replace(
      'eye.updateMatrixWorld()',
      `
   const phase = window.phase||0
   eye.position.set(x+5.75+0.6*Math.cos(phase),foot+2.03+0.33*Math.cos(phase),z+1.15*Math.sin(phase)-1.24)
   eye.lookAt(x-6,foot+2.43,z-0.57)
   eye.fov=59
   eye.setViewOffset(w,h,-0.185*w,-0.008*h,w,h)
   eye.updateMatrixWorld()`,
    )
    await r.fulfill({ response, body })
  })
  await page.goto(origin)
  await page.addStyleTag({ content: 'body > :not(#scene){display:none!important}' })
  await page.waitForFunction(() => window.post?.S?.visitors.length === 2 && post.S.pos && post.S.pack)
  await page.evaluate(async () => {
    await document.fonts.ready
    for (let i = 0; i < 34; i++) post.frame(2000 + i * 55)
  })
  let finished
  if (!proof) {
    movie = spawn(
      'ffmpeg',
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
        'slow',
        '-pix_fmt',
        'yuv420p',
        '-crf',
        '21',
        '-movflags',
        '+faststart',
        dir + '/spaceport.mp4',
      ],
      { stdio: ['pipe', 'ignore', 'inherit'] },
    )
    finished = once(movie, 'exit')
  }
  for (let i = 0; i < (proof ? 4 : fps * length); i++) {
    const t = i / (proof ? 4 : fps * length)
    now += 1000 / fps
    if (!proof && i === fps * 4) game.receive(friend, { t: 'cmd', text: 'wave' })
    game.tick()
    await page.evaluate((t) => {
      window.phase = t * 2 * Math.PI
      post.frame(3890 + t * 12000)
    }, t)
    const bytes = await page.screenshot({ type: 'jpeg', quality: 95 })
    if (proof || !i) writeFileSync(dir + '/spaceport' + (proof ? i : '') + '.jpg', bytes)
    if (!proof && !movie.stdin.write(bytes)) await once(movie.stdin, 'drain')
  }
  if (movie) {
    movie.stdin.end()
    assert.equal((await finished)[0], 0)
  }
  assert.deepEqual(errors, [])
  console.log('Captured the spaceport at', dir)
} finally {
  if (movie?.exitCode === null) movie.kill()
  await browser?.close()
  service.kill()
  db.close()
}
