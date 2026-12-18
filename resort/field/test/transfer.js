import { solve } from './solve.js'
// A disposable three-camera test of the cooperative finale. The complete
// unassisted journey from empty packs is tested separately in journey.test.js.
import { chromium } from 'playwright'
import { DatabaseSync } from 'node:sqlite'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { Game } from '../engine.js'
import { rooms, shortest } from '../catalog.js'

const scratch = mkdtempSync(join(tmpdir(), 'meridian-transfer-'))
const path = join(scratch, 'island.sqlite')
const errors = [],
  pages = []
let browser, server

function fixture() {
  const db = new DatabaseSync(path)
  try {
    let now = Date.now() - 90000
    const game = new Game(db, () => now)
    Object.assign(game.world, {
      wall: true,
      lab: true,
      ring: 128,
      globes: 5,
      coils: true,
      coil: 4,
      freed: true,
    })
    const team = ['Thistle', 'Finch', 'Sparrow'].map((name, i) => {
      const u = game.join(() => {})
      u.d.name = name
      u.d.bag = [[116], [117], []][i]
      if (i === 1) {
        // Fill the traveler's own notes with the nine inscriptions, in reverse
        // order. The browser must use what was recorded, not the server address.
        for (const r of rooms.filter((r) => r.stone !== undefined).reverse()) {
          game.enter(u, r.id)
          game.receive(u, { t: 'cmd', text: 'read monolith' })
        }
        for (const id of [104, 109, 113, 116]) {
          game.enter(u, id)
          game.receive(u, { t: 'cmd', text: 'hum' })
          for (let j = 0; j < 16; j++) {
            now += 900
            game.tick()
          }
        }
      }
      game.enter(u, 310 + i)
      return u.key
    })
    game.save()
    return team
  } finally {
    db.close()
  }
}

const photo = async (p, tag) => {
  await p.waitForTimeout(280)
  await p.screenshot({ path: join(tmpdir(), 'resort-field' + tag + '.jpg'), quality: 92 })
}
try {
  const keys = fixture()
  server = spawn(process.execPath, ['server.js'], {
    env: { ...process.env, DB: path, PORT: '0' },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const [out] = await once(server.stdout, 'data')
  const url = out.toString().match(/http:\/\/[^\s]+/)[0]
  browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
  async function guest(i) {
    const mobile = i === 1
    const p = await browser.newPage(
      mobile
        ? { isMobile: true, hasTouch: true, viewport: { width: 390, height: 844 } }
        : { viewport: { width: 1100, height: 760 } },
    )
    pages.push(p)
    p.setDefaultTimeout(12500)
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 165))
    })
    await p.addInitScript((key) => {
      sessionStorage.meridian = key
    }, keys[i])
    const act = (sel) => (mobile ? p.tap(sel) : p.click(sel))
    const at = async (n) => p.locator('#title', { hasText: rooms[n].title }).waitFor()
    const site = async () => {
      await act('#look')
      await act('[data-op=site]')
    }
    const walk = async (from, to) => {
      let id = from
      const path = shortest(id, to, (n) => rooms[n].exits)
      for (const d of path) {
        id = rooms[id].exits[d]
        await act('#rose .' + d)
        await at(id)
      }
    }
    await p.goto(url)
    await p.waitForSelector('#cover', { state: 'hidden' })
    await at(310 + i)
    return { p, act, at, site, walk }
  }
  const trio = await Promise.all(keys.map((_, i) => guest(i)))
  const [a, b, c] = trio
  await Promise.all(
    trio.map(async (guest) => {
      await guest.site()
      for (let j = 1; j <= 3; j++) {
        await guest.act('[data-arg=dance]')
        await guest.p
          .locator('#panel')
          .getByText('Pulse ' + j + ' / 3')
          .waitFor()
      }
      await guest.p
        .locator('#panel')
        .getByText(/Linked/)
        .waitFor()
    }),
  )
  await photo(b.p, 'Linked')
  console.log('Three rooms, three guests, all three spark chambers linked.')
  await Promise.all(
    trio.map(async (guest, i) => {
      await guest.act('#close')
      await guest.act('#map')
      await guest.act('[data-op=recall]')
      await guest.act('[data-arg="return to port"]')
      await guest.at(1)
      await guest.walk(1, i === 2 ? 302 : 301)
    }),
  )
  await a.site()
  await a.act('[data-arg=":up"]')
  await a.act('[data-op=sendUp]')
  await a.at(316)
  await b.site()
  await b.act('[data-arg=up]')
  await b.at(316)
  await Promise.all([a.walk(316, 318), b.walk(316, 319)])
  await a.site()
  await a.p.locator('#panel .dot.lit').nth(2).waitFor()
  await a.act('[data-arg="press panel"]')
  await a.p
    .locator('#panel')
    .getByText(/needs all four/)
    .waitFor()
  await b.at(319)
  console.log('Gwirg opened the shaft. The interlock held with three active systems.')

  for (let i = 0; i < 2; i++) {
    if (!i) await c.site()
    await c.act('[data-arg="think green"]')
    await c.p
      .locator('#panel .feedback')
      .getByText('Green lights · ' + (i + 1) + ' / 3')
      .waitFor()
  }
  await a.p.locator('#panel .dot.lit').nth(3).waitFor()
  await a.p
    .locator('#panel')
    .getByText(/All four channels ready/)
    .waitFor()
  assert.equal(await a.p.locator('#panel .feedback').textContent(), '')
  await photo(a.p, 'Panel')
  await a.act('[data-arg="press panel"]')
  await b.at(352)
  await photo(b.p, 'Flight')
  await b.site()
  const notes = await b.p.locator('#panel section.card').allTextContents()
  const route = solve(notes)
  const submit = async (v) => {
    for (const digit of v.replaceAll(' ', '')) await b.act('[data-op=digit][data-arg="' + digit + '"]')
    assert.equal(await b.p.inputValue('[data-form=coordinates] input'), v)
    await photo(b.p, 'Dial')
    await b.act('[data-form=coordinates] .primary')
  }
  await b.act('[data-arg=":coordinates"]')
  await submit('0000 000 0000')
  await b.p.locator('#panel .feedback', { hasText: /signal scatters/ }).waitFor({ state: 'attached' })
  assert.equal(await b.p.locator('#title').textContent(), rooms[352].title)
  assert.equal(await b.p.getAttribute('[data-form=coordinates] input', 'aria-invalid'), 'true')
  await photo(b.p, 'Retry')
  await b.act('[data-op=digit][data-arg="Clear"]')
  assert.equal(await b.p.getAttribute('[data-form=coordinates] input', 'aria-invalid'), null)
  await submit(route)
  await b.p.locator('#title', { hasText: rooms[1].title }).waitFor({ state: 'attached' })
  await b.p.locator('#panel h2', { hasText: 'A seat on the last flight' }).waitFor()
  await a.p.locator('#panel .feedback', { hasText: /Finch is through/ }).waitFor({ state: 'attached' })
  await c.p.locator('#panel .feedback', { hasText: /Finch is through/ }).waitFor({ state: 'attached' })
  await photo(b.p, 'Home')
  await b.act('[data-op=notebook]')
  await b.p.locator('#panel').getByText('Departure confirmed', { exact: false }).waitFor()
  await b.p.reload()
  await b.at(1)
  await b.p.waitForSelector('#cover', { state: 'hidden' })
  await b.act('#journal')
  await b.p
    .locator('#panel')
    .getByText(/1 return\b/)
    .waitFor()
  assert.equal(await b.p.locator('#pack .has').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Transfer, rejected coordinates, nine-marker solution, news, flight and reload all passed.')
} catch (e) {
  for (const [i, p] of pages.entries()) await photo(p, 'Fail' + i).catch(() => {})
  console.error('Browser errors', errors)
  throw e
} finally {
  await browser?.close()
  if (server && server.exitCode === null && server.signalCode === null) {
    const end = once(server, 'exit')
    server.kill()
    await end
  }
  rmSync(scratch, { recursive: true, force: true })
}
