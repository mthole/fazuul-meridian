// Exercise both origins in isolated contexts, without inserting test guests in the hosted world.
import { randomBytes } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { launchBrowser } from '../../field/test/browser-engine.js'
import { startAlpha } from '../service.js'
const folder = mkdtempSync(join(tmpdir(), 'fazuul-play-'))
const { desk, play, close } = await startAlpha({
  folder,
  source: new URL('../package.json', import.meta.url),
})
let browser
try {
  browser = await launchBrowser()
  const problems = []
  const open = async (mobile) => {
    const p = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1370, height: 850 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    p.setDefaultTimeout(19000)
    p.on('pageerror', (e) => problems.push(e.message.slice(0, 155)))
    p.on('console', (m) => {
      if (m.type() === 'error') problems.push(m.text().split('?')[0].slice(0, 110))
    })
    return p
  }
  const host = await open(false)
  await host.goto(desk)
  const issue = async () => {
    await host.click('#invite')
    await host.click('#submit')
    await host.waitForSelector('#privateLink')
    const url = await host.inputValue('#privateLink')
    await host.click('#close')
    return url
  }
  const enter = async (p, name, secret, url, watch = false) => {
    await p.goto(url || play)
    if (!url) await p.click('#session')
    await p.fill('#handle', name)
    await p.locator('#password').waitFor()
    await p.locator('#password').evaluate((node, value) => (node.value = value), secret)
    assert.equal(new URL(p.url()).hash, '')
    await p.click('#submit')
    await p.waitForSelector('#cover', { state: 'hidden' })
    if (url) {
      await p.waitForSelector('#beam')
      assert.equal(await p.isVisible('#pass'), false)
      if (watch) {
        const greeting = p.waitForResponse((r) => new URL(r.url()).pathname === '/voice/welcome.mp3')
        await p.click('#beam')
        assert((await greeting).ok())
        await p.waitForSelector('#welcome[data-stage=leaf]')
        assert.match(await p.textContent('#arrivalWords'), /Day 23 of a seven-day holiday/)
        await p.click('#turnPage')
        await p.waitForSelector('#arrivalWords:has-text("my ticket can fly")')
      } else await p.click('#skipWelcome')
    } else assert.equal(await p.isVisible('#welcome'), false)
    await p.waitForSelector('#online.connected')
    assert(await p.evaluate(() => !localStorage.meridian && !sessionStorage.meridian))
  }
  const guest = await open(false)
  console.log('Isolated browsers ready.')
  const phone = await open(true)
  const one = randomBytes(20).toString('hex')
  await enter(guest, 'Juno', one, await issue(), true)
  await guest.waitForSelector('#pass[data-goal="gate"]')
  const send = async (p, cmd) => {
    await p.keyboard.press('Enter')
    await p.fill('#command', cmd)
    await p.press('#command', 'Enter')
  }
  await send(guest, 'west')
  const target = 'East Gate Walkway'
  await guest.locator('#title', { hasText: target }).waitFor()
  console.log('Invitation, account, resort welcome and movement passed.')
  await enter(phone, 'Juno', one)
  assert.equal(await phone.textContent('#title'), target)
  await phone.waitForSelector('#pass[data-goal="seek"]')
  await guest.waitForFunction(() => document.getElementById('loading').innerText.includes('another window'))
  await guest.close()
  await host.reload()
  await host.click('.guest button:text("Rescue")')
  await host.click('#submit')
  await phone.locator('#title', { hasText: 'Spaceport Tarmac' }).waitFor()
  await phone.waitForSelector('#passage', { state: 'hidden' })
  console.log('Transfer to phone and host rescue passed.')
  const friend = await open(false)
  await enter(friend, 'Dune', randomBytes(20).toString('hex'), await issue())
  await phone.waitForFunction(() => document.querySelector('#online span').textContent === '2 online')
  await send(friend, 'say Hello from Meridian')
  await phone.waitForFunction(() => document.body.textContent.includes('Hello from Meridian'))
  await phone.tap('#online')
  await phone.tap('[data-op=home]')
  await phone.waitForSelector('#session:has-text("Juno")')
  await phone.tap('#session')
  await phone.tap('#logout')
  await phone.waitForSelector('#session:has-text("Sign in")')
  await host.reload()
  await host.click('.guest:has-text("Juno") button:text("Recovery link")')
  await host.click('#submit')
  await host.waitForSelector('#privateLink')
  const recovery = await host.inputValue('#privateLink')
  await host.click('#close')
  const replacement = randomBytes(22).toString('hex')
  await phone.goto(recovery)
  await phone.waitForFunction(
    () =>
      document.querySelector('#panelTitle').textContent === 'Reset password' &&
      document.querySelector('dialog').open,
  )
  await phone.locator('#password').evaluate((node, value) => (node.value = value), replacement)
  await phone.tap('#submit')
  await phone.waitForSelector('#handle')
  await phone.fill('#handle', 'Juno')
  await phone.locator('#password').evaluate((node, value) => (node.value = value), replacement)
  await phone.tap('#submit')
  await phone.waitForSelector('#online.connected')
  console.log('Two-player chat, logout and single-use recovery passed.')
  await host.click('#backup')
  await host.click('#submit')
  await host.waitForSelector('#error:has-text("verified")')
  await host.click('#pause')
  await host.click('#submit')
  await friend.waitForSelector('#population:text("Paused")')
  await host.click('#pause')
  await host.click('#submit')
  await host.waitForSelector('#pause:text("Pause island")')
  await friend.reload()
  await friend.click('#play')
  await friend.waitForSelector('#online.connected')
  console.log('Backup, pause, resume and rejoin passed.')
  assert.deepEqual(problems, [])
} finally {
  await browser?.close()
  close()
  rmSync(folder, { recursive: true, force: true })
}
