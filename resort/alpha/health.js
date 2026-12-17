// Exercise the real player boundary. No account, admin privileges or internet required.
import { get } from 'node:http'
import { join } from 'node:path'

const req = get(
  {
    socketPath: join(process.env.FAZUUL_SOCKET_DIR, 'player/http.sock'),
    path: '/api/status',
    headers: {
      host: new URL(process.env.FAZUUL_PUBLIC_ORIGIN).host,
      'x-forwarded-proto': 'https',
      'cf-connecting-ip': '127.0.0.1',
    },
  },
  async (res) => {
    let body = ''
    for await (const chunk of res) body += chunk
    const data = JSON.parse(body)
    process.exitCode = res.statusCode === 200 && data.capacity === 32 && data.account === null ? 0 : 1
  },
)
req.on('error', () => {
  process.exitCode = 1
})
req.setTimeout(3500, () => req.destroy(Error('Player socket timed out.')))
