/* ─────────────────────────────────────────────────────────
 * ENTRY — the concept arrives as a frame that grows out of the collage column.
 *
 * Same storyboard as the old iframe embed, driven only by native scroll position:
 *   the landing's top travels 80vh → 0 below the viewport top; over that distance the frame widens from the
 *   collage column to the full viewport, grows from 80vh to 100vh tall, and the landing fades in inside it
 *   (smoothstep). At 0 the clip comes off and the page keeps scrolling: one document, so there is no gesture
 *   to hand over and no lock.
 * The landing is always laid out at full width and only clipped, so it never reflows on the way in.
 * Reduced motion: CSS shows it plainly, and this script does nothing.
 * ───────────────────────────────────────────────────────── */

const ENTRY = {
  distance: 0.8,     // viewport fraction the landing's top travels while the frame grows
  framedHeight: 0.8, // starting frame height, as a viewport fraction
}

const entry = document.getElementById('coffee-entry')
const landing = document.getElementById('coffee-landing')
const origin = document.querySelector('[data-coffee-frame-origin]')
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')

if (entry && landing && origin) {
  let pending = 0

  function render() {
    pending = 0
    if (reduced.matches) { entry.dataset.entry = 'open'; return }

    const box = landing.getBoundingClientRect()
    const from = origin.getBoundingClientRect()
    const vh = window.innerHeight
    const vw = document.documentElement.clientWidth

    const raw = Math.min(1, Math.max(0, 1 - box.top / (vh * ENTRY.distance)))
    const p = raw * raw * (3 - 2 * raw)
    if (p >= 0.999) { entry.dataset.entry = 'open'; return }
    entry.dataset.entry = p > 0 ? 'growing' : 'framed'

    // Frame rectangle in viewport x, anchored to the landing's top edge.
    const left = from.left * (1 - p)
    const width = from.width + (vw - from.width) * p
    const height = Math.min(box.height, vh * (ENTRY.framedHeight + (1 - ENTRY.framedHeight) * p))

    const s = entry.style
    s.setProperty('--entry-left', `${left - box.left}px`)
    s.setProperty('--entry-width', `${width}px`)
    s.setProperty('--entry-height', `${height}px`)
    s.setProperty('--entry-inset-left', `${Math.max(0, left - box.left)}px`)
    s.setProperty('--entry-inset-right', `${Math.max(0, box.right - (left + width))}px`)
    s.setProperty('--entry-inset-bottom', `${Math.max(0, box.height - height)}px`)
    s.setProperty('--entry-opacity', String(p))
  }

  const request = () => { if (!pending) pending = requestAnimationFrame(render) }
  window.addEventListener('scroll', request, { passive: true })
  window.addEventListener('resize', request, { passive: true })
  reduced.addEventListener('change', request)
  // The landing mounts and grows after this runs; keep the frame honest as its height settles.
  new ResizeObserver(request).observe(landing)
  render()
}
