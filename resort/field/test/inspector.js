export const template = `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Fazuul · Island atlas</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>
/*fonts*/
:root{color-scheme:dark;--ink:#0c2530;--shell:#102f39;--line:#34515a;--gold:#ffd790;--sea:#77dcc9;--quiet:#9cbdc0;--white:#fbefda;font:500 15px/1.5 Face,system-ui,sans-serif;background:var(--ink);color:var(--white)}
*{box-sizing:border-box}
body{margin:0;display:grid;grid-template-columns:minmax(0,1fr) clamp(364px,32vw,510px);grid-template-rows:auto 1fr;height:100dvh;overflow:hidden}
h1,h2,p,b{margin:0}
h1{letter-spacing:-1px;font-size:24px} h2{font-size:clamp(25px,2vw,34px);line-height:1.06;letter-spacing:-.04em}
small,.mono,kbd{font:500 11px/1.4 Mono,monospace;letter-spacing:.08em;text-transform:uppercase;color:var(--quiet)}
button,input,summary{font:inherit;color:inherit;cursor:pointer;border-radius:8px}
button,input{background:var(--shell);border:1px solid var(--line);padding:8px 12px;min-height:40px}
button:hover,summary:hover{border-color:var(--sea);color:var(--sea)}
button:disabled{opacity:.46;cursor:default}
button[aria-pressed=true]{color:#092732;background:var(--gold);border-color:var(--gold)}
:focus-visible{outline:2px solid var(--sea);outline-offset:1px}
header{grid-column:1/-1;display:flex;align-items:center;gap:16px;padding:14px 24px;border-bottom:1px solid var(--line);background:#0a232c;position:relative;z-index:5}
header svg{height:40px;flex-shrink:0;color:var(--gold)}
header small{padding:5px 12px;border-left:1px solid var(--line);letter-spacing:.12em}
#search{position:relative;margin-left:auto;flex:0 1 388px}
#query{width:100%;cursor:text;padding-inline:16px 6px;min-width:0}
#query::placeholder{color:var(--quiet)}
#results{position:absolute;top:calc(100% + 7px);right:0;width:max(100%,300px);background:#08212a;padding:6px;border:1px solid var(--line);border-radius:10px;box-shadow:0 10px 50px #0007;max-height:55dvh;overflow:auto}
#results button{display:flex;border:0;background:none;gap:10px;width:100%;align-items:center;text-align:left;font-size:14px}
#results button:hover{background:var(--shell)}
#results span{color:var(--gold)}
#map{grid-column:1;grid-row:2;position:relative;min-height:0;overflow:hidden}
canvas{position:absolute;width:100%;height:100%;touch-action:none;cursor:grab;display:block}
canvas:active{cursor:grabbing}
nav,.zoom,#legend{position:absolute;display:flex;align-items:center;gap:3px;background:#0a2430ed;border:1px solid #cee4df38;box-shadow:0 5px 20px #04162044;padding:4px;border-radius:12px;left:20px;top:18px;max-width:calc(100% - 40px);overflow:auto}
nav button,.zoom button{background:none;border-color:transparent;white-space:nowrap;font-size:14px}
.zoom{top:auto;bottom:18px;flex-direction:column}
.zoom button{width:42px;font-size:20px;text-align:center;padding:0}
#legend{right:18px;left:auto;top:auto;bottom:18px;padding:10px 14px;gap:14px;pointer-events:none;font-size:12px;color:#c2d6d5}
#legend span{display:flex;align-items:center;gap:6px}
i{display:block;width:9px;height:9px;background:var(--white);border-radius:50%}
i.tip{background:var(--gold);border-radius:1px;transform:rotate(45deg)}
i.route{background:var(--sea);height:2px;width:16px;border-radius:0}
#caption{position:absolute;display:none;pointer-events:none;font-size:13px;background:#092631f5;border:1px solid #729c9a;padding:6px 9px;border-radius:6px;max-width:210px}
aside{grid-area:2/2;overflow:auto;scrollbar-width:thin;scrollbar-color:#41626b var(--ink);background:#0d2833;border-left:1px solid var(--line)}
#pager{display:flex;align-items:center;gap:6px;margin-bottom:10px}
#pager .mono{flex:1;color:var(--gold)}
#pager button{font-size:18px;padding:5px;width:41px}
#card{padding:18px clamp(18px,1.7vw,32px) 32px}
#hero{position:relative;display:block;width:100%;padding:0;border:0;border-radius:0;cursor:zoom-in;overflow:hidden}
#hero img,#wide{width:100%;aspect-ratio:640/380;display:block;object-fit:cover}
#hero .mono{position:absolute;right:14px;bottom:12px;color:white;background:#08222ad9;letter-spacing:.02em;font-size:12px;border-radius:5px;padding:4px 9px}
#location{margin:7px 0 17px;font-size:13px;color:var(--sea)}
#note{font-size:16px;line-height:1.46;color:#f3eadc}
section,details{border-top:1px solid var(--line);margin-top:19px;padding-top:15px;}
section>small{display:block;margin-bottom:8px}
#exits{display:flex;flex-wrap:wrap;gap:6px}
#exits button{flex:1;padding-inline:6px;white-space:nowrap;font:500 13px Mono,monospace}
#exits b{color:var(--gold);margin-right:6px;font-weight:500}
#source,#items p,#extra{white-space:pre-line;color:#c9d9d7;font-size:14px;margin-top:9px}
#extra{font-size:13px;color:var(--quiet)}
#items b{color:var(--gold);font-weight:500}
summary{color:var(--sea);font-size:14px}
dialog{background:var(--ink);color:var(--white);border:1px solid var(--line);padding:0;max-width:min(88vw,126vh,1150px);width:100%;border-radius:10px}
dialog::backdrop{background:#03151ed9}
dialog button{position:absolute;top:8px;right:8px}
#readout{padding:9px 16px}
@media(max-width:900px){header small{display:none}header{padding:9px 15px}nav button{padding:6px 8px}nav{left:9px;max-width:calc(100% - 18px);top:10px}#legend{display:none}.zoom{bottom:10px;left:10px}}
@media(max-width:730px){body{display:flex;flex-direction:column;overflow:auto;height:auto}header{gap:7px;position:sticky;top:0}header svg{height:30px}h1{font-size:20px;white-space:nowrap}#query{padding-inline:8px;font-size:16px}#search{min-width:0}#map{height:47dvh;min-height:290px}aside{display:flex;flex-direction:column;overflow:visible;border:0}#hero{order:1}#card{display:contents}#pager,h2,#location,#note,section,details{margin-inline:18px}#pager{margin-top:10px;margin-bottom:3px}#location{margin-bottom:11px}#note,section,details{order:2}#note{margin-top:14px}#items{margin-bottom:30px}.zoom{flex-direction:row}nav{gap:0}nav button{font-size:13px;padding-inline:7px}}
</style>
<header>
 <svg aria-hidden="true" viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="20" cy="20" r="15"/><path d="M20 1 24 16 39 20 24 24 20 39 16 24 1 20 16 16Z"/><path fill="currentColor" d="m20 2 4 14-4 5Z"/></svg>
 <h1>Fazuul</h1><small>Design atlas · 353 places · Spoilers</small>
 <form id="search" role="search"><input type="search" id="query" autocomplete="off" placeholder="Find a room, part or number" aria-label="Find a room, part or number"><div id="results" hidden></div></form>
</header>
<main id="map">
 <canvas aria-label="World map. Select a location or search for a room. Drag to pan, scroll or pinch to zoom."></canvas>
 <nav aria-label="Levels"></nav>
 <div class="zoom"><button id="plus" aria-label="Zoom in">+</button><button id="minus" aria-label="Zoom out">−</button><button id="fit" aria-label="Fit layer" title="Fit layer">⛶</button></div>
 <div id="legend"><span><i></i>Room</span><span><i class="tip"></i>Interaction</span><span><i class="route"></i>Selected exits</span></div>
 <div id="caption"></div>
</main>
<aside id="room">
 <button id="hero" title="Expand view"><img id="view" alt=""><span class="mono">Expand ↗</span></button>
 <div id="card">
 <div id="pager"><div class="mono" id="number"></div><button id="prev" aria-label="Previous room">←</button><button id="next" aria-label="Next room">→</button></div>
 <h2 id="title"></h2>
 <p id="location"></p>
 <p id="note"></p>
 <section><small>Routes</small><div id="exits"></div><p id="extra"></p></section>
 <section><small id="record">Original room text</small><p id="source"></p></section>
 <details id="items"><summary></summary><div></div></details>
 </div>
</aside>
<dialog id="lightbox"><button aria-label="Close view">✕</button><img id="wide" alt=""><p id="readout"></p></dialog>
/*index*/
</html>`

export function inspector({ entries, imageData, relief, pitch, minX, minZ, width }) {
  const $ = (s) => document.querySelector(s),
    set = (s, v) => ($(s).textContent = v)
  const canvas = $('canvas'),
    ctx = canvas.getContext('2d', { alpha: false }),
    image = new Image()
  const levels = { surface: 'Island', tower: 'Tower', lab: 'Lab', works: 'Coils', other: 'Beyond' }
  const ids = { surface: 1, tower: 313, lab: 320, works: 335, other: 351 }
  let visible = [],
    layer,
    current,
    base = 1,
    scale = 1,
    cx = 0,
    cz = 0,
    W = 0,
    H = 0,
    hover,
    frame = 0
  const pad = (id) => String(id).padStart(3, '0'),
    clamp = (v, a, b) => Math.max(a, Math.min(b, v))
  const px = (x) => W * 0.5 + (x - cx) * scale,
    py = (z) => H * 0.5 + (z - cz) * scale + 12
  const request = () => {
    if (!frame) frame = requestAnimationFrame(draw)
  }
  image.onload = request
  image.src = relief
  function reset() {
    if (!visible.length) return
    const xo = visible.map((r) => r.x),
      zo = visible.map((r) => r.z)
    const minx = Math.min(...xo),
      maxx = Math.max(...xo),
      minz = Math.min(...zo),
      maxz = Math.max(...zo)
    cx = (minx + maxx) * 0.5
    cz = (minz + maxz) * 0.5
    const gap = layer === 'surface' ? 115 : layer === 'other' ? 85 : 42
    base = scale = Math.min(
      (W - 20) / (maxx - minx + gap),
      (H - (H < 480 ? 144 : 110)) / (maxz - minz + gap),
      9,
    )
    request()
  }
  function resize() {
    W = canvas.clientWidth
    H = canvas.clientHeight
    const d = Math.min(2, devicePixelRatio)
    canvas.width = W * d
    canvas.height = H * d
    ctx.setTransform(d, 0, 0, d, 0, 0)
    reset()
  }
  function trace(s) {
    const a = s.points
    ctx.moveTo(px(a[0]), py(a[1]))
    for (let j = 2; j < a.length; j += 2) ctx.lineTo(px(a[j]), py(a[j + 1]))
  }
  function draw() {
    frame = 0
    ctx.fillStyle = '#0c2a38'
    ctx.fillRect(0, 0, W, H)
    const island = layer === 'surface'
    if (island && image.naturalWidth)
      ctx.drawImage(
        image,
        px(minX - pitch / 2),
        py(minZ - pitch / 2),
        width * pitch * scale,
        width * pitch * scale,
      )
    ctx.fillStyle = island ? '#031d2d3d' : '#0d3540'
    ctx.fillRect(0, 0, W, H)
    const grid = scale < 2 ? 104 : 26
    ctx.beginPath()
    ctx.strokeStyle = '#d5ffea18'
    ctx.lineWidth = 1
    for (let x = px(0) % (grid * scale); x < W; x += grid * scale) {
      ctx.moveTo(x, 0)
      ctx.lineTo(x, H)
    }
    for (let z = py(0) % (grid * scale); z < H; z += grid * scale) {
      ctx.moveTo(0, z)
      ctx.lineTo(W, z)
    }
    ctx.stroke()
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
    for (const arc of [true, false]) {
      ctx.beginPath()
      for (const r of visible)
        for (const s of r.streets) {
          if (s.arc === arc && (!s.locked || current === r) && (arc || s.id > r.id || s.id === 299)) trace(s)
        }
      ctx.lineWidth = island ? clamp(scale * 1.2, 0.8, 3) : 7
      ctx.strokeStyle = arc ? '#e6d7a561' : island ? '#fff3ca91' : '#a79972'
      ctx.stroke()
    }
    if (current) {
      ctx.beginPath()
      for (const s of current.streets) trace(s)
      ctx.lineWidth = 5
      ctx.strokeStyle = '#043744ce'
      ctx.stroke()
      ctx.lineWidth = 2.6
      ctx.strokeStyle = '#8affee'
      ctx.stroke()
    }
    ctx.textBaseline = 'middle'
    ctx.textAlign = 'center'
    for (const r of visible) {
      const x = px(r.x),
        z = py(r.z)
      if (x < -60 || x > W + 60 || z < -40 || z > H + 40) continue
      const d = island ? clamp(scale * 2.4, 2.1, 6) : clamp(scale * 11, 8, 20)
      ctx.beginPath()
      if (island && r.site) {
        const a = d * 1.55
        ctx.moveTo(x - a, z)
        ctx.lineTo(x, z - a)
        ctx.lineTo(x + a, z)
        ctx.lineTo(x, z + a)
        ctx.closePath()
      } else ctx.arc(x, z, d, 0, Math.PI * 2)
      ctx.fillStyle = island ? (r.site ? '#ffd57f' : '#fff4d9') : '#0a2633'
      ctx.fill()
      ctx.strokeStyle = island ? '#0c3542' : r.site ? '#ffd57f' : '#8cb6bd'
      ctx.lineWidth = island ? 1.25 : 2
      ctx.stroke()
      if (!island || scale > 1.75) {
        ctx.font = '500 ' + (island ? 11 : Math.min(11, d * 0.84)) + 'px Mono, monospace'
        const zz = z + (island ? 16 : 0)
        ctx.lineWidth = 3
        ctx.strokeStyle = '#0a2735'
        ctx.strokeText(pad(r.id), x, zz)
        ctx.fillStyle = '#fff8e6'
        ctx.fillText(pad(r.id), x, zz)
      }
      if (layer === 'other') {
        ctx.font = '500 13px Face, sans-serif'
        ctx.fillText(r.title, x, z + 38)
      }
    }
    for (const r of [current, hover]) {
      if (!r || r.layer !== layer) continue
      const x = px(r.x),
        z = py(r.z)
      ctx.beginPath()
      ctx.arc(x, z, island ? 10 : clamp(scale * 11, 8, 20) + 4, 0, Math.PI * 2)
      ctx.strokeStyle = '#0b3345'
      ctx.lineWidth = 5
      ctx.stroke()
      ctx.strokeStyle = r === current ? '#90fff0' : 'white'
      ctx.lineWidth = 2.4
      ctx.stroke()
      if (island && r === current) {
        ctx.font = 'bold 13px Face, sans-serif'
        ctx.fillStyle = '#092832'
        ctx.fillRect(x - 19, z - 37, 38, 21)
        ctx.fillStyle = '#affff6'
        ctx.fillText(pad(r.id), x, z - 26)
      }
    }
    const x = W - 34,
      y = H > 400 ? 90 : 76
    ctx.fillStyle = '#fff3da'
    ctx.strokeStyle = '#092733'
    ctx.lineWidth = 1
    ctx.font = '700 14px Face, sans-serif'
    ctx.strokeText('N', x, y - 10)
    ctx.fillText('N', x, y - 10)
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(x + 6, y + 22)
    ctx.lineTo(x, y + 17)
    ctx.lineTo(x - 6, y + 22)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
  }
  function zoom(r, x = W / 2, z = H / 2 + 12) {
    const v = clamp(scale * r, base * 0.76, Math.max(11, base * 3))
    cx += (x - W / 2) * (1 / scale - 1 / v)
    cz += (z - H / 2 - 12) * (1 / scale - 1 / v)
    scale = v
    request()
  }
  const pos = (e) => {
    const b = canvas.getBoundingClientRect()
    return [e.clientX - b.x, e.clientY - b.y]
  }
  const nearest = (x, y) => {
    let hit,
      d = 17
    for (const r of visible) {
      const t = Math.hypot(px(r.x) - x, py(r.z) - y)
      if (t < d) {
        d = t
        hit = r
      }
    }
    return hit
  }
  const pointers = new Map()
  let moved = false,
    start
  const clear = () => {
    hover = undefined
    $('#caption').style.display = 'none'
    request()
  }
  const spread = () => {
    const [a, b] = pointers.values()
    return Math.hypot(a[0] - b[0], a[1] - b[1])
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    clear()
    zoom(Math.exp(clamp(-e.deltaY * 0.0025, -0.5, 0.5)), ...pos(e))
  }
  canvas.onpointerdown = (e) => {
    clear()
    const xy = pos(e)
    moved = pointers.size > 0
    start = xy
    pointers.set(e.pointerId, xy)
    canvas.setPointerCapture(e.pointerId)
  }
  canvas.onpointermove = (e) => {
    const [x, y] = pos(e)
    const prev = pointers.get(e.pointerId)
    if (prev) {
      const pinch = pointers.size === 2 && spread()
      pointers.set(e.pointerId, [x, y])
      moved = moved || Math.hypot(start[0] - x, start[1] - y) > 4
      if (pinch) {
        const [a, b] = pointers.values()
        zoom(spread() / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
      } else {
        cx -= (x - prev[0]) / scale
        cz -= (y - prev[1]) / scale
        request()
      }
      return
    }
    hover = nearest(x, y)
    if (!hover) {
      clear()
      return
    }
    const el = $('#caption')
    el.textContent = pad(hover.id) + ' · ' + hover.title
    el.style.display = 'block'
    el.style.left = clamp(x + 12, 5, W - el.offsetWidth - 4) + 'px'
    el.style.top = (y > 60 ? y - 44 : y + 20) + 'px'
    request()
  }
  canvas.onpointerup = (e) => {
    pointers.delete(e.pointerId)
    if (!moved) {
      const hit = nearest(...pos(e))
      if (hit) select(hit.id)
    }
  }
  canvas.onpointercancel = (e) => pointers.delete(e.pointerId)
  canvas.onpointerleave = clear
  $('#fit').onclick = reset
  $('#plus').onclick = () => zoom(1.65)
  $('#minus').onclick = () => zoom(1 / 1.65)
  function button(parent, label, action) {
    const b = document.createElement('button')
    b.textContent = label
    b.type = 'button'
    b.onclick = action
    $(parent).append(b)
    return b
  }
  for (const [k, name] of Object.entries(levels)) {
    const b = button('nav', name, () => {
      select(ids[k])
      reset()
    })
    b.dataset.layer = k
  }
  const dirs = { N: 'S', S: 'N', E: 'W', W: 'E' }
  const details = $('#items'),
    q = $('#query'),
    results = $('#results')
  function select(id, history = true) {
    const r = entries[id]
    if (!r) return
    clear()
    current = r
    ids[r.layer] = r.id
    results.hidden = true
    q.value = ''
    q.blur()
    if (layer !== r.layer) {
      layer = r.layer
      visible = entries.filter((k) => k.layer === layer)
      for (const b of document.querySelectorAll('nav button'))
        b.setAttribute('aria-pressed', b.dataset.layer === layer)
      reset()
    }
    if (px(r.x) < 24 || px(r.x) > W - 24 || py(r.z) < 80 || py(r.z) > H - 54) {
      cx = r.x
      cz = r.z
    }
    set('#number', 'Room ' + pad(id) + ' / ' + pad(entries.length - 1))
    set('#title', r.title)
    set('#location', [r.spot, r.site].filter(Boolean).join('   ·   '))
    set('#note', r.note)
    set('#source', r.description)
    set('#record', 'Original room text · ' + r.message)
    const label = pad(id) + ' · ' + r.title
    $('#view').src = imageData[id]
    $('#view').alt = 'In-game view of ' + label
    $('#prev').disabled = id === 0
    $('#next').disabled = id === entries.length - 1
    const extra = []
    set('#exits', '')
    for (const d of ['N', 'E', 'S', 'W']) {
      const dest = r.exits[d] ?? r.streets.find((s) => s.d === d)?.id
      if (dest === undefined) continue
      const n = entries[dest]
      const b = button('#exits', pad(dest), () => select(dest)),
        mark = document.createElement('b')
      mark.textContent = d
      b.prepend(mark)
      b.title = n.title
      if (id === 299 && d === 'E') extra.push('E opens with the wall')
      else if (id === dest) extra.push(d + ' loops back')
      else if (n.layer !== r.layer) extra.push(d + ' changes level')
      else if (n.exits[dirs[d]] !== id && id !== 304) extra.push(d + ' is one way')
    }
    if (id === 351) extra.push('Exit changes with the dock')
    if (!$('#exits').children.length) extra.push('No compass exit')
    set('#extra', extra.join(' · '))
    details.hidden = !r.details.length && !r.voice
    details.open = false
    set(
      '#items summary',
      r.voice ? 'Objects and the statue’s verse' : 'Original objects · ' + r.details.length,
    )
    set('#items div', '')
    for (const v of [...r.details, ...(r.voice ? [{ name: 'Verse', text: r.voice }] : [])]) {
      const line = document.createElement('p'),
        name = document.createElement('b')
      name.textContent = (v.id != null ? pad(v.id) + ' · ' : '') + v.name
      line.append(name)
      if (v.text) line.append(document.createTextNode('\n' + v.text))
      $('#items div').append(line)
    }
    $('#room').scrollTop = 0
    if (history && location.hash !== '#' + id) window.history.pushState(null, '', '#' + id)
    request()
  }
  const box = $('#lightbox')
  $('#hero').onclick = () => {
    $('#wide').src = $('#view').src
    $('#wide').alt = $('#view').alt
    set('#readout', $('#view').alt)
    box.showModal()
  }
  $('#lightbox button').onclick = () => box.close()
  box.onclick = (e) => {
    if (e.target === box) box.close()
  }
  $('#prev').onclick = () => select(current.id - 1)
  $('#next').onclick = () => select(current.id + 1)
  function find() {
    const query = q.value.trim().toLowerCase()
    results.textContent = ''
    if (!query) {
      results.hidden = true
      return
    }
    const found = entries.filter((r) =>
      /^\d+$/.test(query)
        ? r.id === +query
        : [r.title, r.message, r.site, r.spot, r.cue, ...r.details.map((d) => d.name)]
            .join(' ')
            .toLowerCase()
            .includes(query),
    )
    for (const r of found) {
      const b = button('#results', r.title, () => select(r.id)),
        n = document.createElement('span')
      n.textContent = pad(r.id)
      n.className = 'mono'
      b.prepend(n)
    }
    if (!found.length) set('#results', 'No matches')
    results.hidden = false
    results.scrollTop = 0
  }
  q.oninput = q.onfocus = find
  $('#search').onsubmit = (e) => {
    e.preventDefault()
    results.querySelector('button')?.click()
  }
  document.onpointerdown = (e) => {
    if (!$('#search').contains(e.target)) results.hidden = true
  }
  document.onkeydown = (e) => {
    if (box.open || e.altKey || e.metaKey || e.ctrlKey) return
    if (e.key === 'Escape') {
      results.hidden = true
      q.blur()
      return
    }
    if (e.target === q) {
      if (e.key === 'ArrowDown') results.querySelector('button')?.focus()
      return
    }
    if (e.key === '/') {
      e.preventDefault()
      q.focus()
      return
    }
    if (e.key === 'ArrowRight') select(current.id + 1)
    if (e.key === 'ArrowLeft') select(current.id - 1)
  }
  function load() {
    const n = Number(location.hash.slice(1))
    select(location.hash && entries[n] ? n : 1, false)
  }
  window.onhashchange = load
  new ResizeObserver(resize).observe(canvas)
  resize()
  load()
  document.fonts.ready.then(request)
}
