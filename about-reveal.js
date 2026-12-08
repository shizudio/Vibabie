/**
 * about-reveal.js — the sections after the hero arrive as they scroll in.
 *
 * Every [data-reveal] element starts a little low, transparent and out of
 * focus, and settles when it first comes into view: the same focus pull the
 * hero's field makes, so the page reads as one motion from top to bottom.
 * Elements that arrive together are staggered in the order they appear.
 *
 * One shot, and never tied to scroll position: once revealed, an element is
 * handed back to its own styles (the attribute is removed), so hover effects
 * and the Artworks rail's transforms are untouched. Tiles that scripts add
 * later (Selected work, Artworks) are picked up as they are inserted.
 *
 * Reduced motion, or no IntersectionObserver: nothing is hidden at all.
 */

const DURATION = 900   // ms; keep in step with about.css
const STAGGER = 80     // ms between elements that arrive together
const STAGGER_MAX = 6  // so a long row never waits more than ~half a second

window.__aboutReveal?.disconnect()

if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('has-reveal')

  const settle = (el, delay) => {
    el.style.setProperty('--reveal-delay', `${delay}ms`)
    el.classList.add('is-revealed')
    setTimeout(() => {
      el.removeAttribute('data-reveal')
      el.classList.remove('is-revealed')
      el.style.removeProperty('--reveal-delay')
    }, DURATION + delay + 60)
  }

  const onArrive = (obs) => (entries) => {
    const arriving = entries
      .filter((e) => e.isIntersecting)
      // Reading order: by row (tops within 16px count as one row), then left
      // to right, so a heading leads the link that sits beside it.
      .sort((a, b) => {
        const dy = a.boundingClientRect.top - b.boundingClientRect.top
        return Math.abs(dy) > 16 ? dy : a.boundingClientRect.left - b.boundingClientRect.left
      })
    arriving.forEach((e, i) => {
      obs().unobserve(e.target)
      settle(e.target, Math.min(i, STAGGER_MAX) * STAGGER)
    })
  }

  // Sections wait until they are about halfway up the screen, so each one
  // arrives in front of the reader rather than off at the bottom edge. The
  // band reaches far above the viewport so a jump past a section (End key,
  // an anchor link) still counts it as arrived instead of leaving it hidden.
  const mid = new IntersectionObserver(onArrive(() => mid), { rootMargin: '100000px 0px -45% 0px', threshold: 0 })
  // The footer is the last thing on the page and can never scroll up to the
  // middle, so it arrives as soon as it shows.
  const edge = new IntersectionObserver(onArrive(() => edge), { rootMargin: '0px', threshold: 0.15 })
  const observe = (el) => (el.closest('footer') ? edge : mid).observe(el)

  const watch = (root) => {
    if (root.matches?.('[data-reveal]')) observe(root)
    root.querySelectorAll?.('[data-reveal]').forEach(observe)
  }
  watch(document)

  const mo = new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) if (n.nodeType === 1) watch(n)
  })
  mo.observe(document.querySelector('main') || document.body, { childList: true, subtree: true })
  const footer = document.querySelector('footer')
  if (footer) watch(footer)

  window.__aboutReveal = { disconnect() { mid.disconnect(); edge.disconnect(); mo.disconnect() } }
}
