/**
 * about-field-hold.js — press and hold to steer the About field with a finger.
 *
 * THE ONE EXCEPTION. The house rule is that /about never blocks native scroll
 * (checks/house-rules.js). This file is on that check's allow list, and it is
 * kept small so the exception stays narrow:
 *
 *   - It only acts after a finger has rested STILL on the field for `delay`
 *     ms. Any movement past `slop` before then, and the gesture is left
 *     entirely to the browser: a swipe up or down scrolls the page exactly as
 *     it always does, on to Selected work.
 *   - Once held, it blocks scrolling for that one touch only, until the
 *     finger lifts, and hands the finger's movement to the field.
 *   - It never touches the wheel, and never acts with more than one finger,
 *     so pinch-zoom is untouched.
 *
 * A browser decides whether a touch scrolls on the first movement, so there
 * is no other way to turn a resting finger into a drag: touch-action is fixed
 * when the finger lands, and pointer events cannot stop a scroll.
 */
export function attachHold(el, { delay, slop, canStart, onStart, onMove, onEnd, signal }) {
  let timer = 0
  let held = false
  let id = null
  let sx = 0, sy = 0, lx = 0, ly = 0

  const mine = (list) => {
    for (const t of list) if (t.identifier === id) return t
    return null
  }
  const wait = () => { clearTimeout(timer); timer = 0 }
  const finish = (fling, at) => {
    wait()
    id = null
    if (!held) return
    held = false
    onEnd(fling, at)
  }

  el.addEventListener('touchstart', (e) => {
    // A second finger is a pinch, or a mistake: let it be.
    if (e.touches.length !== 1) { finish(false, e.timeStamp); return }
    if (!canStart()) return
    const t = e.changedTouches[0]
    id = t.identifier
    sx = lx = t.clientX
    sy = ly = t.clientY
    wait()
    timer = setTimeout(() => {
      timer = 0
      held = true
      onStart(lx, ly)
    }, delay)
  }, { passive: true, signal })

  el.addEventListener('touchmove', (e) => {
    const t = mine(e.changedTouches)
    if (!t) return
    lx = t.clientX
    ly = t.clientY
    // Moved before the hold: it is a scroll or a swipe, not ours.
    if (timer && Math.hypot(lx - sx, ly - sy) > slop) { wait(); id = null; return }
    if (!held) return
    if (e.cancelable) e.preventDefault()
    onMove(lx, ly, e.timeStamp)
  }, { passive: false, signal })

  el.addEventListener('touchend', (e) => { if (mine(e.changedTouches)) finish(true, e.timeStamp) }, { passive: true, signal })
  el.addEventListener('touchcancel', (e) => { if (mine(e.changedTouches)) finish(false, e.timeStamp) }, { passive: true, signal })

  // A long press would otherwise open the image menu (save, share) on Android.
  el.addEventListener('contextmenu', (e) => { if (held || timer) e.preventDefault() }, { signal })
}
