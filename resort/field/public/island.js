import { makeLand } from './terrain.js'

async function build(plan, url) {
  // Most browsers finish locally in under a second. On slower devices let
  // the cached server surface race the worker. Either can fail independently.
  const abort = new AbortController()
  let worker, timer, startFetch
  const gate = new Promise((resolve) => {
    startFetch = resolve
  })
  const local = new Promise((resolve, reject) => {
    worker = new Worker('/bake.js', { type: 'module' })
    worker.onmessage = (e) => resolve(e.data)
    worker.onerror = (e) => {
      e.preventDefault()
      reject(new Error('Terrain worker unavailable'))
    }
    worker.onmessageerror = () => reject(new Error('Could not read the island'))
    worker.postMessage(plan)
  }).then((data) => makeLand(plan, data))
  timer = setTimeout(startFetch, 850)
  local.catch(startFetch)
  const remote = gate.then(async () => {
    if (!url || abort.signal.aborted) throw Error('No surface requested')
    const r = await fetch(url, { signal: abort.signal })
    if (!r.ok) throw Error('Surface unavailable')
    const buffer = await r.arrayBuffer()
    if (abort.signal.aborted) throw Error('Surface already loaded')
    return makeLand(plan, buffer)
  })
  try {
    return await Promise.any([local, remote])
  } catch {
    // An older browser may lack module workers, or the server may have
    // restarted mid-download. The small survey is still sufficient.
    return makeLand(plan)
  } finally {
    clearTimeout(timer)
    worker?.terminate()
    abort.abort()
  }
}
const response = await fetch('/land.json')
if (!response.ok) throw new Error('Could not load the island survey')
const loading = document.getElementById('loading')
if (loading) loading.textContent = 'Charting the island'
export const island = await build(await response.json(), response.headers.get('X-Surface'))
if (loading) loading.textContent = 'Approaching the spaceport'
export const { altitude, ground } = island
