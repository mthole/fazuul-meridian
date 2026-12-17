import http from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import { WebSocketServer } from 'ws'
import { Game } from './engine.js'
import { gameAsset } from './assets.js'

// The local walking preview always has its own empty, in-memory island.
const demo = process.argv.includes('--derelict')
const port = Number(process.env.PORT || (demo ? 4230 : 4210))
const db = new DatabaseSync(
  demo ? ':memory:' : process.env.DB || new URL('./meridian.sqlite', import.meta.url),
)
const game = new Game(db, Date.now, demo ? { room: 262, x: 0, z: -0.65, angle: Math.PI } : null)
const server = http.createServer(gameAsset)
const io = new WebSocketServer({
  server,
  maxPayload: 2048,
  verifyClient: ({ origin, req }) =>
    !origin || origin === 'http://' + req.headers.host || origin === 'https://' + req.headers.host,
})
io.on('connection', (ws) => {
  let p,
    start = Date.now(),
    count = 0
  const send = (m) => {
    if (ws.readyState !== 1 || ws.bufferedAmount >= 262144) return false
    ws.send(JSON.stringify(m))
    return true
  }
  ws.alive = true
  ws.on('pong', () => (ws.alive = true))
  ws.on('error', () => ws.terminate())
  ws.on('close', () => {
    if (p) game.leave(p)
  })
  ws.on('message', (data) => {
    if (Date.now() - start >= 1000) {
      start = Date.now()
      count = 0
    }
    if (++count > 72) return ws.close(1008)
    let m
    try {
      m = JSON.parse(data)
    } catch {
      return
    }
    if (p) game.receive(p, m)
    else if (m?.t === 'join') {
      if (game.people.size >= 32 && !(m.key && game.people.get(m.previous)?.key === m.key))
        return ws.close(1013, 'Full')
      p = game.join(send, m.key, m.previous)
      p.retire = () => ws.close(4001, 'Moved to another connection')
    }
  })
})
setInterval(() => game.tick(), 60)
setInterval(() => {
  for (const ws of io.clients) {
    if (!ws.alive) ws.terminate()
    else {
      ws.alive = false
      ws.ping()
    }
  }
}, 15000)
for (const sig of ['SIGINT', 'SIGTERM'])
  process.once(sig, () => {
    game.save()
    db.close()
    process.exit(0)
  })
server.listen(port, '127.0.0.1', () => console.log('Meridian · http://127.0.0.1:' + server.address().port))
