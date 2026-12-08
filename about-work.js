/**
 * about-work.js — "Selected work" strip on the About page.
 *
 * Renders four manifest entries as a 2x2 of 16:9 tiles between the hero and
 * the room. Driven entirely by public/work-manifest-v2.json. Entries with an
 * `about` number are the picks, in that order (1 first); this lets the About
 * page feature different work from the top of the Design page. With none
 * marked, it falls back to the top of the list, which is ordered by standing.
 * Anything unfinished is left out either way. Nothing about the projects is
 * hardcoded here.
 *
 * Soft-nav safe: about.html is in router.js's SOFT_NAV_PAGES, so <main> gets
 * replaced and this module is re-executed (cache-busted) on every arrival. It
 * therefore looks the container up fresh on each run and marks that container
 * before awaiting, so a re-run against an already-populated grid is a no-op.
 */

// Four, so the two-up grid reads as a clean 2x2 with no hole in the second row.
const MAX_TILES = 4

// The hero's fade-up stagger uses --i 0–4. The section head is one row of two
// peers — "Selected work" at 5, the "All work" link at 6 — so the tiles close
// the same wave at 7–10.
const STAGGER_START = 7

function buildTile(project, i) {
  const tile = document.createElement('a')
  tile.className = 'about-work-tile fade-up'
  tile.style.setProperty('--i', STAGGER_START + i)
  tile.dataset.aboutWorkInjected = 'true'
  tile.href = project.href && project.href !== '#' ? project.href : 'work.html'
  tile.setAttribute('aria-label', project.title || 'View project')

  if (project.external) {
    tile.target = '_blank'
    tile.rel = 'noopener noreferrer'
  }

  const thumb = document.createElement('div')
  thumb.className = 'about-work-thumb'

  const img = document.createElement('img')
  img.src = project.src
  img.alt = project.title || ''
  img.loading = 'lazy'
  img.decoding = 'async'
  thumb.appendChild(img)

  // Optional hover teaser (manifest `hoverVideo`): the still stays put and a
  // muted looping clip fades in over it on hover — the same pattern as the
  // hero portrait. Playback only ever starts from a hover, and not at all
  // under prefers-reduced-motion; the still is always the fallback.
  if (project.hoverVideo && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const vid = document.createElement('video')
    vid.className = 'about-work-teaser'
    vid.src = project.hoverVideo
    vid.muted = true
    vid.loop = true
    vid.playsInline = true
    vid.preload = 'metadata'
    thumb.appendChild(vid)

    tile.addEventListener('mouseenter', () => {
      vid.currentTime = 0
      vid.play().catch(() => {})
    })
    tile.addEventListener('mouseleave', () => vid.pause())
  }

  tile.appendChild(thumb)

  return tile
}

async function render() {
  const grid = document.getElementById('aboutWorkGrid')
  if (!grid) return

  // Claim this container synchronously, before any await — a second execution
  // of the module (double script tag, or a fast back/forward) then bails out
  // instead of racing to append a duplicate set of tiles.
  if (grid.dataset.aboutWorkState) return
  grid.dataset.aboutWorkState = 'loading'

  let projects
  try {
    // Same path work.js uses — resolves to /work-manifest-v2.json from any page.
    const resp = await fetch('work-manifest-v2.json')
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    projects = await resp.json()
  } catch (err) {
    // Fail quietly: an empty section beats a broken page.
    console.warn('about-work: manifest unavailable', err)
    grid.dataset.aboutWorkState = 'failed'
    return
  }

  if (!Array.isArray(projects)) {
    grid.dataset.aboutWorkState = 'failed'
    return
  }

  // Nothing unfinished, and nothing without a thumbnail, in a showcase.
  const shown = projects.filter(p => p && p.src && !p.comingSoon)
  const picked = shown
    .filter(p => Number.isFinite(p.about))
    .sort((a, b) => a.about - b.about)
  const featured = (picked.length ? picked : shown).slice(0, MAX_TILES)

  if (!featured.length) {
    grid.dataset.aboutWorkState = 'empty'
    return
  }

  // A soft navigation may have swapped <main> out from under us mid-fetch.
  if (!grid.isConnected) return

  const frag = document.createDocumentFragment()
  featured.forEach((project, i) => frag.appendChild(buildTile(project, i)))
  grid.appendChild(frag)
  grid.dataset.aboutWorkState = 'ready'
}

render()
