// Feedback follows the server's event, even if the panel or slot DOM
// is rebuilt by a subsequent room/pack snapshot on the same turn.
const quiet = matchMedia('(prefers-reduced-motion:reduce)')
const running = new WeakMap()
export function respond(m, self) {
  if (!self) return
  const own = m.id === self,
    recv = m.target === self
  if (!own && !recv && !m.site) return
  const glow = m.bad ? '#ff815a' : '#94ffe3'
  const play = (node, frames, duration, delay = 0) => {
    if (!node?.animate) return
    running.get(node)?.cancel()
    const anim = node.animate(frames, { duration, delay, easing: 'ease-out' })
    running.set(node, anim)
  }
  const wink = (node, time = 0, color = glow) => {
    play(
      node,
      [
        { filter: 'brightness(1)' },
        { filter: 'brightness(1.22) drop-shadow(0 0 8px ' + color + ')', offset: 0.27 },
        { filter: 'brightness(1)' },
      ],
      490,
      time,
    )
  }
  const v = m.what
  if (m.site && document.querySelector('dialog[open][data-subject=site]')) {
    const find = (s) => document.querySelector('#panel ' + s)
    if (v === 'wheel' && !quiet.matches) {
      play(find('.wheel span'), [{ transform: 'rotate(-720deg)' }, { transform: 'rotate(0deg)' }], 1625, 232)
    } else if (m.tone) {
      const el = find('.spectrum [data-arg$=" ' + m.tone + '"] i')
      if (el) wink(el, 70, getComputedStyle(el).getPropertyValue('--ink').trim() || glow)
    } else if (v === 'switch') {
      const el = find('.switch-key i, #panel .lever i, #panel .lift .dest')
      if (!quiet.matches && el?.closest('.switch-key')) {
        play(
          el,
          [
            { transform: 'scale(1)' },
            { transform: 'scale(.81) translateY(4px)', filter: 'brightness(1.45)' },
            { transform: 'scale(1)' },
          ],
          340,
          285,
        )
      } else wink(el, 293)
    } else if (v === 'dance') wink(find('.pulse-pad'))
    else if (v === 'answer') wink(find('.waveform'))
    else if (v === 'slap') wink(find('[data-arg=slap]'))
  }
  if (!own && !recv) return
  const slot = (k, wait, last = false) => {
    if (!Number.isInteger(k)) return
    const pack = document.querySelectorAll('#pack [data-item="' + k + '"]')
    const el = pack[last ? pack.length - 1 : 0]
    if (el) wink(el, wait)
  }
  if (recv && (v === 'give' || v === 'throw')) slot(m.k, 646, true)
  if (!own) return
  if (v === 'combine' && !m.bad) slot(m.out, 738)
  else if (v === 'take') slot(m.k, 511, true)
  else if (v === 'split' || v === 'shuffle' || v === 'combine') m.pair?.forEach((k) => slot(k, 610))
  else if (m.out != null && m.i == null) slot(m.out, 622)
  else if (v === 'press' || v === 'kick' || v === 'read' || v === 'think' || v === 'aim') slot(m.k, 326)
}

// Measure before inventory() compacts the pack. Outline the old position,
// leaving its new occupant both visible and usable. Keep the name and
// thumbnail in the same layout as the action prompt so they can't collide.
export function lostSlots(losses, catalog, thumbnail) {
  const pack = document.querySelector('#pack')
  const intro = document.querySelector('#intro')
  const frames = losses.map(({ slot }) => pack.children[slot]?.getBoundingClientRect())
  const colors = { steam: '#adf7ff', beam: '#cfff86', wongum: '#ddbdff', cloak: '#ffdc86' }
  for (const [i, { slot, k, cause }] of losses.entries()) {
    const b = frames[i]
    if (!b?.width || !catalog[k]) continue
    const ring = document.createElement('div')
    ring.className = 'slot-flash'
    ring.style.cssText = `color:${colors[cause]};left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`
    document.body.append(ring)
    const tag = document.createElement('div')
    tag.className = 'slot-loss'
    tag.dataset.effect = cause
    tag.dataset.slot = slot + 1
    tag.style.color = colors[cause]
    tag.setAttribute('aria-hidden', 'true')
    const pic = new Image()
    pic.alt = ''
    pic.src = thumbnail(k)
    const number = document.createElement('b')
    number.textContent = slot + 1
    const label = document.createElement('span')
    label.textContent = catalog[k].name
    tag.append(pic, number, label)
    intro.before(tag)
    const ms = 2390 + (losses.length - 1) * 430
    if (!quiet.matches) {
      ring.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.15)', opacity: 0 }], {
        duration: 644,
        fill: 'forwards',
        easing: 'ease-out',
      })
      pic.animate(
        [
          { transform: 'scale(1.12)', offset: 0.29 },
          {
            transform:
              cause === 'steam'
                ? 'translateY(-38%) scale(1.12)'
                : cause === 'wongum'
                  ? 'rotate(58deg) scale(.06)'
                  : cause === 'beam'
                    ? 'scaleY(.06)'
                    : 'scale(1.24)',
            filter: 'brightness(2.1) blur(2px)',
            opacity: 0,
          },
        ],
        { duration: ms * 0.74, fill: 'forwards', easing: 'ease-in' },
      )
    }
    tag.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.07 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }],
      { duration: ms, fill: 'forwards' },
    )
    setTimeout(() => ring.remove(), 700)
    setTimeout(() => tag.remove(), ms + 60)
  }
}
