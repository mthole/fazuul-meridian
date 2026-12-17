import { bakeLand } from './terrain.js'

self.onmessage = ({ data }) => {
  const buffer = bakeLand(data)
  self.postMessage(buffer, [buffer])
}
