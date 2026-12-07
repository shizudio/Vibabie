import { initLightbox } from './lightbox.js'

/**
 * about-lightbox.js — the one art viewer on /about, shared.
 *
 * The Artworks rail and the hero's artwork field both open #art-lightbox. The
 * overlay can only be initialised once (it binds its own close and key
 * handlers), so whichever module asks first sets it up and the other gets the
 * same open(). The open function is kept on the element, not in module scope,
 * because router.js re-executes these modules on every soft navigation.
 */
export function getLightbox() {
  const overlay = document.getElementById('art-lightbox')
  if (!overlay) return null
  if (!overlay.__lbOpen) {
    overlay.__lbOpen = initLightbox(
      overlay,
      document.getElementById('art-lb-img'),
      document.getElementById('art-lb-caption'),
      document.getElementById('art-lb-close')
    ).open
  }
  return overlay.__lbOpen
}
