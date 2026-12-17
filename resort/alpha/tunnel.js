import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'

// Only forward the player listener. Never use the control port or a visitor's
// Host header to select a tunnel. Discard connector logs except its public URL.
export function connectTunnel(play, state) {
  let child,
    retry,
    closed = false,
    attempt = 0,
    probe,
    tick
  function start() {
    if (closed) return
    state.enabled = true
    state.connected = false
    state.url = null
    const env = { PATH: process.env.PATH, HOME: process.env.HOME }
    const proc = (child = spawn(
      'cloudflared',
      ['tunnel', '--no-autoupdate', '--metrics', '127.0.0.1:0', '--url', play],
      { env, stdio: ['ignore', 'pipe', 'pipe'] },
    ))
    const check = async () => {
      if (probe || !state.url || closed) return
      const controller = (probe = new AbortController())
      const timeout = setTimeout(() => controller.abort(), 8000)
      let ready = false
      try {
        const answer = await fetch(state.url + '/api/status', {
          signal: controller.signal,
          redirect: 'error',
          cache: 'no-store',
        })
        if (answer.ok) ready = (await answer.json()).capacity === 32
        else await answer.body?.cancel()
      } catch {
      } finally {
        clearTimeout(timeout)
        probe = null
      }
      if (proc !== child || closed) return
      if (ready && !state.connected) console.log('Player link verified', state.url)
      if (!ready && state.connected) console.warn('Waiting for Cloudflare to reconnect.')
      state.connected = ready
      if (ready) attempt = 0
    }
    function line(text) {
      if (proc !== child || closed) return
      const url = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com\b/i)?.[0]
      if (url && !state.url) {
        state.url = url
        console.log('Checking the new player address', url)
        void check()
      }
      if (text.includes('Registered tunnel connection')) void check()
    }
    for (const stream of [proc.stderr, proc.stdout]) createInterface({ input: stream }).on('line', line)
    tick = setInterval(check, 15000)
    function exited(error) {
      if (child !== proc) return
      clearInterval(tick)
      probe?.abort()
      child = null
      state.connected = false
      state.url = null
      if (closed) return
      if (error?.code === 'ENOENT') {
        console.error('Install cloudflared and restart to enable the remote link.')
        return
      }
      const ms = Math.min(300000, 5000 * 2 ** Math.min(attempt++, 6))
      console.warn('Connector stopped. Retrying in', ms / 1000, 'seconds.')
      retry = setTimeout(start, ms)
    }
    proc.once('error', exited)
    proc.once('exit', exited)
  }
  start()
  return () => {
    closed = true
    clearTimeout(retry)
    clearInterval(tick)
    probe?.abort()
    child?.kill('SIGTERM')
  }
}
