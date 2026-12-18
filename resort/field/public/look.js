// A left drag orbits the camera without changing the guest's course.
// Right drag and two-button walking turn the guest toward the view.
let clickToWalk = localStorage.meridianClickWalk === 'true'
const inverted = {
  X: localStorage.meridianInvertX === 'true',
  Y: localStorage.meridianInvertY === 'true',
}
export function mouseOptions() {
  const option = (axis, label) =>
    '<label><input type="checkbox" id="invert' +
    axis +
    '"' +
    (inverted[axis] ? ' checked' : '') +
    '>Invert ' +
    label +
    '</label>'
  return (
    '<fieldset class="mouse-options"><legend>Mouse look</legend>' +
    option('X', 'horizontal') +
    option('Y', 'vertical') +
    '<label><input type="checkbox" id="clickWalk"' +
    (clickToWalk ? ' checked' : '') +
    '>Click paths to walk</label>' +
    '<p>Left-drag to look without steering. While stopped, look, release, then press W to walk that way. Right-drag to turn. Hold both buttons to walk and steer.</p></fieldset>'
  )
}
export function bindMouseOptions(panel) {
  const paths = panel.querySelector('#clickWalk')
  if (paths)
    paths.onchange = () => {
      clickToWalk = paths.checked
      localStorage.meridianClickWalk = String(clickToWalk)
    }
  for (const axis of ['X', 'Y']) {
    const checkbox = panel.querySelector('#invert' + axis)
    if (checkbox)
      checkbox.onchange = () => {
        inverted[axis] = checkbox.checked
        localStorage['meridianInvert' + axis] = String(checkbox.checked)
      }
  }
}

export function lookControls({ canvas, tags, S, pick, select, toast, start, turn }) {
  let drag,
    returning = false,
    blockClick = false
  const looking = () => !!(drag?.mouse && drag.changed && !drag.right)
  function face(dx = 0) {
    // Take over at the current view, including a partially returned orbit.
    S.heading = S.yaw + dx
    S.orbit = 0
    returning = false
    turn('face')
  }
  // A new walk starts toward a parked view. Holding a key through a
  // glance or changing keys as the camera eases back keeps the old course.
  function takeView() {
    if (S.orbit && !looking() && !returning) face()
  }
  function follow(dt, moving) {
    if (!S.orbit || looking() || (!moving && !returning)) return
    // Once moving, ease back along the shorter arc. Keyboard movement
    // continues to use the same heading throughout the return.
    const delta = Math.atan2(Math.sin(S.orbit), Math.cos(S.orbit))
    returning = Math.abs(delta) > 0.002
    S.orbit = returning
      ? delta - Math.sign(delta) * Math.min(Math.abs(delta) * (1 - Math.exp(-dt * 10)), dt * 5.8)
      : 0
  }
  // Pointer events only send down/up for the FIRST press and LAST release.
  // Listen for button-mask changes even when the mouse is held stationary.
  function buttons(e) {
    if (!drag?.mouse) return
    drag.right = !!(e.buttons & 2)
    const forward = (e.buttons & 3) === 3
    if (forward && !drag.forward) {
      drag.changed = true
      drag.chord = true
      face()
      blockClick = true
    }
    drag.forward = forward
  }
  function press(e) {
    if (e.pointerType === 'mouse') blockClick = false
    const label = e.target.closest('#tags button')
    if (
      (label && e.pointerType !== 'mouse') ||
      drag ||
      !S.room ||
      !S.id ||
      (e.button !== 0 && e.button !== 2)
    )
      return
    start()
    const grab = label || canvas
    drag = {
      mouse: e.pointerType === 'mouse',
      grab,
      label,
      hit:
        !label && e.button === 0
          ? pick(e.clientX, e.clientY, S.room, e.pointerType !== 'mouse' || clickToWalk)
          : null,
      floor: S.room.items.join(),
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      token: S.token,
    }
    grab.setPointerCapture(e.pointerId)
    buttons(e)
  }
  function move(e) {
    if (!drag && e.pointerType === 'mouse' && e.target === canvas)
      canvas.style.cursor = pick(e.clientX, e.clientY, S.room, clickToWalk) ? 'pointer' : 'grab'
    if (e.pointerId !== drag?.id) return
    if (drag.mouse && !e.buttons) return reset()
    buttons(e)
    if (!drag.changed && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 6) return
    drag.changed = true
    if (drag.mouse) blockClick = true
    if (drag.x === e.clientX && drag.y === e.clientY) return
    const factor = e.pointerType === 'touch' ? -0.0068 : drag.mouse ? 0.004 : -0.004
    const dx = (e.clientX - drag.x) * factor * (drag.mouse && inverted.X ? -1 : 1)
    if (looking()) {
      returning = false
      S.orbit += dx
      turn('look')
    } else if (drag.mouse) {
      face(dx)
    } else {
      S.heading = S.yaw + dx
      S.orbit = 0
      turn('touch')
    }
    const dy = (e.clientY - drag.y) * factor * 0.73 * (drag.mouse && inverted.Y ? -1 : 1)
    S.pitch = Math.min(0.73, Math.max(-0.251, S.pitch + dy))
    drag.x = e.clientX
    drag.y = e.clientY
  }
  function release(e) {
    if (drag?.id !== e.pointerId) return
    const held = drag
    drag = null
    if (e.button !== 0 || held.label || held.changed || held.token !== S.token) return
    if (held.hit?.kind === 'take' && held.floor !== S.room.items.join())
      return toast('The objects moved. Choose again.')
    if (held.hit) select(held.hit)
  }
  function reset() {
    const held = drag
    drag = null
    if (held?.grab.hasPointerCapture(held.id)) held.grab.releasePointerCapture(held.id)
  }
  for (const surface of [canvas, tags]) {
    surface.addEventListener('contextmenu', (e) => e.preventDefault())
    surface.addEventListener('pointerdown', press)
    surface.addEventListener('pointermove', move)
    surface.addEventListener('pointerup', release)
    surface.addEventListener('pointercancel', (e) => {
      if (e.pointerId === drag?.id) reset()
    })
    surface.addEventListener('lostpointercapture', (e) => {
      if (e.pointerId !== drag?.id) return
      // Chromium can release capture after the FIRST mouse button comes
      // up. The remaining button still owns this drag until its release.
      if (drag.chord && (e.buttons === 1 || e.buttons === 2) && drag.grab.isConnected) {
        drag.grab.setPointerCapture(e.pointerId)
        if (drag.grab.hasPointerCapture(e.pointerId)) return
      }
      reset()
    })
  }
  window.addEventListener('mousedown', buttons, true)
  window.addEventListener('mouseup', buttons, true)
  tags.addEventListener(
    'click',
    (e) => {
      if (blockClick && e.detail && e.pointerType !== 'touch') {
        blockClick = false
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    },
    true,
  )
  // Selection is complete on pointerup. A synthesized click would otherwise
  // hit a newly opened sheet at the original touch coordinates.
  canvas.addEventListener(
    'touchend',
    (e) => {
      if (e.cancelable) e.preventDefault()
    },
    { passive: false },
  )
  canvas.onwheel = (e) => {
    S.zoom = Math.min(8, Math.max(3.3, S.zoom + e.deltaY * 0.0052))
  }
  return {
    reset,
    takeView,
    follow,
    get looking() {
      return looking()
    },
    get forward() {
      return !!drag?.forward
    },
    get steering() {
      return !!drag?.changed
    },
  }
}
