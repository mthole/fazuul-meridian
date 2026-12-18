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
const tests =
  'arcade.test atlas audio browser-engine browser clearance commons.test community coop crossings details ecology.test encounters events.test expedition experiences first game.test guide habitat inspector interface journey.test jungle lift lift.test moments motion mouse passage performers places reading reel reliefmap salience.test scenes screenings shadows signals.test solve soundbank.test standby.test startup streets.test surroundings survey trails trails.test transfer transporter transporter.test underfoot visions walk welcome workings'
const client =
  'acoustics acting arcade atelier attention bake bazaar boot chart cinema city climate controls creatures crossing decks details dispatch echoes elevator fauna fixtures flora foley footing forms gates gestures glider halls illumination infrastructure island labels land landmarks layout ledger lift light look machinery main menus meridian mechanisms moments orchestra passage paths performance port props quarters rays reactions readings relic relief resonance response routes sculpt shadows shrines sky sound soundstage soundtrack sparks speech stagecraft stream suits sunlight tactile terrain thicket threshold ticket view visions waybook weather welcome holiday wonders'
const field =
  'assets catalog commons descriptions devices elevator engine events geography outcomes places server signals sites standby trails'
const host = 'accounts bundle health island publication service snapshots start tunnel restore'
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
  ...from('resort/field/audio', 'README.md pack.js meridian.pack'),
  ...from('resort/field', field, '.js'),
  'resort/field/package.json',
  ...from('resort/field/public', client, '.js'),
  ...from('resort/field/public', 'index.html controls.css screen.css ticket.css welcome.css sun.svg'),
  ...from('resort/field/test', tests, '.js'),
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
    if (!/\.(pack|jpg|mp4)$/.test(rel)) {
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
