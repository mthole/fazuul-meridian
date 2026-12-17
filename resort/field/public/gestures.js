// Pointer Events keep mouse, pen and touch on the same interaction path.
// A drop opens a preview. Nothing is consumed or given during a gesture.
export function directManipulation({ pack, ui, S, pick, toast }) {
  let drag,
    suppress = false
  function clear() {
    if (!drag) return
    drag.target?.classList.remove('receiving')
    drag.source.classList.remove('lifting')
    drag.ghost?.remove()
    drag = null
  }
  function start(e) {
    const source = e.target.closest('button.has')
    if (drag || !source || !e.isPrimary || e.button !== 0) return
    suppress = false
    const i = Array.from(pack.children).indexOf(source)
    drag = {
      source,
      i,
      room: S.room.id,
      token: S.token,
      bag: S.pack.bag.join(','),
      x: e.clientX,
      y: e.clientY,
      pointer: e.pointerId,
    }
    source.setPointerCapture(e.pointerId)
  }
  function move(e) {
    if (!drag || drag.pointer !== e.pointerId) return
    const { clientX: x, clientY: y } = e
    if (!drag.ghost) {
      if (Math.hypot(x - drag.x, y - drag.y) < 7) return
      drag.source.classList.add('lifting')
      const g = (drag.ghost = document.createElement('div'))
      g.id = 'carrying'
      g.dataset.tier = drag.source.dataset.tier
      const caption = (drag.caption = document.createElement('b'))
      g.append(drag.source.querySelector('img').cloneNode(true), caption)
      document.body.append(g)
    }
    const g = drag.ghost
    g.style.left = Math.max(74, Math.min(innerWidth - 74, x)) + 'px'
    g.style.top = Math.max(97, y - 10) + 'px'
    drag.target?.classList.remove('receiving')
    const el = document.elementFromPoint(x, y)
    let to = null,
      target = null,
      description = 'Drag to a slot, guest or device'
    const slot = el?.closest('#pack .has')
    if (slot) {
      const j = Array.from(pack.children).indexOf(slot)
      if (j !== drag.i) {
        to = { kind: 'pair', j }
        target = slot
        description = 'Combine or swap'
      } else description = 'Release to cancel'
    } else if (el?.closest('#tags button,#scene')) {
      const tag = el.closest('#tags button')
      const hit = tag?.handoff || pick(x, y, S.room)
      if (hit?.kind === 'site') {
        to = { kind: 'site' }
        description = 'Use here'
        target = document.querySelector('#tags .site')
      } else if (hit?.kind === 'guest') {
        to = { kind: 'guest', pid: hit.pid }
        target = tag
        description = 'Give or aim'
      } else if (hit?.kind === 'robot') {
        to = { kind: 'robot' }
        description = 'Approach gwirg'
        target = tag
      }
    }
    drag.to = to
    drag.target = target
    target?.classList.add('receiving')
    if (drag.caption.textContent !== description) drag.caption.textContent = description
  }
  function release(e) {
    if (!drag || e.pointerId !== drag.pointer) return
    const d = drag
    if (!d.ghost) {
      clear()
      return
    }
    move(e)
    e.preventDefault()
    suppress = true
    clear()
    if (!d.to) return
    if (d.token !== S.token || d.room !== S.room.id || d.bag !== S.pack.bag.join(','))
      return toast('The scene changed. Choose an object again.')
    if (d.to.kind === 'robot') return ui.open('robot')
    ui.open('useHere', { i: d.i, ...d.to })
  }
  pack.addEventListener('pointerdown', start)
  pack.addEventListener('pointermove', move)
  pack.addEventListener('pointerup', release)
  // Suppress the synthetic click only on a drag. A new tap on a slot
  // should work immediately, including when the preview was cancelled.
  pack.addEventListener(
    'touchend',
    (e) => {
      if ((suppress || drag?.ghost) && e.cancelable) e.preventDefault()
    },
    { passive: false },
  )
  pack.addEventListener('pointercancel', clear)
  pack.addEventListener('lostpointercapture', clear)
  pack.addEventListener(
    'click',
    (e) => {
      if (suppress && e.detail) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    },
    true,
  )
  window.addEventListener('blur', clear)
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') clear()
  })
  return clear
}
