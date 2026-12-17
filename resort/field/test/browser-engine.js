import { chromium, webkit } from 'playwright'

export function launchBrowser() {
  if (process.env.WEBKIT === '1') return webkit.launch({ headless: true })
  return chromium.launch({
    channel: process.env.CHROME_CHANNEL || 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  })
}
