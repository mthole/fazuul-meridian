import { wilderness, block, colors, worldPoint } from './layout.js'

const radar = document.querySelector('#streetmap')
const ctx = radar.getContext('2d')
const needle = document.querySelector('#needle')
radar.hidden = localStorage.meridianStreetmap === 'off'
export function toggleChart() {
  radar.hidden = !radar.hidden
  localStorage.meridianStreetmap = radar.hidden ? 'off' : 'on'
}
let lastRoom,
  lastPack,
  lastRegion,
  known,
  roads,
  links,
  stamp = -1
function survey(S) {
  if (lastRoom === S.room && lastPack === S.pack && S.region === lastRegion) return
  lastRoom = S.room
  lastPack = S.pack
  lastRegion = S.region
  const level = S.room.center.level
  known = new Map(S.pack.seen.filter((n) => n.center.level === level).map((n) => [n.id, n]))
  known.set(S.room.id, { ...known.get(S.room.id), ...S.room })
  const all = new Map(known)
  for (const n of Object.values(S.room.exits))
    if (n.center.level === level && !all.has(n.id)) all.set(n.id, n)
  for (const n of S.region || [])
    if (n.center.level === level) {
      if (known.has(n.id)) known.set(n.id, n)
      all.set(n.id, n)
    }
  const used = new Set()
  roads = []
  for (const a of all.values()) {
    if (wilderness(a.id)) continue
    if (!known.has(a.id)) continue
    for (const n of Object.values(a.exits || {})) {
      const id = typeof n === 'object' ? n.id : n
      const b = all.get(id)
      if (!b || wilderness(id) || a.id === id || used.has(id + '-' + a.id)) continue
      used.add(a.id + '-' + id)
      roads.push([a, b, known.has(id)])
    }
  }
  links = all
}
function stroke(x, z, a, b, col, w) {
  ctx.beginPath()
  ctx.moveTo(x, z)
  ctx.lineTo(a, b)
  ctx.lineWidth = w
  ctx.strokeStyle = col
  ctx.stroke()
}
function dot(x, z, r, color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x, z, r, 0, Math.PI * 2)
  ctx.fill()
}
export function track(S, ms, direction) {
  if (radar.hidden) {
    const pos = worldPoint(S.room, S.pos)
    needle.style.transform = 'rotate(' + (S.yaw + (S.straight ? 0 : pos.turn || 0)) + 'rad)'
    return
  }
  if (ms - stamp < 48 || !radar.offsetWidth) return
  stamp = ms
  survey(S)
  const pos = worldPoint(S.room, S.pos)
  // North stays fixed. The centered pointer turns with the camera.
  const s = 31 / block
  const X = (x) => 84 + (x - pos.x) * s
  const Z = (z) => 84 + (z - pos.z) * s
  ctx.setTransform(2, 0, 0, 2, 0, 0)
  ctx.clearRect(0, 0, 168, 168)
  ctx.lineCap = 'round'
  if (!wilderness(S.room.id)) {
    const dx = 84 - pos.x * s,
      dz = 84 - pos.z * s
    for (let i = -1; i < 6; i++) {
      stroke((dx % 31) + 31 * i, 0, (dx % 31) + 31 * i, 168, '#aecac019', 1)
      stroke(0, (dz % 31) + 31 * i, 168, (dz % 31) + 31 * i, '#aecac019', 1)
    }
    for (const [a, b, seen] of roads) {
      const x = X(a.center.x),
        z = Z(a.center.z),
        xx = X(b.center.x),
        zz = Z(b.center.z)
      if (Math.max(x, xx) < -10 || Math.min(x, xx) > 178 || Math.max(z, zz) < -10 || Math.min(z, zz) > 178)
        continue
      const goal = S.room.exits[direction]?.id
      const follow = (a.id === S.room.id && b.id === goal) || (b.id === S.room.id && a.id === goal)
      stroke(x, z, xx, zz, seen ? '#80bcbb7a' : '#a3bec054', 6)
      stroke(x, z, xx, zz, follow ? '#ffd080' : seen ? '#abded6' : '#81999a', follow ? 2.7 : 1.2)
    }
    for (const b of links.values()) {
      const x = X(b.center.x),
        z = Z(b.center.z)
      if (wilderness(b.id) || Math.hypot(x - 84, z - 84) > 76) continue
      const seen = known.has(b.id)
      if (!seen && !Object.values(S.room.exits).some((n) => n.id === b.id)) continue
      dot(x, z, seen ? 6 : 4, seen ? '#7cdac8' : '#799795')
      dot(x, z, seen ? 4.5 : 2.6, seen ? '#264f50' : '#142c35')
      if (seen && b.id !== S.room.id && b.site) dot(x, z, 2.25, '#e0ffde')
    }
    for (const p of S.visitors) {
      if (p.id === S.id) continue
      const q = worldPoint(S.room, p)
      dot(X(q.x), Z(q.z), 4, colors[p.color])
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI * 0.5
      const a = Math.sin(angle),
        b = Math.cos(angle)
      stroke(84 + a * 24, 84 + b * 24, 84 + a * 45, 84 + b * 45, '#ebdfc36b', 1.5)
    }
  }
  ctx.save()
  ctx.translate(84, 84)
  ctx.rotate(S.yaw + (S.straight ? 0 : pos.turn || 0))
  ctx.beginPath()
  ctx.moveTo(0, 0)
  ctx.arc(0, 0, 41, -2.17, -0.97)
  ctx.closePath()
  ctx.fillStyle = '#ffe0a133'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, -14)
  ctx.lineTo(9, 10)
  ctx.lineTo(0, 5)
  ctx.lineTo(-9, 10)
  ctx.closePath()
  ctx.lineWidth = 2.3
  ctx.strokeStyle = '#102831'
  ctx.stroke()
  ctx.fillStyle = '#ffd68d'
  ctx.fill()
  ctx.restore()
  for (let j = 0; j < 32; j++) {
    const t = (j * Math.PI) / 16
    if (!j) continue
    const r = j % 4 ? 78 : 75
    stroke(
      84 + Math.sin(t) * r,
      84 - Math.cos(t) * r,
      84 + Math.sin(t) * 81,
      84 - Math.cos(t) * 81,
      '#b5d4c89c',
      1,
    )
  }
}

// Short signs fit between adjacent streets. The full name stays on each
// visited stop and in the destination list, including on the whole-deck view.
const signs = {
  0: 'South entry',
  1: 'Tarmac',
  2: 'North entry',
  3: 'West entry',
  285: 'South desk',
  286: 'East gate',
  287: 'North gate',
  288: 'West desk',
  289: 'Walls',
  290: 'Hex slot',
  291: 'Umflungoo',
  292: 'Dogleg',
  293: 'Cubicle',
  294: 'Maps',
  295: 'Samples',
  296: 'Sphere',
  298: 'Foon-ball',
  299: 'Ozone',
  300: 'Path',
  301: 'Dark',
  302: 'Dome',
  303: 'Voices',
  304: 'Curtain',
  305: 'Swept',
  308: 'Tables',
  309: 'Long hall',
  310: 'West spark',
  311: 'Mid spark',
  312: 'East spark',
  313: 'Gold',
  314: 'Carpet',
  315: 'Lookout',
  316: 'Entrance',
  317: 'Machines',
  318: 'Control',
  319: 'Transfer',
  320: 'Hopper',
  321: 'Console',
  322: 'Buttons',
  323: 'Globe',
  324: 'Reception',
  325: 'South end',
  326: 'South hall',
  327: 'North hall',
  328: 'Lights',
  329: 'Sculpture',
  330: 'Lobby',
  332: 'Cathedral',
  335: 'Low hall',
  336: 'Stone',
  337: 'Globules',
  338: 'Light',
  339: 'Passage',
  340: 'N–S hall',
  341: 'Deck',
  342: 'Coils',
  343: 'Hopper',
  344: 'Desks',
  345: 'Console',
  346: 'Dock',
  347: 'Junction',
  348: 'East hall',
  350: 'Mist',
}
function stopMarker(place, seen, self, spacing, radius, esc) {
  const stroke = self ? '#ffd18b' : seen ? '#82d7c7' : '#8aabaa'
  const dot = `<circle r="${radius}" fill="${self ? stroke : seen ? '#255158' : '#112731'}" stroke="${stroke}" stroke-width="1.8"/>`
  if (!seen) return dot
  const title = '<title>' + esc(place.title) + '</title>'
  if (self || spacing < 53) return title + dot
  const text = signs[place.id] ?? place.title
  const w = Math.min(86, spacing - 7)
  const size = Math.min(w * 0.21, (w - 8) / (text.length * 0.61))
  const h = w * 0.54
  return (
    title +
    `<rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="8" fill="#173e44" stroke="${stroke}" stroke-width="1.5"/>` +
    `<text text-anchor="middle" y="${size * 0.34}" font-size="${size}" font-weight="700" fill="#f3fff4">${esc(text)}</text>`
  )
}

// The full atlas uses the same centers and distances as the live scene.
// Unvisited destinations have an outline. Hidden routes stay hidden.
export function surveyPlot(S, esc, wide, route) {
  if (wilderness(S.room.id))
    return '<p>The canopy hides your position. Follow the sun, the city walls and the things you leave behind.</p>'
  survey(S)
  const pos = worldPoint(S.room, S.pos)
  const nodes = [...known.values()]
  const currentExits = Object.values(S.room.exits).filter(
    (n) => !wilderness(n.id) && n.center.level === S.room.center.level && !known.has(n.id),
  )
  nodes.push(...currentExits)
  const spans = nodes.map((n) => n.center)
  const left = Math.min(...spans.map((c) => c.x)),
    right = Math.max(...spans.map((c) => c.x))
  const top = Math.min(...spans.map((c) => c.z)),
    bottom = Math.max(...spans.map((c) => c.z))
  const dx = wide ? (left + right) / 2 : pos.x,
    dz = wide ? (top + bottom) / 2 : pos.z
  const s = wide
    ? Math.min(60 / block, 466 / Math.max(1, right - left), 298 / Math.max(1, bottom - top))
    : (innerWidth < 620 ? 94 : 66) / block
  const X = (x) => +(262 + (x - dx) * s).toFixed(2),
    Z = (z) => +(175 + (z - dz) * s).toFixed(2)
  const radius = Math.min(21, s * block * 0.39)
  const pins = new Set()
  let here = S.room.id
  for (const d of route || []) {
    const n = known.get(here)?.exits[d]
    if (n === undefined) break
    const there = typeof n === 'object' ? n.id : n
    pins.add(here + '-' + there)
    here = there
  }
  const svg = ['<svg class="survey" viewBox="0 0 524 350" aria-label="Street atlas, north up">']
  for (const [a, b, seen] of roads) {
    if (!seen && a.id !== S.room.id) continue
    const pinned = pins.has(a.id + '-' + b.id) || pins.has(b.id + '-' + a.id)
    svg.push(
      '<line x1="' +
        X(a.center.x) +
        '" y1="' +
        Z(a.center.z) +
        '" x2="' +
        X(b.center.x) +
        '" y2="' +
        Z(b.center.z) +
        '" stroke="' +
        (pinned ? '#ffd18b' : seen ? '#619d98' : '#9cb5b971') +
        '" stroke-width="' +
        (pinned ? 6 : 3) +
        '" ' +
        (seen ? '' : 'stroke-dasharray="5 6"') +
        '/>',
    )
  }
  for (const n of nodes) {
    const x = X(n.center.x),
      y = Z(n.center.z)
    if (x < 0 || x > 524 || y < 0 || y > 350) continue
    const seen = known.has(n.id),
      self = n.id === S.room.id
    const action = seen
      ? ` data-op="route" data-arg="${n.id}" aria-label="${esc(n.title)}" style="cursor:pointer"`
      : ''
    svg.push(
      `<g transform="translate(${x} ${y})"${action}>`,
      stopMarker(n, seen, self, s * block, radius, esc),
      '</g>',
    )
  }
  svg.push(
    '<g transform="translate(' +
      X(pos.x) +
      ' ' +
      Z(pos.z) +
      ') rotate(' +
      (S.yaw * 180) / Math.PI +
      ')" pointer-events="none"><path d="M-7 -12 L0 -24 L7 -12 L0 -15 Z" fill="#ffdb86" stroke="#162f34" stroke-width="1.65"/></g>',
  )
  svg.push(
    '<text x="504" y="18" fill="#e5eee1" font-size="13" font-weight="bold">N</text><path d="M509 22L505 33 L509 30 L513 33Z" fill="#fbdea4"/></svg>',
  )
  return svg.join('')
}
