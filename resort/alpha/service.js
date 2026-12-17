import { createServer } from 'node:http'
import { createReadStream } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import { isIP } from 'node:net'
import { once } from 'node:events'
import { WebSocketServer } from 'ws'
import { check, Problem } from './accounts.js'
import { listenPrivate } from './publication.js'
import { Island, capacity } from './island.js'
import { gameAsset, preview, studio } from '../field/assets.js'

const publicFiles = new Map([
  ['/', 'arrival.html'],
  ['/arrival.css', 'arrival.css'],
  ['/arrival.js', 'arrival.js'],
  ['/mark.svg', 'mark.svg'],
  ['/gate.jpg', 'gate.jpg'],
])
const deskFiles = new Map([
  ['/', 'desk.html'],
  ['/arrival.css', 'arrival.css'],
  ['/desk.css', 'desk.css'],
  ['/desk.js', 'desk.js'],
])
const common = ['/body.woff2', '/bold.woff2', '/mono.woff2', '/sun.svg']
const media = {
  js: 'text/javascript',
  css: 'text/css',
  html: 'text/html',
  jpg: 'image/jpeg',
  svg: 'image/svg+xml',
}
const local = '127.0.0.1'
const asUrl = (server) => 'http://' + local + ':' + server.address().port
const fileUrl = (file) => new URL('./site/' + file, import.meta.url)
const keyName = (origin) => (origin.startsWith('https:') ? '__Host-fazuul' : 'local_fazuul')
function cookie(req, origin) {
  const prefix = keyName(origin) + '='
  return (req.headers.cookie || '')
    .split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(prefix))
    ?.slice(prefix.length)
}
function setSession(res, origin, value) {
  const secure = origin.startsWith('https:')
  res.setHeader(
    'Set-Cookie',
    keyName(origin) +
      '=' +
      value +
      '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' +
      (value ? 2592000 : 0) +
      (secure ? '; Secure' : ''),
  )
}
function headers(res, origin) {
  const socket = origin.replace(/^http/, 'ws')
  res.setHeader(
    'Content-Security-Policy',
    `default-src 'self'; img-src 'self' data: blob:; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' ${socket}; object-src 'none'; frame-ancestors 'none'; form-action 'self'; base-uri 'none'`,
  )
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('X-Robots-Tag', 'noindex, nofollow')
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
}
function json(res, data, code = 200) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' })
  res.end(JSON.stringify(data || { ok: true }))
}
async function read(req) {
  check(/^application\/json(?:;|$)/i.test(req.headers['content-type'] || ''), 'Use JSON.', 415)
  const pieces = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    check(size <= 4096, 'Request too large.', 413)
    pieces.push(chunk)
  }
  try {
    const result = JSON.parse(Buffer.concat(pieces).toString())
    if (result && typeof result === 'object' && !Array.isArray(result)) return result
  } catch {}
  throw new Problem('Check your request.')
}
// Only the dedicated Cloudflare origin uses its client IP. Bucket keys never go into the save or logs.
function limiter() {
  const entries = new Map()
  return (category, ip, max) => {
    const now = Date.now(),
      key = category + ip
    let bucket = entries.get(key)
    if (!bucket || bucket.end <= now) {
      if (entries.size >= 4096) for (const [k, v] of entries) if (v.end <= now) entries.delete(k)
      check(entries.size < 4096, 'Please try again shortly.', 429)
      entries.set(key, (bucket = { n: 0, end: now + 60000 }))
    }
    check(++bucket.n <= max, 'Too many attempts. Try again in a minute.', 429)
  }
}
export async function startAlpha({
  folder,
  source,
  port = 0,
  hostPort = 0,
  tunnel = {},
  repository,
  published,
}) {
  if (published && (!Number.isInteger(hostPort) || hostPort < 1 || hostPort > 65535))
    throw Error('Choose a valid HOST_PORT for the forwarded dashboard.')
  const deskUrl = () => (published ? 'http://' + local + ':' + hostPort : asUrl(controls))
  const playUrl = () => (published ? published.origin : asUrl(entrance))
  const island = new Island(folder)
  const accounts = island.accounts
  const wss = new WebSocketServer({ noServer: true, maxPayload: 2048, perMessageDeflate: false })
  let closed = false
  const limit = limiter()
  function connection(req, desk) {
    const h = req.headers,
      host = h.host
    const direct = desk ? deskUrl() : playUrl()
    if (!published) check(req.socket.remoteAddress === local, 'Local transport only.', 403)
    if ('http://' + host === direct && !h['cf-ray'] && !h['cf-connecting-ip'] && !h['x-forwarded-for']) {
      return { origin: direct, ip: local }
    }
    const allowed = published?.origin || tunnel.url
    const ip = h['cf-connecting-ip']
    check(
      !desk &&
        allowed &&
        'https://' + host === allowed &&
        h['x-forwarded-proto'] === 'https' &&
        isIP(ip || ''),
      'Unexpected address.',
      403,
    )
    return { origin: allowed, ip }
  }
  async function route(req, res, desk) {
    const { origin, ip } = connection(req, desk)
    headers(res, origin)
    const path = req.url.split('?')[0]
    const token = cookie(req, origin)
    const user = desk ? null : accounts.resolve(token)
    if (req.method === 'POST') {
      check(
        req.headers.origin === origin &&
          (!req.headers['sec-fetch-site'] || req.headers['sec-fetch-site'] === 'same-origin'),
        'Open this page directly and try again.',
        403,
      )
      if (!desk) limit('auth', ip, 24)
      const data = await read(req)
      if (desk) {
        check(path === '/control', 'Not found.', 404)
        return json(res, island.control(data.action, data))
      }
      if (path === '/api/logout') {
        if (user && island.current.get(user.id)?.ws.session === token) island.drop(user.id, 4003)
        accounts.signOut(token)
        setSession(res, origin, '')
        return json(res, { ok: true })
      }
      check(['/api/join', '/api/login', '/api/recover'].includes(path), 'Not found.', 404)
      check(!user, 'Sign out before changing travelers.', 409)
      const mode = path.slice(5)
      const id = await accounts.authenticate(mode, data)
      if (mode === 'recover') {
        island.drop(id)
        return json(res, { recovered: true })
      }
      setSession(res, origin, accounts.session(id))
      return json(res, { signedIn: true })
    }
    check(req.method === 'GET' || req.method === 'HEAD', 'Unsupported method.', 405)
    if (common.includes(path)) return gameAsset(req, res, path)
    if (path === '/favicon.ico') return gameAsset(req, res, '/sun.svg')
    const site = (desk ? deskFiles : publicFiles).get(path)
    if (site) {
      const body = await readFile(fileUrl(site))
      const type = media[site.split('.').pop()]
      res.writeHead(200, {
        'Content-Type': type + (type.startsWith('text/') ? '; charset=utf-8' : ''),
        'Content-Length': body.length,
        'Cache-Control': site === 'gate.jpg' ? 'public, max-age=86400' : 'private, no-store',
      })
      return res.end(body)
    }
    if (desk) {
      check(path === '/control', 'Not found.', 404)
      return json(res, {
        ...island.report(),
        play: playUrl(),
        link: published?.origin || tunnel.url || null,
        fixed: !!published,
        connected: !!tunnel.connected,
        enabled: !!tunnel.enabled,
      })
    }
    if (path === '/api/status')
      return json(res, {
        online: island.current.size,
        capacity,
        studio,
        repository,
        account: user?.handle ?? null,
        paused: accounts.paused,
      })
    if (path === '/gate.mp4') return preview(req, res, fileUrl('gate.mp4'), 'public, max-age=86400')
    if (path === '/source.tar.gz') {
      limit('source', ip, 12)
      const info = await stat(source)
      res.writeHead(200, {
        'Content-Type': 'application/gzip',
        'Content-Disposition': 'attachment; filename="fazuul-meridian.tar.gz"',
        'Content-Length': info.size,
      })
      if (req.method === 'HEAD') return res.end()
      const stream = createReadStream(source)
      res.once('close', () => stream.destroy())
      stream.on('error', () => res.destroy())
      return stream.pipe(res)
    }
    if (path === '/play' && (!user || accounts.paused)) {
      res.writeHead(303, { Location: accounts.paused ? '/?notice=4004' : '/?notice=4003' })
      return res.end()
    }
    check(user && path !== '/lift.mp4' && path !== '/highlights.mp4', 'Not found.', 404)
    return gameAsset(req, res, path === '/play' ? '/' : path, true)
  }
  function make(desk) {
    const server = createServer(
      { requestTimeout: 15000, headersTimeout: 10000, maxHeaderSize: 16384 },
      (req, res) => {
        route(req, res, desk).catch((error) => {
          if (res.headersSent) return res.destroy()
          if (error instanceof Problem) return json(res, { error: error.message }, error.status)
          console.error('Request failed', error.code || error.name)
          json(res, { error: 'The island is unavailable. Please try again.' }, 500)
        })
      },
    )
    server.maxConnections = 256
    return server
  }
  const controls = make(true),
    entrance = make(false)
  entrance.on('upgrade', (req, socket, head) => {
    function reject(code) {
      socket.end('HTTP/1.1 ' + code + ' Rejected\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
    }
    try {
      const { origin, ip } = connection(req, false)
      if (req.headers.origin !== origin || req.url !== '/') return reject(403)
      limit('socket', ip, 90)
      const token = cookie(req, origin)
      if (!accounts.resolve(token)) return reject(401)
      if (wss.clients.size >= 80) return reject(503)
      wss.handleUpgrade(req, socket, head, (ws) => {
        ws.session = token
        ws.alive = true
        ws.on('pong', () => (ws.alive = true))
        ws.on('error', () => ws.terminate())
        const timer = setTimeout(() => ws.close(1008), 10000)
        ws.once('close', () => clearTimeout(timer))
        let window = Date.now(),
          count = 0,
          actions = 0,
          receive
        ws.on('message', (raw, binary) => {
          if (ws.readyState !== 1 || closed) return
          if (Date.now() - window >= 1000) {
            window = Date.now()
            count = actions = 0
          }
          if (binary || ++count > 72) return ws.close(1008)
          let m
          try {
            m = JSON.parse(raw)
          } catch {
            return ws.close(1007)
          }
          if (!m || typeof m !== 'object' || typeof m.t !== 'string') return
          if (m.t !== 'move' && ++actions > 18) return ws.close(1008)
          if (!receive) {
            const account = accounts.resolve(token)
            if (!account || m.t !== 'join') return ws.close(4003)
            clearTimeout(timer)
            receive = island.join(account, ws)
            return
          }
          // The client cannot choose a save, impersonate another guest or submit arbitrary objects as commands.
          if (m.t === 'cmd') {
            if (typeof m.text !== 'string') return
            for (const a of [m.bag, m.floor])
              if (a !== undefined && !(Array.isArray(a) && a.length <= 8 && a.every(Number.isSafeInteger)))
                return
          }
          if (m.t === 'profile' && typeof m.name !== 'string') return
          receive(m)
        })
      })
    } catch (e) {
      reject(e.status || 400)
    }
  })
  const timers = [
    setInterval(() => island.game.tick(), 60),
    setInterval(() => {
      for (const ws of wss.clients) {
        if (!ws.alive) ws.terminate()
        else if (!accounts.resolve(ws.session)) ws.close(4003)
        else {
          ws.alive = false
          ws.ping()
        }
      }
    }, 15000),
    setInterval(() => island.maintenance(), 15 * 60 * 1000),
  ]
  function close() {
    if (closed) return
    closed = true
    for (const t of timers) clearInterval(t)
    for (const server of [entrance, controls]) {
      server.close()
      server.closeAllConnections()
    }
    for (const ws of wss.clients) ws.terminate()
    wss.close()
    island.shutdown()
  }
  try {
    if (published) {
      await listenPrivate(controls, published.desk)
      await listenPrivate(entrance, published.player)
    } else {
      await once(controls.listen(hostPort, local), 'listening')
      await once(entrance.listen(port, local), 'listening')
    }
  } catch (error) {
    close()
    throw error
  }
  return { play: playUrl(), desk: deskUrl(), close }
}
