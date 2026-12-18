// Watch two clients on a disposable island. A private welcome must not
// displace a returning guest, sign their book, or change another view.
import assert from 'node:assert/strict'
import { session } from './encounters.js'

const part = (p, name) => p.waitForSelector('#welcome[data-stage=' + name + ']:visible', { timeout: 18000 })
const finished = async (p) => {
  await p.waitForSelector('#welcome', { state: 'hidden' })
  await p.waitForFunction(() => onStage('Departure roll') && finiteModels())
  assert.equal(await p.locator('nav #audio').count(), 1)
  assert.equal(await p.isVisible('#help'), true)
}
const where = (p) =>
  p.evaluate(() => {
    const { x, z, room, yaw } = inspectLift()
    return { x, z, room, yaw }
  })
const hideTab = (p, hidden) =>
  p.evaluate((hidden) => {
    // Headless browsers can report all open windows as visible.
    Object.defineProperty(document, 'hidden', { value: hidden, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  }, hidden)

await session(
  (game, add) => {
    const key = add('Nova', 1, [0, 2], 3.75, 0, 1)
    const guest = [...game.people.values()].find((p) => p.key === key)
    delete guest.d.ticket
    return [key]
  },
  async ({ open }) => {
    const old = await open(0, 1280, 768, false, (p) =>
      p.addInitScript(() => {
        localStorage.meridianPilotVoice = 'quiet'
      }),
    )
    await finished(old)
    assert.equal(await old.isVisible('#pass'), false)
    const spot = await where(old)
    const phone = await open(1, 390, 844, true, async (p) => {
      await p.emulateMedia({ reducedMotion: 'reduce' })
      await p.addInitScript(() => {
        localStorage.meridianSound = 'off'
      })
    })
    await part(phone, 'postcard')
    assert.equal(await phone.getAttribute('#arrivalTools #audio', 'aria-pressed'), 'false')
    const logo = await phone.locator('#holiday h1').boundingBox()
    await phone.act('#beam')
    await part(phone, 'sky')
    assert.deepEqual(await phone.locator('#holiday h1').boundingBox(), logo)
    assert.equal(await phone.evaluate(() => onStage('Departure roll')), false)
    assert.equal(await old.evaluate(() => onStage('Departure roll')), true)
    assert.equal(await old.isVisible('#welcome'), false)
    await part(phone, 'leaf')
    assert.equal(await phone.textContent('#turnPage'), 'Turn the page')
    await phone.act('#turnPage')
    assert.match(await phone.textContent('#arrivalWords'), /build a way home/)
    await phone.setViewportSize({ width: 844, height: 390 })
    await phone.waitForFunction(() => document.querySelector('#arrivalWords').textContent.includes('Day 23'))
    assert.match(await phone.textContent('#arrivalWords'), /build a way home/)
    await phone.waitForTimeout(420)
    await phone.snap('-open-book')
    await phone.setViewportSize({ width: 390, height: 844 })
    await phone.waitForFunction(() => !document.querySelector('#arrivalWords').textContent.includes('Day 23'))
    assert.match(await phone.textContent('#arrivalWords'), /build a way home/)
    assert.equal(await phone.textContent('#turnPage'), 'Take my ticket')
    await phone.act('#turnPage')
    await phone.waitForSelector('#arrivalWords:has-text("my ticket can fly")')
    await finished(phone)
    await phone.waitForSelector('#pass[data-goal=gate]')
    assert.deepEqual(await phone.evaluate(() => takes), [])
    await phone.act('#stub')
    await phone.act('#panel [data-op=flyleaf]')
    assert.match(await phone.textContent('.flyleaf'), /Lovely sunsets/)
    await phone.act('#panel [data-op=book]')
    assert.equal(await phone.locator('.postcards > *').count(), 0)
    await phone.act('#panel [data-op=welcome]')
    await part(phone, 'sky')
    await phone.act('#skipWelcome')
    await finished(phone)
    await phone.waitForSelector('#pass[data-goal=gate]')
    await phone.reload()
    await phone.waitForSelector('#cover', { state: 'hidden' })
    await finished(phone)
    await phone.waitForSelector('#pass[data-goal=gate]')
    await phone.close()
    console.log('Separate live boards, mute, reduced motion, rotation, private page, Skip and reload passed')

    await old.keyboard.press('h')
    assert.equal(await old.inputValue('#guestVoice'), 'quiet')
    await old.act('#panel [data-op=welcome]')
    await part(old, 'sky')
    await old.keyboard.press('CapsLock')
    await old.waitForSelector('#arrivalWords:has-text("resort planet")')
    await old.waitForFunction(() => takes.some((t) => t.clip === 'welcome'))
    await hideTab(old, true)
    await old.waitForTimeout(3650)
    await hideTab(old, false)
    await old.waitForFunction(() => takes.filter((t) => t.clip === 'welcome').length === 2)
    assert.equal(await old.getAttribute('#welcome', 'data-stage'), 'sky')
    assert(await old.evaluate(() => takes.at(-1).offset > 0))
    await part(old, 'leaf')
    assert.equal(await old.textContent('#turnPage'), 'See the ticket')
    await old.keyboard.press('Enter')
    await old.waitForSelector('#arrivalWords:has-text("my ticket can fly")')
    await old.waitForFunction(() => onStage('Standby'))
    await old.snap('-replay')
    await finished(old)
    assert.deepEqual(await where(old), spot)
    assert.equal(await old.isVisible('#pass'), false)
    assert.equal(await old.evaluate(() => onStage('Standby')), false)
    assert.equal(await old.evaluate(() => takes.some((t) => t.clip.endsWith('wing'))), false)
    assert.equal(
      old.events.some((m) => m.text?.includes('Day 23')),
      false,
    )
    console.log('Existing guest kept their position, heading, quiet voice and stowed ticket through replay')

    for (const key of ['Escape', 'w']) {
      await old.act('#help')
      await old.act('#panel [data-op=welcome]')
      await part(old, 'sky')
      await old.keyboard.down(key)
      try {
        await finished(old)
        if (key === 'w') await old.waitForFunction((z) => inspectLift().z < z - 0.12, spot.z)
        else assert.deepEqual(await where(old), spot)
      } finally {
        await old.keyboard.up(key)
      }
      await old.waitForFunction(() => takes.every((t) => t.ended))
    }
    console.log('Escape, immediate keyboard movement and voice cancellation passed')
  },
)
