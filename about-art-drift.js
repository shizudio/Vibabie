/**
 * about-art-drift.js — the Artworks rail as an endless carousel.
 *
 * Entry: when the section reaches the middle of the screen (the same line the
 * other sections arrive on, see about-reveal.js) the rail starts from still
 * and rolls up to one slow, constant speed it keeps. The drift never ends: about-art.js
 * appends a second copy of the paintings, and when the first copy has fully
 * passed, the scroll position jumps back by exactly one set — the two frames
 * are identical, so the loop has no seam.
 *
 * The owner earlier ruled out a carousel driven by page scroll. This is not
 * that: page scroll never moves the rail. It moves on its own clock, and the
 * visitor always wins —
 *   - the drift keeps going under the mouse and while the page is scrolled
 *     past with a finger on the rail — on desktop and phones alike;
 *   - a sideways swipe or trackpad gesture takes the rail: the drift eases to
 *     a stop and resumes a couple of seconds after they let go;
 *   - the hover glide (about-art-wheel.js) adds to the drift, and the drift
 *     carries on from wherever it leaves the rail;
 *   - a card with keyboard focus holds the rail still;
 *   - off screen, tab hidden, or the lightbox open: nothing runs.
 * Reduced motion: never starts, and about-art.js adds no copies.
 *
 * Everything is passive. Nothing here can block a scroll.
 */

// 60px/s is exactly one pixel a frame at 60Hz and half a pixel at 120Hz.
// Phones scroll in whole pixels, so speeds that are not an even share of a
// pixel per frame step irregularly (1, 0, 1, 1, 0...) and read as jerky;
// 60 (like 30 before it) falls evenly on both.
const CRUISE = 60        // px/s, the endless roll
const START_TAU = 0.9    // s, the gentle roll-up on arrival
const EASE_TAU = 0.35    // s, easing to a stop and back up when paused
const RESUME_MS = 2200   // quiet time after a touch or swipe before resuming

export const driftEnabled = () =>
  !window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function initArtDrift(rail) {
  window.__aboutArtDrift?.destroy()
  if (!rail || !driftEnabled()) return

  const first = rail.querySelector('.about-art-card:not([data-loop-copy])')
  const firstCopy = rail.querySelector('.about-art-card[data-loop-copy]')
  if (!first || !firstCopy) return

  const ac = new AbortController()
  const on = { signal: ac.signal, passive: true }
  const lightbox = () => document.getElementById('art-lightbox')?.classList.contains('open')

  let setW = 0
  const measure = () => { setW = firstCopy.offsetLeft - first.offsetLeft }
  measure()
  // Card widths follow their images, so the set's width settles as they load.
  rail.addEventListener('load', measure, { capture: true, signal: ac.signal })
  window.addEventListener('resize', measure, on)

  rail.classList.add('is-drifting')

  let inView = false
  let started = false
  let touching = false
  let touchedAt = 0
  let quietUntil = 0
  let v = 0
  let pos = rail.scrollLeft
  let written = pos
  let raf = 0
  let last = 0

  const hold = () => { quietUntil = performance.now() + RESUME_MS }

  // A finger on the rail is not a reason to stop: most of the time it is the
  // page being scrolled past. Only a finger that actually moves the rail
  // sideways (checked in tick) holds the drift.
  rail.addEventListener('touchstart', () => { touching = true; touchedAt = performance.now() }, on)
  rail.addEventListener('touchend', () => { touching = false; touchedAt = performance.now() }, on)
  rail.addEventListener('touchcancel', () => { touching = false }, on)
  // A sideways trackpad swipe is the visitor taking the rail.
  rail.addEventListener('wheel', (e) => { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) hold() }, on)

  const tick = (now) => {
    raf = 0
    if (!inView || document.hidden || !rail.isConnected) { last = 0; return }
    const dt = last ? Math.min(0.064, (now - last) / 1000) : 1 / 60
    last = now

    // Someone else moved the rail: carry on from where they left it. A swipe
    // (finger down, or its momentum just after) also gets a quiet moment so
    // the drift does not fight it; the mouse hover glide does not, so the
    // drift keeps going underneath it.
    if (Math.abs(rail.scrollLeft - written) > 2) {
      pos = rail.scrollLeft
      if (touching || now - touchedAt < 1200) hold()
    }

    // Keyboard focus on a card holds it still so it can be read and opened.
    const paused = !!rail.querySelector(':focus-visible') || lightbox() || now < quietUntil
    const target = paused ? 0 : CRUISE
    // Arrival rolls up slowly from still; a pause eases out and back in.
    const tau = paused ? EASE_TAU : START_TAU
    v += (target - v) * (1 - Math.exp(-dt / tau))
    if (paused && v < 0.5) v = 0

    if (v > 0) {
      pos += v * dt
      // Only loop while the visitor is not touching it — a jump mid-swipe
      // would cancel their momentum.
      if (!paused && setW > 0 && pos >= setW) pos -= setW
      rail.scrollLeft = pos
      written = rail.scrollLeft
    }
    raf = requestAnimationFrame(tick)
  }

  const run = () => { if (!raf) raf = requestAnimationFrame(tick) }

  const io = new IntersectionObserver((entries) => {
    inView = entries[entries.length - 1].isIntersecting
    if (inView && !started) {
      started = true
      pos = rail.scrollLeft
      written = pos
      v = 0
    }
    if (inView) run()
  }, { rootMargin: '0px 0px -45% 0px', threshold: 0 })
  io.observe(rail)

  document.addEventListener('visibilitychange', () => { if (!document.hidden) run() }, on)

  window.__aboutArtDrift = {
    destroy() {
      ac.abort()
      io.disconnect()
      cancelAnimationFrame(raf)
      rail.classList.remove('is-drifting')
    },
  }
}
