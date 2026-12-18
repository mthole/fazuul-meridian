// Render the real menu code against every room, every item and a full notebook.
// No test-only commands or room selectors are exposed by the game server.
import { launchBrowser } from './browser-engine.js'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { DatabaseSync } from 'node:sqlite'
import assert from 'node:assert/strict'
import { Game } from '../engine.js'
import { rooms, items, objects } from '../catalog.js'

const db = new DatabaseSync(':memory:'),
  game = new Game(db, () => 68000)
let pack
const user = game.join((m) => {
  if (m.t === 'pack') pack = m
})
user.d.seen = rooms.map((r) => r.id)
user.d.learned = objects.filter((x) => x.components).map((x) => x.id)
user.d.bag = [0, 2, 14, 22, 58, 116]
user.d.notes = rooms
  .filter((r) => r.stone != null)
  .map((r) => ({ title: 'Marker ' + (r.stone + 1) + ' / 9', room: r.id, text: game.description(r.id).text }))
game.pack(user)
const places = rooms.map((r) => game.description(r.id))
const portable = [...Array(69).keys(), 116, 117, 128, 129, 130]
db.close()
const server = spawn(process.execPath, ['server.js'], {
  env: { ...process.env, DB: ':memory:', PORT: '0' },
  stdio: ['ignore', 'pipe', 'inherit'],
})
let browser
const errors = []
try {
  const [out] = await once(server.stdout, 'data')
  const url = out.toString().match(/http:\/\/[^\s]+/)[0]
  browser = await launchBrowser()
  const p = await browser.newPage({ isMobile: true, hasTouch: true })
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/main.js', (r) => r.fulfill({ body: '', contentType: 'text/javascript' }))
  await p.goto(url)
  await p.evaluate(
    async ({ places, items, pack, portable }) => {
      const { menus } = await import('/menus.js')
      const { tune } = await import('/sound.js')
      await document.fonts.load('500 14px Field')
      await document.fonts.load('700 14px Field')
      await document.fonts.load('500 12px Term')
      const $ = (s) => document.querySelector(s),
        dlg = $('dialog')
      $('#cover').hidden = true
      const S = {
        id: 'me',
        pack,
        room: places[0],
        pos: { x: 0, z: 0 },
        visitors: [{ id: 'other', color: 2, name: 'Twenty Eight 088' }],
        yaw: 0,
        log: [],
      }
      const noop = () => {}
      const ui = menus({
        $,
        S,
        catalog: items,
        cmd: noop,
        send: noop,
        terminal: noop,
        toast: noop,
        tune,
        guide: noop,
        inspect: noop,
        thumbnail: () => '/sun.svg',
      })
      window.check = () => {
        const issues = []
        let panels = 0
        function visit(view, arg) {
          dlg.close()
          ui.open(view, arg)
          panels++
          const title = $('#panel h2')?.textContent?.trim(),
            where = view + ' ' + S.room.id + ' ' + title
          if (!title || !dlg.open || /\b(?:undefined|NaN)\b/.test(dlg.textContent))
            issues.push(where + ' invalid content')
          if (dlg.scrollWidth > dlg.clientWidth + 1)
            issues.push(where + ' overflow ' + (dlg.scrollWidth - dlg.clientWidth))
          if (dlg.getBoundingClientRect().height > innerHeight) issues.push(where + ' too tall')
          if (view === 'help') {
            if ($('#volume').valueAsNumber !== tune()) issues.push(where + ' music level changed')
            if ($('#effects').valueAsNumber !== tune(undefined, 'effects'))
              issues.push(where + ' effects level changed')
            if ($('#voices').valueAsNumber !== tune(undefined, 'voices'))
              issues.push(where + ' voices level changed')
            for (const el of [$('#volume'), $('#effects'), $('#voices')]) {
              const pct = Math.round(el.valueAsNumber * 100) + '%'
              if (el.nextElementSibling.textContent !== pct || el.getAttribute('aria-valuetext') !== pct)
                issues.push(where + ' volume readout mismatch')
              if (getComputedStyle(el).appearance === 'none' || el.clientWidth < 90)
                issues.push(where + ' slider track missing or too narrow')
            }
          }
          const controls = new Set()
          for (const b of dlg.querySelectorAll('button:not(:disabled)')) {
            if (!b.clientWidth) continue
            const name = (b.ariaLabel || b.textContent || b.title).trim()
            if (!name) issues.push(where + ' unlabeled ' + b.outerHTML.slice(0, 50))
            if (b.scrollWidth > b.clientWidth + 2 && b.clientWidth > 4)
              issues.push(where + ' clipped ' + name + ' ' + (b.scrollWidth - b.clientWidth))
            if (!b.dataset.op) continue
            const k = b.dataset.op + ' ' + b.dataset.arg
            if (controls.has(k)) issues.push(where + ' duplicate ' + k)
            controls.add(k)
          }
        }
        for (const r of places) {
          S.room = r
          visit('room')
          if (r.site) visit('site')
          if (r.items.length) visit('floor', 0)
        }
        S.room = places[290]
        for (const k of portable) {
          pack.bag[0] = k
          visit('item', 0)
          const tools = [...document.querySelectorAll('[data-op=experiment]')].map((b) => b.dataset.arg)
          if (new Set(tools).size !== 5) issues.push(k + ' missing tool')
          for (const op of items[k].verbs)
            if (
              !['teleport', 'crack'].includes(op) &&
              !document.querySelector('.primary-actions [data-arg="' + op + '"]')
            )
              issues.push(k + ' hid ' + op)
        }
        for (const v of [
          'room',
          'profile',
          'map',
          'history',
          'help',
          'notebook',
          'win',
          'tips',
          'recall',
          'social',
          'robot',
          'give',
          'apply',
          'arrange',
          'combine',
          'aim',
          'focus',
          'feed',
          'up',
        ])
          visit(v)
        visit('player', 'other')
        for (const spec of [{ kind: 'guest', pid: 'other' }, { kind: 'pair', j: 1 }, { kind: 'site' }])
          visit('useHere', { i: 0, ...spec })
        for (const arg of ['coordinates', 'teleport', 'chat', 'whisper', 'loud']) visit('input', arg)
        S.room = places[291]
        visit('input', 'guess')
        for (const progress of [
          { mode: 'parts', goal: 'seek', dir: 'S' },
          { mode: 'parts', goal: 'full' },
          { mode: 'file', goal: 'file', stamps: ['tower'] },
          { mode: 'voices', goal: 'voices', dir: 'N', stamps: ['tower', 'chart'] },
          { mode: null, stamps: ['coils', 'tower', 'voices', 'chart'] },
        ]) {
          S.ticket = { room: 291, stamps: [], ...progress }
          visit('ticket')
          visit('notebook')
        }
        delete S.ticket
        dlg.close()
        return { count: issues.length, issues: issues.slice(0, 12), panels }
      }
    },
    { places, items, pack, portable },
  )
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [667, 375],
    [1366, 840],
  ]) {
    await p.setViewportSize({ width, height })
    const result = await p.evaluate(() => window.check())
    console.log(width, height, result.panels, 'panels', result.count, 'issues')
    if (result.count) errors.push(...result.issues)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser?.close()
  server.kill()
}
