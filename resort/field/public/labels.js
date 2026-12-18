// Anchor each label to the 3D object. Only remeasure UI after a change,
// never read layout between writes while the camera moves.
const container = document.querySelector('#tags')
const sizes = new WeakMap()
const controls =
  'header,#pass,#aside,#context,#notice,#radio,#prompt,#transcript,#pack,#stick,#rose,#boarding'
let stale = true,
  reserved = []
const invalidate = () => {
  stale = true
}
const observer = new ResizeObserver(invalidate)
for (const node of document.querySelectorAll(controls)) observer.observe(node)
window.addEventListener('resize', invalidate)
const gap = 5
const avoid = (x, y, b, d, r) =>
  x + b + gap > r.left && x < r.right + gap && y + d + gap > r.top && y < r.bottom + gap
function footprint(el) {
  const balloon = el.querySelector('b')
  const key = el.className + el.dataset.edge + el.textContent + innerWidth
  let box = sizes.get(el)
  if (!box || box.key !== key) {
    const w = el.offsetWidth,
      h = el.offsetHeight
    const extra = balloon ? balloon.offsetHeight + 8 : 0
    box = { key, w, h, extra, bw: balloon?.offsetWidth ?? 0, balloon }
    sizes.set(el, box)
  }
  return box
}
export function anchor(el, x, y, depth) {
  el.pinX = x
  el.pinY = y
  el.pinZ = depth
}
export function placeLabels(w, h, vision, subjects = []) {
  if (!container?.children.length) return
  if (stale) {
    reserved = [...document.querySelectorAll(controls)]
      .map((el) => el.getBoundingClientRect())
      .filter((b) => b.width && b.height)
    stale = false
  }
  const taken = reserved.slice()
  if (vision) taken.push(vision)
  const list = []
  for (const el of container.children) {
    if (el.hidden) continue
    const box = footprint(el)
    const kind = el.classList.contains('subtitle')
      ? -1
      : box.balloon
        ? 0
        : el.classList.contains('site')
          ? 1
          : el.classList.contains('tag')
            ? el.classList.contains('afar')
              ? 4
              : 2
            : 3
    list.push({ el, box, kind })
  }
  list.sort((a, b) => a.kind - b.kind || a.el.pinZ - b.el.pinZ)
  for (const {
    el,
    box: { w: size, h: tall, bw, extra, balloon },
    kind,
  } of list) {
    const edge = el.dataset.edge
    const x = edge
      ? edge === 'left'
        ? 11
        : w - 11 - size
      : Math.min(w - size - 7, Math.max(7, el.pinX - size / 2))
    const bx = Math.max(7, Math.min(w - bw - 7, x + (size - bw) / 2))
    const y = Math.round(el.pinY - (edge ? tall * 0.5 : tall))
    let top = y,
      found = false
    const valid = () =>
      top - extra >= 6 &&
      top + tall < h - 6 &&
      (kind < 0 || !subjects.some((r) => avoid(x, top, size, tall, r))) &&
      !taken.some((r) => avoid(x, top, size, tall, r) || (balloon && avoid(bx, top - extra, bw, extra, r)))
    // Prefer a short leader over covering another name, the compass or a clue.
    const rise = kind === -1 ? h * 0.34 : kind === 0 ? 124 : kind <= 2 ? 90 : 65
    for (let delta = 0; delta <= rise; delta += 5) {
      top = y - delta
      if (valid()) {
        found = true
        break
      }
      if (delta > 0 && delta <= 15) {
        top = y + delta
        if (valid()) {
          found = true
          break
        }
      }
    }
    if (!found) {
      const down = kind === -1 ? h * 0.53 : kind === 0 ? 104 : kind === 1 ? 82 : 34
      for (let delta = 5; delta <= down; delta += 5) {
        top = y + delta
        if (valid()) {
          found = true
          break
        }
      }
    }
    const hide = !found
    if ((el.style.visibility === 'hidden') !== hide) el.style.visibility = hide ? 'hidden' : ''
    if (hide) continue
    taken.push({ left: x, right: x + size, top, bottom: top + tall })
    if (balloon) {
      balloon.style.left = Math.round(bx - x) + 'px'
      taken.push({ left: bx, right: bx + bw, top: top - extra, bottom: top })
    }
    const left = edge ? (edge === 'left' ? x : x + size) : x + size / 2
    el.labelBase = top + tall
    el.style.left = Math.round(left) + 'px'
    el.style.top = Math.round(top + (edge ? tall / 2 : tall)) + 'px'
    el.style.setProperty('--lead', Math.max(0, edge ? 0 : y - top) + 'px')
  }
}
