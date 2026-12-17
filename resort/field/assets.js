import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { readFile, stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { tracks } from './public/soundtrack.js'
import { announcements } from './public/speech.js'
import { recordings } from './outcomes.js'
import { items, rooms } from './catalog.js'
import { landSurvey, bakeLand } from './public/terrain.js'
import { existsSync } from 'node:fs'

const plan = landSurvey(rooms)
const relief = Buffer.from(JSON.stringify(plan))
// Generated only from the public survey, never from a player's map or save.
// The content address invalidates the cache when the island geometry changes.
const surface = Buffer.from(bakeLand(plan))
const mapPath = '/surface-' + createHash('sha256').update(surface).digest('hex').slice(0, 24) + '.bin'
const compressed = new Map([[mapPath, gzipSync(surface, { level: 3 })]])

// Distributors can use the bundled instrumental scores without the optional recordings.
function recording(...candidates) {
  return candidates.find((file) => existsSync(new URL(file, import.meta.url))) ?? candidates.at(-1)
}
function track(name) {
  return recording(
    'studio/music/' + name + '.mp3',
    '../music/' + name + '-eleven.mp3',
    '../music/' + name + '.mp3',
  )
}
export const studio = track('arrival') !== '../music/arrival.mp3'
const content = {
  '/': 'public/index.html',
  '/three.js': '../node_modules/three/build/three.module.js',
  '/three.core.js': '../node_modules/three/build/three.core.js',
  '/body.woff2': '../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-500-normal.woff2',
  '/bold.woff2': '../node_modules/@fontsource/space-grotesk/files/space-grotesk-latin-700-normal.woff2',
  '/mono.woff2': '../node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2',
}
for (const name of Object.keys(tracks)) content['/' + name + '.mp3'] = track(name)
for (const name of [...recordings, ...Object.keys(announcements)]) {
  const file = name + '.mp3'
  content['/voice/' + file] = recording('studio/voices/' + file, 'voices/' + file, 'robot/' + file)
}
const types = {
  html: 'text/html; charset=utf-8',
  woff2: 'font/woff2',
  mp3: 'audio/mpeg',
  svg: 'image/svg+xml',
  css: 'text/css',
  js: 'text/javascript',
  json: 'application/json',
  bin: 'application/octet-stream',
}
// Fixed local demos. iOS asks for an initial pair of bytes before
// it will play an MP4. Stream the selected range, never the entire asset into RAM.
export async function preview(req, res, file, cache = 'no-cache') {
  const movie = new URL(file, import.meta.url)
  const { size } = await stat(movie)
  const match = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '')
  let start = 0,
    end = size - 1
  const headers = {
    'Content-Type': 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': cache,
    'X-Content-Type-Options': 'nosniff',
  }
  if (match) {
    if (!match[1]) start = Math.max(0, size - Number(match[2]))
    else {
      start = Number(match[1])
      if (match[2]) end = Math.min(end, Number(match[2]))
    }
    if (start > end) {
      res.writeHead(416, { 'Content-Range': 'bytes */' + size })
      return res.end()
    }
    headers['Content-Range'] = 'bytes ' + start + '-' + end + '/' + size
  }
  res.writeHead(match ? 206 : 200, { ...headers, 'Content-Length': end - start + 1 })
  if (req.method === 'HEAD') return res.end()
  const stream = createReadStream(movie, { start, end })
  res.once('close', () => stream.destroy())
  stream.once('error', () => res.destroy())
  stream.pipe(res)
}
export async function gameAsset(req, res, path = req.url.split('?')[0], hosted = false) {
  const file = Object.hasOwn(content, path)
    ? content[path]
    : /^\/[a-z]+\.(js|css|svg)$/.test(path)
      ? 'public' + path
      : null
  try {
    if (path === '/highlights.mp4') return await preview(req, res, './highlights.mp4')
    if (path === '/lift.mp4') return await preview(req, res, './lift.mp4')
    let data =
      path === mapPath
        ? surface
        : path === '/land.json'
          ? relief
          : path === '/items.json'
            ? Buffer.from(JSON.stringify(items))
            : file
              ? await readFile(new URL(file, import.meta.url))
              : null
    if (!data) throw Error('not found')
    const headers = {}
    if (path.endsWith('.mp3') && Object.hasOwn(tracks, path.slice(1, -4))) {
      headers['X-Score'] = file.startsWith('studio/') || file.endsWith('-eleven.mp3') ? 'studio' : 'synth'
    }
    if (path === '/land.json') headers['X-Surface'] = mapPath
    if (path === mapPath || path === '/three.js' || path === '/three.core.js') {
      headers.Vary = 'Accept-Encoding'
      if (req.headers['accept-encoding']?.split(',').some((enc) => enc.trim() === 'gzip')) {
        if (!compressed.has(path)) compressed.set(path, gzipSync(data, { level: 3 }))
        data = compressed.get(path)
        headers['Content-Encoding'] = 'gzip'
      }
    }
    res.writeHead(200, {
      ...headers,
      'Content-Type': types[(file || path).split('.').pop()],
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control':
        path === mapPath
          ? (hosted ? 'private' : 'public') + ', max-age=31536000, immutable'
          : hosted
            ? 'private, no-store'
            : 'no-cache',
      'Content-Length': data.length,
      'Referrer-Policy': 'no-referrer',
      'X-Frame-Options': 'DENY',
    })
    res.end(data)
  } catch {
    res.writeHead(404)
    res.end()
  }
}
