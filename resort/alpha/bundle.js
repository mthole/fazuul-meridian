// List the release inputs explicitly. Never recurse over a developer checkout,
// user home, service working directory, database or an old distribution.
import { fileURLToPath } from 'node:url'
import { dirname, join, resolve } from 'node:path'
import {
  mkdirSync,
  rmSync,
  mkdtempSync,
  writeFileSync,
  readFileSync,
  existsSync,
  realpathSync,
  lstatSync,
  renameSync,
} from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
const root = fileURLToPath(new URL('../../', import.meta.url))
const kit = new URL('./kit/', import.meta.url)
const media = 'arrival canopy vault vesper atrium storm understory'
const tests =
  'arcade.test atlas audio browser-engine browser clearance coop encounters game.test guide inspector interface journey.test jungle lift lift.test motion mouse passage performers reel reliefmap salience.test scenes signals.test solve startup streets.test survey transfer transporter transporter.test visions walk'
const client =
  'acting arcade atelier bake bazaar boot chart city controls decks echoes elevator fauna fixtures flora foley forms gestures halls island labels land landmarks layout lift light look main menus meridian mechanisms passage paths performance props relic relief response routes sculpt shrines sky sound soundtrack sparks speech stream terrain threshold view visions wonders'
const field =
  'assets catalog descriptions devices elevator engine geography outcomes places server signals sites'
const host = 'accounts bundle health island publication robot service snapshots start tunnel restore'
const from = (dir, names, suffix = '') => names.split(' ').map((name) => dir + '/' + name + suffix)
export const manifest = [
  'README.md',
  'LICENSE',
  'NOTICE.md',
  '.gitignore',
  ...from('licenses', 'Three.txt WebSocket.txt SpaceGrotesk.txt IBMPlexMono.txt'),
  ...from('data', 'objects.json rooms.json initial-placements.json recipes.csv majorbbs.json'),
  'source-material/read-map.mjs',
  ...from('resort', 'package.json package-lock.json'),
  'resort/music/compose.js',
  ...from('resort/music', media, '.mp3'),
  ...from('resort/field', field, '.js'),
  'resort/field/package.json',
  ...from('resort/field/public', client, '.js'),
  ...from('resort/field/public', 'index.html controls.css screen.css sun.svg'),
  ...from('resort/field/test', tests, '.js'),
  ...from(
    'resort/field/robot',
    'bilge moolkoo quorum rommus ruckus wapple snuge drivel snaack kwish arriving closing citydeck lowerdeck coildeck transport cleared beacon',
    '.mp3',
  ),
  ...from('resort/alpha', host, '.js'),
  ...from(
    'resort/alpha',
    'package.json test/play.js test/postcard.js test/alpha.test.js test/publication.test.js Dockerfile compose.yaml',
  ),
  ...from(
    'resort/alpha/site',
    'gate.mp4 gate.jpg mark.svg desk.html desk.css desk.js arrival.html arrival.css arrival.js',
  ),
].sort()
export function exportSource(dest) {
  const checksum = createHash('sha256')
  if (existsSync(dest)) throw Error('Use a fresh directory.')
  mkdirSync(dest, { recursive: true })
  for (const rel of manifest) {
    const template = fileURLToPath(new URL(rel, kit))
    const file = existsSync(template) ? template : join(root, rel)
    if (realpathSync(file) !== file || !lstatSync(file).isFile()) throw Error('Unexpected link in ' + rel)
    const bytes = readFileSync(file)
    if (!/\.(mp3|jpg|mp4)$/.test(rel)) {
      const s = bytes.toString()
      if (
        /(?:gh[pousr]_[\da-zA-Z]{30}|github_pat_[a-zA-Z0-9_]{30}|sk_[\da-f]{32}|-----BEGIN [A-Z ]*PRIVATE KEY|\/Users\/[^/]+\/|192\.168\.\d{1,3}\.\d{1,3})/.test(
          s,
        )
      )
        throw Error('Review private content in ' + rel)
    }
    checksum.update(rel + '\0').update(createHash('sha256').update(bytes).digest())
    const out = join(dest, rel)
    mkdirSync(dirname(out), { recursive: true })
    writeFileSync(out, bytes, { flag: 'wx', mode: 0o644 })
  }
  return checksum.digest('hex')
}
export function archive(folder) {
  mkdirSync(folder, { recursive: true, mode: 0o700 })
  const stage = mkdtempSync(join(folder, 'build-'))
  const name = 'fazuul-meridian'
  const target = join(folder, 'source.tar.gz')
  try {
    const revision = exportSource(join(stage, name))
    execFileSync('tar', ['-czf', join(stage, 'source.tar.gz'), '-C', stage, name], {
      env: { PATH: process.env.PATH, COPYFILE_DISABLE: '1' },
    })
    renameSync(join(stage, 'source.tar.gz'), target)
    return { source: target, revision }
  } finally {
    rmSync(stage, { recursive: true, force: true })
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const dest = process.argv[2]
  if (!dest) throw Error('Pass a new output directory.')
  console.log('Packaged', manifest.length, 'files ·', exportSource(resolve(dest)))
}
