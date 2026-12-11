import { getLightbox } from './about-lightbox.js'
import { attachHold } from './about-field-hold.js'
import { morphOpen } from './lightbox-morph.js'

/**
 * about-field.js — the About hero recedes into a field of artworks.
 *
 * Three modes, picked from the device:
 *
 * STEER (fine pointer, hover, no reduced motion, 768px and up)
 *   #heroStage is taller than the screen and .hero-stage-pin sticks. Scroll
 *   progress shrinks the intro (portrait, headline, details, buttons as one
 *   group) and fades it, while the field behind it settles from a slight zoom,
 *   so it reads as pulling back into a larger room. The mapping is direct, so
 *   scrolling up replays it backwards. Once the reveal is complete the pointer
 *   steers the camera: near an edge the view drifts that way, the centre is a
 *   dead zone. The field wraps in both directions, so steering never runs
 *   out: past the last work the first ones come round again. Works near the
 *   pointer lean towards it, as if magnetised.
 *
 * COMPACT (touch, or a mouse on a narrow window; no reduced motion)
 *   The same pin, for exactly COMPACT.scrollVh screens of scroll. The landing
 *   fades away, the field takes its place, then zooms out so more works fit on
 *   the screen, and the stage releases into Selected work. No steering: on a
 *   touch screen every vertical gesture belongs to the page.
 *
 * STATIC (reduced motion)
 *   The intro as it always was, then every work in a plain grid in flow.
 *
 * The page scroll is never touched. There is no wheel or touch listener in
 * this file; the wheel and the finger always scroll the document.
 *
 * Soft-nav safe: router.js re-runs this module on each arrival at /about, so
 * every listener hangs off one AbortController that the next run aborts.
 */

// ── TUNING ────────────────────────────────────────────────────────────────
// Everything a designer would want to nudge is here.
export const TUNE = {
  // Scroll, in viewport heights.
  revealVh: 1.0,        // scroll that takes the intro to the full field
  holdVh: 0.6,
  // Leaving: scrolling on towards Selected work zooms the field out further
  // as it goes. Measured in screens scrolled from the top of the stage; the
  // pin starts to scroll away at revealVh + holdVh (1.6) and is fully
  // feathered out by 2.2.
  exitFrom: 1.2,
  exitTo: 2.2,
  exitScale: 0.6,       // how far it shrinks by the end, on top of the reveal          // revealVh + holdVh must match COMPACT.scrollVh and the
                        // 260vh reserved for the stage in about.css          // pinned scroll after the reveal before the stage releases

  // The intro group. Progress runs 0 → 1 across revealVh.
  introScaleTo: 0.55,   // smallest size of the intro group
  introScaleEnd: 0.6,   // progress at which it reaches that size
  introFadeStart: 0.3,  // progress where it starts to fade
  introFadeEnd: 0.58,   // ... and is gone. Keep this at or before handoff: steering
                        // starts there, and no trace of the intro may remain over the field.
  handoff: 0.6,         // progress where the intro goes inert and the field takes focus

  // The field.
  fieldFadeStart: 0.04, // first works appear while the intro is still large
  fieldFadeEnd: 0.5,
  fieldScaleFrom: 1.3,  // the field settles from this zoom to 1
  // Focus pull: the intro goes out of focus as it recedes, and the field
  // comes into focus as it arrives. px of blur at the strongest; 0 turns
  // either off. The field is sharp from fieldSharpAt on.
  //
  // The field's blur is OFF on purpose. Its view holds every moving tile, so
  // a filter there is re-rendered across the whole screen on every frame of
  // the zoom — that was the scroll lag. The intro's blur is cheap: its content
  // is still, and the radius moves in whole-px steps (setBlur), so the GPU
  // reuses the blurred picture while only its transform changes.
  blurIntro: 10,
  blurField: 0,
  fieldSharpAt: 0.58,

  // Steering. Pointer position is normalised per axis: 0 at centre, 1 at edge.
  steerFrom: 0.6,       // progress at which steering switches on (with handoff: mid zoom-out is fine)
  deadZone: 0.42,       // inside this, no motion (0.42 = the middle 42% of each half)
  maxSpeed: 1100,       // px per second at the very edge (diagonals are capped too)
  hoverDamp: 0.3,       // speed multiplier while the pointer is over a work
  startTau: 0.16,       // seconds; how gently motion builds
  stopTau: 0.08,        // seconds; how quickly it settles when the pointer returns
  endless: true,        // the field wraps on desktop; false restores soft edges (softZone, margin)
  softZone: 0.3,        // with endless off: fraction of the viewport over which speed fades at the field's edge
  margin: 0.1,          // with endless off: empty paper allowed beyond the outermost works, in viewports
  keyStep: 0.32,        // arrow-key pan, in viewports
  cueHideAfter: 1.2,    // seconds of steering before the cue fades
}

// Micro motion on every work: a slow idle drift, and (with a mouse) a pull
// towards the pointer when it comes near.
export const MOTION = {
  drift: 3,             // px; how far each work wanders on its own
  driftSpeed: 0.32,     // radians per second; lower is lazier
  magnetReach: 170,     // px beyond a work's own half-size where the pull starts
  magnetPull: 0.2,      // share of the distance to the pointer a work leans across
  magnetMax: 26,        // px; the furthest a work is ever pulled
  follow: 0.5,
  // Depth parallax: near (large) works travel faster than the field, far
  // (small) ones slower, measured from the middle of the screen, so a work
  // in the middle sits exactly where the layout put it. 0 turns it off;
  // above about 0.4 near works start to crowd their neighbours.
  parallax: 0.28,          // seconds; how slowly a work catches up with its target (the "drag")
}

// Mobile and narrow windows.
export const COMPACT = {
  scrollVh: 2.0,        // the whole sequence, landing to release, in screens of scroll.
                        // 1 + this is reserved as 300vh in about.css: change both
  unitDiv: 48,          // one layout unit is viewport width / this (bigger works than desktop)
  // The landing holds still for the first stretch of scroll, so a thumb can
  // settle on it before anything moves, then leaves over a long, even fade:
  // gone after 0.64 of a screen (it was 0.32, which read as leaving at once).
  introFadeStart: 0.1,  // the landing starts to go here...
  introFadeEnd: 0.32,   // ...and is gone by here
  introRise: 48,        // px it lifts as it fades
  blurIntro: 8,         // focus pull, as TUNE.blurIntro / blurField; lighter on
  blurField: 0,         // phones, where blur costs more (off: see TUNE.blurField)
  fieldSharpAt: 0.3,    // the field is in focus from here
  handoff: 0.29,
  fieldFadeStart: 0.2,
  fieldFadeEnd: 0.38,
  zoomStart: 0.3,       // the field starts zooming out here...
  zoomEnd: 0.72,        // ...and holds its smallest size from here to the release,
                        // which leaves a stretch of scroll to swipe around in
  scaleFrom: 1,
  exitFrom: 1.65,       // as TUNE.exitFrom: screens scrolled from the stage's top
  exitTo: 2.6,
  exitScale: 0.74,      // past about 0.9 a tall phone sees beyond one copy of the
                        // endless field and works appear at the edges; allowed here,
                        // as the field is already on its way out
  scaleTo: 0.52,        // final zoom: roughly twice as many works across the screen.
                        // Keep it at or above 0.5, or a tall phone sees past one copy
                        // of the endless field and works pop in at the edges.
  drift: 0,             // px of idle drift; off on phones, where it costs frames
  parallax: 0.2,        // as MOTION.parallax, a touch less on the small screen
  dragFrom: 8,          // px a finger moves sideways before it counts as a drag
  holdMs: 350,          // ms a finger rests still before it holds the field (and
                        // can then steer in any direction, up and down included)
  holdSlop: 8,          // px a finger may wander and still count as resting
  flingTau: 0.32,       // seconds; how long a flick keeps the field gliding
  flingMax: 4000,       // px/s cap on a flick
  cue: 'Hold, or swipe sideways, to explore',
}

// ── LAYOUT ────────────────────────────────────────────────────────────────
// The field is a jittered grid in layout units. On desktop one unit is 1% of
// a 1440x900 viewport's width, scaled to the current viewport, so the
// composition holds its proportions on any screen.
export const LAYOUT = {
  seed: 11,
  // The grid is also the wrap period on desktop: one copy of it is
  // cols x cellW wide. Keep it nearly full so the seam is not a gap.
  cols: 9,
  rows: 7,
  cellW: 30,            // smaller cells = tighter field; tiles keep their size
  cellH: 26,
  tile: 19,             // side of a square supporting work; others keep the same area
  // Sizes, for depth: small works read as far away, large ones as near.
  // Each tier is [share of the works, smallest scale, largest scale]. The
  // shares should add up to 1. Wider spreads read as deeper space.
  depth: [
    [0.22, 0.58, 0.74],   // far
    [0.53, 0.84, 1.08],   // middle
    [0.25, 1.22, 1.5],    // near
  ],
  gutter: 3,            // minimum clear space kept inside each cell
  // Where the camera starts, in cells (fractional, so 4.5 is the middle of
  // column 4). Everything below is placed relative to this point.
  home: [4.5, 3.5],
  // Kept empty around home, in units: where the intro sits while it recedes,
  // so no work is ever under the headline.
  clear: [40, 26],
  // The two anchors: manifest id, centre offset from home in units, and size
  // against a supporting work. They flank the clear space.
  anchors: [
    { id: '18', dx: -32, dy: 9, scale: 1.42 },  // green piano
    { id: '22', dx: 33, dy: -6, scale: 1.45 },  // exploding dahlia
  ],
  // Cells left empty on purpose, [col, row]. Leftover cells (more cells than
  // works) are spread through the field by placeWorks, one per spot, never
  // in a clump, so this can stay empty.
  empty: [],
}

// The phone layout: no hole for the intro (it fades rather than shrinks), and
// the anchors stacked in the narrow column instead of side by side.
export const LAYOUT_COMPACT = {
  ...LAYOUT,
  // Taller than wide, so one copy of the endless field is taller than what a
  // phone sees at the final zoom (see COMPACT.scaleTo). 63 cells for 59
  // works: the field is full, with a few single gaps for air.
  cols: 7,
  rows: 9,
  home: [3.5, 4.5],
  cellW: 27,            // tighter than desktop: a phone shows far fewer works at once
  cellH: 27,
  gutter: 3,
  clear: [0, 0],
  // Centred on cells (a whole cell above and below home), so each anchor
  // takes one cell instead of straddling four.
  anchors: [
    { id: '18', dx: 0, dy: -27, scale: 1.3 },
    { id: '22', dx: 0, dy: 27, scale: 1.2 },
  ],
}

const STEER_QUERY = '(hover: hover) and (pointer: fine) and (min-width: 768px)'
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const lerp = (a, b, t) => a + (b - a) * t
const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1)
const smooth = (t) => t * t * (3 - 2 * t)

function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Keep works from touching. Near (large) works are bigger than their cells,
 * so neighbours are pushed apart, a little at a time and half each, until
 * every pair keeps at least a gutter between them. Anchors never move. The
 * field repeats, so a work at one edge is measured against the works at the
 * opposite edge too. Whatever still touches after that is shrunk to fit.
 */
function space(placed, L, clearBox) {
  const PW = L.cols * L.cellW
  const PH = L.rows * L.cellH
  const g = L.gutter
  // The clear space under the intro is a fixed obstacle for every work
  // except the late ones that are meant to sit in it.
  const fixed = clearBox ? [{ ...clearBox, anchor: true, clear: true }] : []
  const overlap = (a, b) => {
    let dx = b.x + b.w / 2 - (a.x + a.w / 2)
    let dy = b.y + b.h / 2 - (a.y + a.h / 2)
    dx -= Math.round(dx / PW) * PW
    dy -= Math.round(dy / PH) * PH
    return { dx, dy, ox: (a.w + b.w) / 2 + g - Math.abs(dx), oy: (a.h + b.h) / 2 + g - Math.abs(dy) }
  }
  const pairs = function* () {
    const all = [...placed, ...fixed]
    for (let i = 0; i < all.length; i++) {
      for (let j = i + 1; j < all.length; j++) {
        const a = all[i], b = all[j]
        if (a.anchor && b.anchor) continue
        if ((a.clear && b.late) || (b.clear && a.late)) continue
        yield [a, b]
      }
    }
  }
  for (let it = 0; it < 60; it++) {
    let moved = false
    for (const [a, b] of pairs()) {
      const { dx, dy, ox, oy } = overlap(a, b)
      if (ox <= 0 || oy <= 0) continue
      moved = true
      // Who gives way: a fixed one never, otherwise both, half each.
      const ka = a.anchor ? 0 : b.anchor ? 1 : 0.5
      const step = 0.6
      if (ox < oy) {
        const sx = Math.sign(dx) || 1
        a.x -= sx * ox * ka * step
        b.x += sx * ox * (1 - ka) * step
      } else {
        const sy = Math.sign(dy) || 1
        a.y -= sy * oy * ka * step
        b.y += sy * oy * (1 - ka) * step
      }
    }
    if (!moved) return
  }
  for (let it = 0; it < 30; it++) {
    let shrunk = false
    for (const [a, b] of pairs()) {
      const { ox, oy } = overlap(a, b)
      if (ox <= 0 || oy <= 0) continue
      const v = a.anchor ? b : b.anchor ? a : a.w * a.h > b.w * b.h ? a : b
      const cx = v.x + v.w / 2, cy = v.y + v.h / 2
      v.w *= 0.95; v.h *= 0.95
      v.x = cx - v.w / 2; v.y = cy - v.h / 2
      shrunk = true
    }
    if (!shrunk) return
  }
}

/** Place every work in layout units. Pure, so it is easy to reason about. */
export function placeWorks(works, L = LAYOUT) {
  const rand = rng(L.seed)
  const byId = new Map(works.map((w) => [w.id, w]))
  const taken = new Set(L.empty.map(([c, r]) => `${c},${r}`))
  const placed = []

  const sizeFor = (w, scale) => {
    const a = w.w / w.h
    const area = (L.tile * scale) ** 2
    return { tw: Math.sqrt(area * a), th: Math.sqrt(area / a) }
  }

  // A scale from the depth tiers: pick a tier by its share, then a size in it.
  const depthScale = () => {
    let r = rand()
    for (const [share, lo, hi] of L.depth) {
      if (r < share) return lerp(lo, hi, rand())
      r -= share
    }
    const [, lo, hi] = L.depth[L.depth.length - 1]
    return lerp(lo, hi, rand())
  }

  const hx = L.home[0] * L.cellW
  const hy = L.home[1] * L.cellH
  const blocks = []
  const clearBox = L.clear[0] > 0 && L.clear[1] > 0
    ? { x: hx - L.clear[0] / 2, y: hy - L.clear[1] / 2, w: L.clear[0], h: L.clear[1] }
    : null

  for (const an of L.anchors) {
    const w = byId.get(an.id)
    if (!w) continue
    const { tw, th } = sizeFor(w, an.scale)
    const box = { x: hx + an.dx - tw / 2, y: hy + an.dy - th / 2, w: tw, h: th }
    blocks.push(box)
    placed.push({ work: w, ...box, anchor: true })
  }

  // Any cell the clear space or an anchor reaches well into is not used. A
  // slight spill (an anchor a little wider than its cell) does not cost the
  // neighbour its cell: the neighbour's work is nudged clear instead, below.
  const spill = L.gutter * 2
  const hit = (b, c, r) =>
    Math.min(b.x + b.w, (c + 1) * L.cellW) - Math.max(b.x, c * L.cellW) > spill &&
    Math.min(b.y + b.h, (r + 1) * L.cellH) - Math.max(b.y, r * L.cellH) > spill
  // Cells under the clear space get works that arrive late: they stay
  // hidden while the intro is over them and fade in as it leaves, so the
  // middle of the field is never a hole once steering starts.
  const late = []
  for (let r = 0; r < L.rows; r++) {
    for (let c = 0; c < L.cols; c++) {
      if (blocks.some((b) => hit(b, c, r))) taken.add(`${c},${r}`)
      else if (clearBox && hit(clearBox, c, r) && !taken.has(`${c},${r}`)) late.push(`${c},${r}`)
    }
  }
  for (const k of late) taken.add(k)

  const anchorIds = new Set(L.anchors.map((a) => a.id))
  const rest = works.filter((w) => !anchorIds.has(w.id))
  // Seeded shuffle, so a series (eight oil pastels) is spread across the field
  // instead of sitting in a row.
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[rest[i], rest[j]] = [rest[j], rest[i]]
  }

  // More cells than works leaves some empty. The field repeats endlessly, so
  // there is no outside to push them to: the outer ring is the seam, and
  // gaps gathered there read as one big hole. Instead they are spread out,
  // each one away from any other gap (wrapping round the seam), so the
  // field reads as evenly full with a little air.
  const free = []
  for (let r = 0; r < L.rows; r++) {
    for (let c = 0; c < L.cols; c++) {
      if (!taken.has(`${c},${r}`)) free.push([c, r])
    }
  }
  for (let i = free.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[free[i], free[j]] = [free[j], free[i]]
  }
  const gaps = new Set([...taken].filter((k) => !late.includes(k)))
  const nearGap = (c, r) => {
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const k = `${(c + dc + L.cols) % L.cols},${(r + dr + L.rows) % L.rows}`
        if ((dc || dr) && gaps.has(k)) return true
      }
    }
    return false
  }
  let spare = free.length + late.length - (works.length - placed.length)
  for (const pass of [true, false]) {
    for (const [c, r] of free) {
      if (spare <= 0) break
      const k = `${c},${r}`
      if (gaps.has(k) || (pass && nearGap(c, r))) continue
      gaps.add(k)
      spare--
    }
  }
  const cells = [
    ...late.map((k) => k.split(',').map(Number)),
    ...free.filter(([c, r]) => !gaps.has(`${c},${r}`)),
  ]

  rest.forEach((w, i) => {
    const cell = cells[i]
    if (!cell) return
    const [c, r] = cell
    const { tw, th } = sizeFor(w, depthScale())
    const jx = Math.max(0, (L.cellW - tw - L.gutter) / 2)
    const jy = Math.max(0, (L.cellH - th - L.gutter) / 2)
    let cx = (c + 0.5) * L.cellW + (rand() * 2 - 1) * jx
    let cy = (r + 0.5) * L.cellH + (rand() * 2 - 1) * jy
    // Nudge clear of an anchor that spills into this cell, along whichever
    // axis needs the smaller move.
    for (const b of blocks) {
      const ox = Math.min(cx + tw / 2, b.x + b.w) - Math.max(cx - tw / 2, b.x) + L.gutter
      const oy = Math.min(cy + th / 2, b.y + b.h) - Math.max(cy - th / 2, b.y) + L.gutter
      if (ox <= L.gutter || oy <= L.gutter) continue
      if (ox < oy) cx += cx < b.x + b.w / 2 ? -ox : ox
      else cy += cy < b.y + b.h / 2 ? -oy : oy
    }
    placed.push({ work: w, x: cx - tw / 2, y: cy - th / 2, w: tw, h: th, anchor: false, late: i < late.length })
  })

  space(placed, L, clearBox)

  return placed
}

// ── RUNTIME ───────────────────────────────────────────────────────────────

const stage = document.getElementById('heroStage')
if (stage) {
  window.__aboutField?.abort()
  const ac = new AbortController()
  window.__aboutField = ac
  init(stage, ac.signal)
}

async function init(stage, signal) {
  const pin = stage.querySelector('.hero-stage-pin')
  const field = document.getElementById('heroField')
  const layer = document.getElementById('heroFieldLayer')
  const introWrap = document.getElementById('heroStageIntro')
  const staticGrid = document.getElementById('heroStatic')
  const allBtn = document.getElementById('heroFieldAll')
  const dialog = document.getElementById('heroAll')
  const dialogGrid = document.getElementById('heroAllGrid')
  const dialogClose = document.getElementById('heroAllClose')
  // In compact mode the group fades piece by piece, because the mobile action
  // bar inside it is position: fixed and must stay put and usable.
  const introParts = [...introWrap.querySelectorAll('.portrait-frame, .about-deck')]
  const steerMQ = window.matchMedia(STEER_QUERY)
  const reducedMQ = window.matchMedia(REDUCED_QUERY)
  const on = (el, type, fn, opts = {}) => el?.addEventListener(type, fn, { ...opts, signal })

  let works = []
  try {
    const res = await fetch('about-field-manifest.json')
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    works = (await res.json()).works || []
  } catch (err) {
    console.warn('about-field: manifest unavailable', err)
  }
  if (signal.aborted || !stage.isConnected) return
  if (!works.length) { stage.classList.add('is-empty'); return }

  const tiles = new Map() // work id -> field tile
  let placed = []
  let lateTiles = []   // works under the intro, which fade in as it leaves

  // ── shared opener ──
  const openWork = (work, img, trigger) => {
    const open = getLightbox()
    if (!open) return
    morphOpen(img, () => open(work.full, work.title, trigger))
  }

  const makeImg = (work) => {
    const img = document.createElement('img')
    img.src = work.src
    // Phones take the 480px tile. `sizes` is set per tile once it has a size.
    if (work.sm) {
      img.srcset = `${work.sm} 480w, ${work.src} 960w`
      img.sizes = '(min-width: 768px) 240px, 45vw'
    }
    img.alt = work.title
    img.width = work.w
    img.height = work.h
    img.loading = 'lazy'
    img.decoding = 'async'
    img.draggable = false
    return img
  }

  // ── field tiles, one per work, positioned per mode ──
  works.forEach((work, i) => {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'hero-work'
    b.tabIndex = -1
    b.setAttribute('aria-label', `View ${work.title}`)
    const img = makeImg(work)
    b.appendChild(img)
    on(b, 'click', () => openWork(work, img, b))
    layer.appendChild(b)
    // Each work drifts on its own phase and pace, so the field never moves in step.
    b.__m = { ox: 0, oy: 0, ph: i * 2.399, sp: 0.75 + ((i * 7) % 10) / 20 }
    tiles.set(work.id, b)
  })

  // ── grids (static flow, and the View all dialog) ──
  const fillGrid = (grid, inDialog) => {
    if (grid.childElementCount) return
    const frag = document.createDocumentFragment()
    for (const w of works) {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'hero-grid-work'
      b.setAttribute('aria-label', `View ${w.title}`)
      const img = makeImg(w)
      img.style.aspectRatio = `${w.w} / ${w.h}`
      b.appendChild(img)
      on(b, 'click', () => {
        if (!inDialog) return openWork(w, img, b)
        // From the dialog: close it, bring the work to the middle of the
        // field, and open it from there so closing the viewer lands on it.
        dialog.close()
        const p = placed.find((q) => q.work.id === w.id)
        if (p) jumpTo(p)
        const tile = tiles.get(w.id)
        openWork(w, tile.querySelector('img'), tile)
      })
      frag.appendChild(b)
    }
    grid.appendChild(frag)
  }

  // ── state ──
  let mode = 'static'      // 'steer' | 'compact' | 'static'
  let vw = 0, vh = 0, u = 1
  let bounds = { x0: 0, x1: 0, y0: 0, y1: 0 }
  const period = { x: 0, y: 0 } // wrap period in layer px; 0 = no wrap
  const cam = { x: 0, y: 0 }
  const home = { x: 0, y: 0 }
  let progress = 0
  let revealScale = 1
  let fieldOn = false      // field visible at all, so micro motion is worth running
  let active = false       // steering allowed right now
  let pointerIn = false
  let overWork = false
  let overUi = false
  const ptr = { x: 0, y: 0 }  // pointer, px
  const pn = { x: 0, y: 0 }   // pointer, normalised -1..1
  const vel = { x: 0, y: 0 }
  let tween = null
  let steeredFor = 0
  let raf = 0
  let last = 0
  let camMoved = false

  const pinned = () => mode !== 'static'

  const measure = () => {
    vw = document.documentElement.clientWidth
    vh = window.innerHeight
    const L = mode === 'compact' ? LAYOUT_COMPACT : LAYOUT
    u = mode === 'compact' ? vw / COMPACT.unitDiv : Math.min(vw / 100, vh / 62.5)
    placed = placeWorks(works, L)
    lateTiles = []
    const used = new Set()
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity
    for (const p of placed) {
      p.el = tiles.get(p.work.id)
      used.add(p.el)
      p.el.classList.toggle('is-anchor', p.anchor)
      // Its size against a standard work: below 1 is far, above 1 is near.
      p.depth = Math.sqrt(p.w * p.h) / L.tile
      // Near works pass over far ones if parallax ever brings them together.
      p.el.style.zIndex = String(Math.round(p.depth * 10))
      p.el.style.opacity = ''
      p.el.__lo = undefined
      if (p.late) lateTiles.push(p.el)
      p.el.hidden = false
      const s = p.el.style
      s.left = `${p.x * u}px`
      s.top = `${p.y * u}px`
      s.width = `${p.w * u}px`
      s.height = `${p.h * u}px`
      const img = p.el.firstElementChild
      if (img?.srcset) img.sizes = `${Math.ceil(p.w * u)}px`
      x0 = Math.min(x0, p.x * u); x1 = Math.max(x1, (p.x + p.w) * u)
      y0 = Math.min(y0, p.y * u); y1 = Math.max(y1, (p.y + p.h) * u)
    }
    // A layout with fewer cells than works leaves some out rather than overlapping.
    for (const el of tiles.values()) if (!used.has(el)) el.hidden = true
    const mx = TUNE.margin * vw
    const my = TUNE.margin * vh
    // The camera is the field point at the viewport centre; it may go as far
    // as shows `margin` of paper beyond the outermost work, no further.
    bounds = { x0: x0 - mx + vw / 2, x1: x1 + mx - vw / 2, y0: y0 - my + vh / 2, y1: y1 + my - vh / 2 }
    if (bounds.x0 > bounds.x1) bounds.x0 = bounds.x1 = (x0 + x1) / 2
    if (bounds.y0 > bounds.y1) bounds.y0 = bounds.y1 = (y0 + y1) / 2
    const wraps = TUNE.endless
    period.x = wraps ? L.cols * L.cellW * u : 0
    period.y = wraps ? L.rows * L.cellH * u : 0
    if (wraps) bounds = { x0: -Infinity, x1: Infinity, y0: -Infinity, y1: Infinity }
    home.x = L.home[0] * L.cellW * u
    home.y = L.home[1] * L.cellH * u
    const scroll = mode === 'compact' ? COMPACT.scrollVh : TUNE.revealVh + TUNE.holdVh
    stage.style.height = `${Math.round(vh * (1 + scroll))}px`
  }

  const applyCamera = () => {
    const s = revealScale
    layer.style.transform = `translate3d(${(vw / 2 - s * cam.x).toFixed(2)}px, ${(vh / 2 - s * cam.y).toFixed(2)}px, 0) scale(${s.toFixed(4)})`
  }

  const setInteractive = (handed) => {
    if (stage.classList.contains('is-handed') === handed && field.inert === !handed) return
    const scope = mode === 'compact' ? introParts : [introWrap]
    if (handed && scope.some((el) => el.contains(document.activeElement))) document.activeElement.blur()
    for (const el of scope) el.inert = handed
    field.inert = !handed
    stage.classList.toggle('is-handed', handed)
  }

  // Blur, written only when it changes, and removed entirely at 0 so a
  // settled page carries no filter at all.
  const view = field.querySelector('.hero-field-view')
  const setBlur = (el, px) => {
    // Whole px only: every new radius re-renders the blur, so the radius
    // steps about ten times across the transition instead of every frame.
    const r = Math.round(px)
    const v = r < 1 ? '' : `blur(${r}px)`
    if (el.__b === v) return
    el.__b = v
    el.style.filter = v
  }

  // How far into leaving, 0..1, eased: the field zooms out by this as the
  // page scrolls on past it. Reversible, like everything here.
  const exitOf = (r, T) => smooth(ramp(-r.top / vh, T.exitFrom, T.exitTo))

  // ── reveal: scroll progress → styles ──
  const reveal = () => {
    const r = stage.getBoundingClientRect()
    const pr = pin.getBoundingClientRect()
    const visible = (Math.min(vh, pr.bottom) - Math.max(0, pr.top)) / vh

    // How far the pinned stage has scrolled away. The field's lower edge
    // fades longer as it leaves, so it dissolves into the page instead of
    // ending on a line.
    const release = clamp((vh - pr.bottom) / (vh * 0.6), 0, 1)
    // Custom properties on the stage restyle everything inside it, all the
    // works included, so they are only written when they change.
    setVar('--release', release.toFixed(3))

    if (mode === 'compact') {
      progress = clamp(-r.top / (vh * COMPACT.scrollVh), 0, 1)
      const p = progress
      const o = 1 - smooth(ramp(p, COMPACT.introFadeStart, COMPACT.introFadeEnd))
      // Written straight onto the two pieces as opacity and translate, which
      // the compositor animates without repainting. .is-moved lifts the
      // entrance animation that would otherwise hold their opacity.
      if (p > 0) stage.classList.add('is-moved')
      if (stage.classList.contains('is-moved')) {
        const ov = o.toFixed(3)
        const tv = `0 ${(-COMPACT.introRise * (1 - o)).toFixed(1)}px`
        for (const el of introParts) {
          if (el.__o !== ov) { el.__o = ov; el.style.opacity = ov }
          if (el.__t !== tv) { el.__t = tv; el.style.translate = tv }
        }
      }
      if (stage.classList.contains('is-moved')) {
        for (const el of introParts) setBlur(el, o > 0 ? COMPACT.blurIntro * (1 - o) : 0)
      }
      const fo = smooth(ramp(p, COMPACT.fieldFadeStart, COMPACT.fieldFadeEnd))
      setBlur(view, fo > 0 ? COMPACT.blurField * (1 - smooth(ramp(p, COMPACT.fieldFadeStart, COMPACT.fieldSharpAt))) : 0)
      const fov = fo.toFixed(3)
      if (field.style.opacity !== fov) field.style.opacity = fov
      revealScale = lerp(COMPACT.scaleFrom, COMPACT.scaleTo, smooth(ramp(p, COMPACT.zoomStart, COMPACT.zoomEnd)))
      revealScale *= lerp(1, COMPACT.exitScale, exitOf(r, COMPACT))
      applyCamera()
      setInteractive(p >= COMPACT.handoff)
      fieldOn = fo > 0.01 && visible > 0
      kick()
      return
    }

    progress = clamp(-r.top / (vh * TUNE.revealVh), 0, 1)
    const p = progress

    const s = lerp(1, TUNE.introScaleTo, smooth(ramp(p, 0, TUNE.introScaleEnd)))
    const fadeEnd = Math.min(TUNE.introFadeEnd, TUNE.handoff)
    const o = 1 - smooth(ramp(p, Math.min(TUNE.introFadeStart, fadeEnd - 0.01), fadeEnd))
    // Only written when changed: an unchanged write still restyles.
    const iv = s === 1 ? '' : `scale(${s.toFixed(4)})`
    if (introWrap.style.transform !== iv) introWrap.style.transform = iv
    const io = o === 1 ? '' : o.toFixed(3)
    if (introWrap.style.opacity !== io) introWrap.style.opacity = io
    // Out of focus as it shrinks away; fully blurred by the time it is gone.
    // No filter while a layer is invisible: blur is not free.
    setBlur(introWrap, o > 0 ? TUNE.blurIntro * smooth(ramp(p, 0.08, fadeEnd)) : 0)

    const fo = smooth(ramp(p, TUNE.fieldFadeStart, TUNE.fieldFadeEnd))
    // The field arrives soft and pulls into focus.
    setBlur(view, fo > 0 ? TUNE.blurField * (1 - smooth(ramp(p, TUNE.fieldFadeStart, TUNE.fieldSharpAt))) : 0)
    const exit = exitOf(r, TUNE)
    revealScale = lerp(TUNE.fieldScaleFrom, 1, smooth(p)) * lerp(1, TUNE.exitScale, exit)
    const fov = fo.toFixed(3)
    if (field.style.opacity !== fov) field.style.opacity = fov
    const lo = smooth(ramp(p, TUNE.introFadeEnd - 0.08, TUNE.handoff + 0.06)).toFixed(3)
    for (const el of lateTiles) if (el.__lo !== lo) { el.__lo = lo; el.style.opacity = lo }
    applyCamera()

    // One of the two is interactive at any moment, never both.
    setInteractive(p >= TUNE.handoff)

    // Steering only with the reveal done and the field mostly on screen.
    fieldOn = fo > 0.01 && visible > 0
    // ...and not once it is well on its way out.
    setActive(p >= TUNE.steerFrom && visible > 0.6 && exit < 0.35)
    kick()
  }

  const varCache = {}
  const setVar = (name, v) => {
    if (varCache[name] === v) return
    varCache[name] = v
    stage.style.setProperty(name, v)
  }

  const blocked = () =>
    dialog.open || document.hidden ||
    document.getElementById('art-lightbox')?.classList.contains('open')

  const setActive = (v) => {
    if (active === v) return
    active = v
    stage.classList.toggle('is-steering', v)
    kick()
  }

  // ── motion loop: runs while the field is on screen ──
  const kick = () => {
    if (!raf && pinned()) { last = performance.now(); raf = requestAnimationFrame(tick) }
  }

  const edgeSpeed = (n) => {
    const d = Math.abs(n)
    if (d <= TUNE.deadZone) return 0
    return Math.sign(n) * smooth(ramp(d, TUNE.deadZone, 1))
  }

  // Outward speed fades over softZone near the bounds; inward is free.
  const soften = (v, pos, lo, hi, span) => {
    const zone = TUNE.softZone * span
    if (v > 0) return v * clamp((hi - pos) / zone, 0, 1)
    if (v < 0) return v * clamp((pos - lo) / zone, 0, 1)
    return v
  }

  // Which copy of a work to show: the one nearest the camera. Returned as a
  // shift in layer px, added to the work's own place in the grid.
  const wrapOf = (p, at = cam) => {
    if (!period.x) return { x: 0, y: 0 }
    const cx = (p.x + p.w / 2) * u
    const cy = (p.y + p.h / 2) * u
    return {
      x: Math.round((at.x - cx) / period.x) * period.x,
      y: Math.round((at.y - cy) / period.y) * period.y,
    }
  }
  // A work's centre in layer px, in the copy nearest the camera.
  const centreOf = (p, at = cam) => {
    const w = wrapOf(p, at)
    return { x: (p.x + p.w / 2) * u + w.x, y: (p.y + p.h / 2) * u + w.y }
  }

  // Drift and magnetic pull. Offsets are kept in screen px and written with
  // the `translate` property, which composes with nothing else on the tile.
  const microMotion = (now, dt) => {
    const s = revealScale
    const t = now / 1000
    const k = 1 - Math.exp(-dt / MOTION.follow)
    const magnet = mode === 'steer' && pointerIn && !blocked()
    const amp = mode === 'steer' ? MOTION.drift : COMPACT.drift
    const par = mode === 'steer' ? MOTION.parallax : COMPACT.parallax
    const put = (el, m, x, y) => {
      const v = `${x.toFixed(2)}px ${y.toFixed(2)}px`
      if (m.tv !== v) { m.tv = v; el.style.translate = v }
    }
    const ox0 = vw / 2 - s * cam.x
    const oy0 = vh / 2 - s * cam.y
    for (const p of placed) {
      const m = p.el.__m
      const w = p.w * u * s
      const h = p.h * u * s
      const wr = wrapOf(p)
      // Parallax, in layer px: the work's distance from the camera, scaled
      // by how near it is. Bounded, because the nearest copy is never more
      // than half a field away.
      const kp = par * (p.depth - 1)
      const px = (p.x * u + (p.w * u) / 2 + wr.x - cam.x) * kp
      const py = (p.y * u + (p.h * u) / 2 + wr.y - cam.y) * kp
      const cx = ox0 + (p.x * u + (p.w * u) / 2 + wr.x + px) * s
      const cy = oy0 + (p.y * u + (p.h * u) / 2 + wr.y + py) * s
      // Off screen: nothing to see, so only keep its copy current.
      if (cx + w < -100 || cx - w > vw + 100 || cy + h < -100 || cy - h > vh + 100) {
        if (m.wx !== wr.x || m.wy !== wr.y) {
          m.wx = wr.x; m.wy = wr.y
          put(p.el, m, wr.x + px + m.ox / s, wr.y + py + m.oy / s)
        }
        continue
      }
      m.wx = wr.x; m.wy = wr.y

      const a = t * MOTION.driftSpeed * m.sp + m.ph
      let tx = amp * Math.sin(a)
      let ty = amp * Math.cos(a * 0.83 + 1.1)

      if (magnet) {
        const dx = ptr.x - cx
        const dy = ptr.y - cy
        const d = Math.hypot(dx, dy)
        const reach = Math.max(w, h) / 2 + MOTION.magnetReach
        if (d < reach && d > 0.5) {
          const f = smooth(1 - d / reach)
          const pull = Math.min(MOTION.magnetMax, d * MOTION.magnetPull) * f
          tx += (dx / d) * pull
          ty += (dy / d) * pull
        }
      }

      m.ox += (tx - m.ox) * k
      m.oy += (ty - m.oy) * k
      if (Math.abs(m.ox) < 0.01) m.ox = 0
      if (Math.abs(m.oy) < 0.01) m.oy = 0
      put(p.el, m, wr.x + px + m.ox / s, wr.y + py + m.oy / s)
    }
  }

  function tick(now) {
    raf = 0
    if (!stage.isConnected) { window.__aboutField?.abort(); return }
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now

    let tx = 0, ty = 0
    if (active && pointerIn && !overUi && !blocked()) {
      tx = edgeSpeed(pn.x)
      ty = edgeSpeed(pn.y)
      const m = Math.hypot(tx, ty)
      if (m > 1) { tx /= m; ty /= m }
      const k = TUNE.maxSpeed * (overWork ? TUNE.hoverDamp : 1)
      tx *= k; ty *= k
    }
    if (mode === 'compact') {
      // A flick glides on and slows by itself; a finger on the glass holds it.
      if (drag.on) vel.x = vel.y = 0
      const f = Math.exp(-dt / COMPACT.flingTau)
      vel.x *= f; vel.y *= f
      if (Math.hypot(vel.x, vel.y) < 6) vel.x = vel.y = 0
    } else {
      const building = Math.hypot(tx, ty) > Math.hypot(vel.x, vel.y)
      const a = 1 - Math.exp(-dt / (building ? TUNE.startTau : TUNE.stopTau))
      vel.x += (tx - vel.x) * a
      vel.y += (ty - vel.y) * a
      if (Math.abs(vel.x) < 0.5 && tx === 0) vel.x = 0
      if (Math.abs(vel.y) < 0.5 && ty === 0) vel.y = 0
    }

    if (tween) {
      const t = clamp((now - tween.t0) / tween.dur, 0, 1)
      const e = 1 - (1 - t) ** 3
      cam.x = lerp(tween.from.x, tween.to.x, e)
      cam.y = lerp(tween.from.y, tween.to.y, e)
      if (t >= 1) tween = null
      vel.x = vel.y = 0
      camMoved = true
    } else if (vel.x || vel.y) {
      cam.x = clamp(cam.x + soften(vel.x, cam.x, bounds.x0, bounds.x1, vw) * dt, bounds.x0, bounds.x1)
      cam.y = clamp(cam.y + soften(vel.y, cam.y, bounds.y0, bounds.y1, vh) * dt, bounds.y0, bounds.y1)
      steeredFor += dt
      if (steeredFor > TUNE.cueHideAfter) stage.classList.add('is-cued')
      camMoved = true
    } else if (camMoved) {
      camMoved = false
      rove()
    }
    applyCamera()
    microMotion(now, dt)

    // Keep going while the field is on screen and drifting (the drift never
    // quite stops), or while the camera is still settling. With no drift, as
    // on phones, a frame is only drawn when something moved it.
    const drifting = (mode === 'steer' ? MOTION.drift : COMPACT.drift) > 0
    if ((fieldOn && drifting && !document.hidden) || tween || vel.x || vel.y) raf = requestAnimationFrame(tick)
  }

  const glideTo = (x, y, dur = 650) => {
    tween = {
      from: { x: cam.x, y: cam.y },
      to: { x: clamp(x, bounds.x0, bounds.x1), y: clamp(y, bounds.y0, bounds.y1) },
      t0: performance.now(),
      dur,
    }
    kick()
  }
  const jumpTo = (p) => {
    if (mode !== 'steer') return
    const c = centreOf(p)
    cam.x = clamp(c.x, bounds.x0, bounds.x1)
    cam.y = clamp(c.y, bounds.y0, bounds.y1)
    tween = null
    vel.x = vel.y = 0
    applyCamera()
    rove()
  }

  // Roving tabindex: the field is one tab stop, the work nearest the middle.
  let rover = null
  const nearest = () => {
    let best = null, bd = Infinity
    for (const p of placed) {
      const c = centreOf(p)
      const d = Math.hypot(c.x - cam.x, c.y - cam.y)
      if (d < bd) { bd = d; best = p }
    }
    return best
  }
  const rove = () => {
    if (!pinned()) return
    const p = nearest()
    if (!p || p.el === rover) return
    const hadFocus = rover && document.activeElement === rover
    if (rover) { rover.tabIndex = -1; rover.removeAttribute('aria-describedby') }
    rover = p.el
    rover.tabIndex = 0
    // The one tab stop carries the instructions, so they are read when a
    // screen reader lands in the field, not repeated on every work.
    rover.setAttribute('aria-describedby', 'heroFieldHelp')
    if (hadFocus) rover.focus({ preventScroll: true })
  }

  // ── drag (compact) ──
  // The field has touch-action: pan-y, so the browser keeps every gesture
  // that starts vertically: that is the page scrolling on, towards Selected
  // work. A gesture that starts sideways is left to the page, and from then
  // on it moves the field freely, up and down included, until the finger
  // lifts. No touch listeners and nothing prevented: pointer events only.
  const drag = { on: false, held: false, id: null, x: 0, y: 0, sx: 0, sy: 0, t: 0, vx: 0, vy: 0 }
  let swallowClick = false
  on(field, 'pointerdown', (e) => {
    if (mode !== 'compact' || field.inert || e.button > 0) return
    drag.id = e.pointerId
    drag.on = false
    drag.sx = drag.x = e.clientX
    drag.sy = drag.y = e.clientY
    drag.t = e.timeStamp
    drag.vx = drag.vy = 0
    vel.x = vel.y = 0   // a touch catches a gliding field
    tween = null
  })
  on(field, 'pointermove', (e) => {
    if (mode !== 'compact' || e.pointerId !== drag.id || drag.held) return
    if (!drag.on) {
      const dx = e.clientX - drag.sx
      const dy = e.clientY - drag.sy
      // A mouse has no scroll to defer to, so any direction starts a drag.
      const sideways = e.pointerType === 'mouse' ? Math.hypot(dx, dy) : Math.abs(dx)
      if (sideways < COMPACT.dragFrom) return
      drag.on = true
      stage.classList.add('is-dragging', 'is-cued')
      try { field.setPointerCapture(e.pointerId) } catch { /* pointer already gone */ }
    }
    panTo(e.clientX, e.clientY, e.timeStamp)
  }, { passive: true })
  // The field follows the finger, both axes, at the current zoom.
  const panTo = (x, y, at) => {
    const dt = Math.max(1, at - drag.t) / 1000
    const dx = x - drag.x
    const dy = y - drag.y
    const s = revealScale
    cam.x -= dx / s
    cam.y -= dy / s
    // Smoothed finger speed, in field px/s, for the fling.
    drag.vx = 0.7 * (-dx / s / dt) + 0.3 * drag.vx
    drag.vy = 0.7 * (-dy / s / dt) + 0.3 * drag.vy
    drag.x = x
    drag.y = y
    drag.t = at
    applyCamera()
    kick()
  }
  const release = (fling, at) => {
    if (drag.on) {
      swallowClick = true
      setTimeout(() => { swallowClick = false }, 0)
      // A finger that stopped before lifting does not fling.
      if (fling && at - drag.t < 90) {
        const v = Math.hypot(drag.vx, drag.vy)
        const k = v > COMPACT.flingMax ? COMPACT.flingMax / v : 1
        vel.x = drag.vx * k
        vel.y = drag.vy * k
      }
      stage.classList.remove('is-dragging', 'is-holding')
      camMoved = true
      kick()
    }
    drag.on = false
    drag.held = false
    drag.id = null
  }
  const endDrag = (e, fling) => {
    // A held finger is ended by its touch, in about-field-hold.js.
    if (e.pointerId !== drag.id || drag.held) return
    release(fling, e.timeStamp)
  }
  on(field, 'pointerup', (e) => endDrag(e, true))
  on(field, 'pointercancel', (e) => endDrag(e, false))

  // Press and hold: a finger that rests still takes hold of the field and can
  // then steer it any way, up and down included. A quick swipe up or down is
  // still the page scrolling. The scroll blocking this needs is the one
  // exception to the house rule, and lives only in about-field-hold.js.
  attachHold(field, {
    delay: COMPACT.holdMs,
    slop: COMPACT.holdSlop,
    signal,
    canStart: () => mode === 'compact' && !field.inert && !drag.on,
    onStart: (x, y) => {
      drag.on = true
      drag.held = true
      drag.x = x
      drag.y = y
      drag.t = performance.now()
      drag.vx = drag.vy = 0
      vel.x = vel.y = 0
      tween = null
      stage.classList.add('is-holding', 'is-dragging', 'is-cued')
      navigator.vibrate?.(8)
    },
    onMove: (x, y, at) => panTo(x, y, at),
    onEnd: (fling, at) => release(fling, at),
  })
  // The tap that ends a drag is not a click on the work under it.
  on(field, 'click', (e) => { if (swallowClick) { e.stopPropagation(); e.preventDefault() } }, { capture: true })

  // ── pointer (never wheel, never touch) ──
  on(field, 'pointermove', (e) => {
    if (e.pointerType === 'touch') return
    pointerIn = true
    ptr.x = e.clientX
    ptr.y = e.clientY
    pn.x = clamp((e.clientX / vw) * 2 - 1, -1, 1)
    pn.y = clamp((e.clientY / vh) * 2 - 1, -1, 1)
    overWork = !!e.target.closest?.('.hero-work')
    overUi = !!e.target.closest?.('.hero-field-controls')
    kick()
  }, { passive: true })
  on(field, 'pointerleave', () => { pointerIn = false; pn.x = pn.y = 0; kick() })
  on(document, 'visibilitychange', kick)

  // ── controls ──
  // Home, in whichever copy of the field is nearest, so the Home key never
  // travels further than half a field.
  const nearestHome = () => {
    if (!period.x) return home
    return {
      x: home.x + Math.round((cam.x - home.x) / period.x) * period.x,
      y: home.y + Math.round((cam.y - home.y) / period.y) * period.y,
    }
  }
  on(allBtn, 'click', () => { fillGrid(dialogGrid, true); dialog.showModal() })
  on(dialogClose, 'click', () => dialog.close())
  on(dialog, 'click', (e) => { if (e.target === dialog) dialog.close() })
  on(dialog, 'close', kick)

  // Keyboard panning only while focus is inside the field, so arrows and
  // space keep scrolling the page everywhere else.
  on(field, 'keydown', (e) => {
    if (mode !== 'steer') return
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]
    if (k) {
      e.preventDefault()
      const base = tween ? tween.to : cam
      glideTo(base.x + k[0] * TUNE.keyStep * vw, base.y + k[1] * TUNE.keyStep * vh, 380)
    } else if (e.key === 'Home') {
      e.preventDefault()
      const h = nearestHome()
      glideTo(h.x, h.y)
    }
  })
  // A work that takes focus is brought fully into view.
  on(layer, 'focusin', (e) => {
    if (mode !== 'steer') return
    const p = placed.find((q) => q.el === e.target)
    if (!p || tween) return
    const r = p.el.getBoundingClientRect()
    const pad = 48
    if (r.left < pad || r.top < 80 || r.right > vw - pad || r.bottom > vh - 96) { const c = centreOf(p); glideTo(c.x, c.y) }
  })

  // ── mode ──
  // The pointer half of the cue changes with the mode; the keyboard half is
  // shown instead whenever a work in the field has keyboard focus.
  const cue = document.querySelector('.hero-field-cue-pointer')
  const cueSteer = cue?.textContent
  const resetIntro = () => {
    introWrap.style.transform = introWrap.style.opacity = ''
    for (const el of [introWrap, view, ...introParts]) { el.style.filter = ''; el.__b = undefined }
    for (const el of introParts) { el.style.opacity = el.style.translate = ''; el.__o = el.__t = undefined }
    stage.classList.remove('is-moved', 'is-cued')
    for (const k in varCache) delete varCache[k]
    introWrap.inert = false
    for (const el of introParts) el.inert = false
    stage.style.removeProperty('--intro-o')
    stage.style.removeProperty('--intro-y')
    stage.classList.remove('is-handed', 'is-steering')
    active = false
  }

  const setMode = () => {
    const next = reducedMQ.matches ? 'static' : steerMQ.matches ? 'steer' : 'compact'
    if (next !== mode) resetIntro()
    mode = next
    stage.classList.toggle('is-steer', mode === 'steer')
    stage.classList.toggle('is-compact', mode === 'compact')
    stage.classList.toggle('is-pinned', pinned())
    stage.classList.toggle('is-static', mode === 'static')
    if (cue) cue.textContent = mode === 'compact' ? COMPACT.cue : cueSteer
    if (pinned()) {
      measure()
      cam.x = home.x
      cam.y = home.y
      reveal()
      rove()
    } else {
      cancelAnimationFrame(raf); raf = 0
      stage.style.height = ''
      field.inert = true
      field.style.opacity = ''
      layer.style.transform = ''
      fillGrid(staticGrid, false)
    }
  }

  on(steerMQ, 'change', setMode)
  on(reducedMQ, 'change', setMode)
  on(window, 'scroll', () => { if (pinned()) reveal() }, { passive: true })
  let rz = 0
  let lastW = 0
  on(window, 'resize', () => {
    cancelAnimationFrame(rz)
    rz = requestAnimationFrame(() => {
      if (!pinned()) return
      // A phone's toolbar showing and hiding fires resize with only the
      // height changing. Re-measuring then would jump the stage height under
      // the finger, so compact mode only re-lays out when the width changes.
      const w = document.documentElement.clientWidth
      if (mode === 'compact' && w === lastW) return
      lastW = w
      // Keep the same field point in the middle across a resize.
      const fx = cam.x / u, fy = cam.y / u
      measure()
      cam.x = clamp(fx * u, bounds.x0, bounds.x1)
      cam.y = clamp(fy * u, bounds.y0, bounds.y1)
      reveal()
    })
  })
  signal.addEventListener('abort', () => cancelAnimationFrame(raf))

  setMode()
  lastW = document.documentElement.clientWidth
  stage.classList.add('is-ready')
}
