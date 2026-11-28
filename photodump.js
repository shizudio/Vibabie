import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import Supercluster from 'supercluster'
import 'maplibre-gl/dist/maplibre-gl.css'
import { loadPhotos } from './photodump-data.js'

const $ = id => document.getElementById(id)
const dateLong = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
const dateShort = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const monthLong = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long', timeZone: 'UTC' })
/* ANIMATION STORYBOARD — first visit only; refresh and zoom never replay it.
 *  ready   data settled + first map tiles ready (2400ms safety fallback)
 *    0ms   paper veil begins its 1200ms dissolve
 *  180ms   framed photo pins emerge
 *  320ms   map controls finish their quieter entrance
 */
const ENTRY = { fallback: 2400 }
const entry = { dataReady: false, tilesReady: false, revealed: false }
function revealMap(force = false) {
  if (entry.revealed || (!force && !(entry.dataReady && entry.tilesReady))) return
  entry.revealed = true
  clearTimeout(entryFallback)
  document.body.classList.add('pd-entered')
}
const entryFallback = setTimeout(() => revealMap(true), ENTRY.fallback)
const state = { photos: [], view: 'map', controller: null, dialogPhotos: [], dialogIndex: 0, dialogTrigger: null, dialogMode: 'photo', dialogTitle: '', loaded: false }
const desktopPins = matchMedia('(min-width: 1024px)')
// Vite pre-bundling moves the library, so point it at the worker explicitly.
maplibregl.setWorkerUrl(workerUrl)
const map = new maplibregl.Map({
  container: 'pd-map', style: '/photodump-style.json',
  center: [15, 22], zoom: 1, minZoom: 1, maxZoom: 17,
  attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
  renderWorldCopies: false, fadeDuration: 0,
})
map.touchZoomRotate.disableRotation()
map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-left')
map.on('load', () => { entry.tilesReady = true; revealMap() })
map.on('error', event => { if (event.sourceId) $('pd-tile-error').hidden = false })
map.on('sourcedata', event => { if (event.sourceId && event.isSourceLoaded) $('pd-tile-error').hidden = true })

// Framed photo prints. The element is the marker itself: a real button, so it is focusable and named.
function pin(photo, count = 1) {
  const imageSize = desktopPins.matches ? 128 : 64
  const marker = document.createElement('button')
  marker.type = 'button'
  marker.className = 'pd-photo-marker'
  const frame = document.createElement('span')
  frame.className = `pd-pin${count > 1 ? ' pd-pin-stack' : ''}`
  const image = document.createElement('img')
  image.src = photo.thumbUrl
  image.alt = ''
  image.width = imageSize
  image.height = imageSize
  image.decoding = 'async'
  frame.append(image)
  if (count > 1) {
    const countLabel = document.createElement('span')
    countLabel.className = 'pd-pin-count'
    countLabel.textContent = count
    frame.append(countLabel)
  }
  marker.append(frame)
  return marker
}

// Supercluster groups nearby photos; DOM markers are reconciled whenever the camera settles.
const newestFirst = (a, b) => b.capturedAt.localeCompare(a.capturedAt)
const live = new Map()
let index = null
function clearMarkers() {
  for (const marker of live.values()) marker.remove()
  live.clear()
}
function buildIndex() {
  const located = state.photos.filter(photo => 'latitude' in photo)
  index = new Supercluster({ radius: desktopPins.matches ? 90 : 60, maxZoom: 16, minPoints: 2 })
  index.load(located.map(photo => ({ type: 'Feature', properties: { photo }, geometry: { type: 'Point', coordinates: [photo.longitude, photo.latitude] } })))
}
function createMarker(item) {
  const { cluster, cluster_id: clusterId, photo: single } = item.properties
  const photos = cluster ? index.getLeaves(clusterId, Infinity).map(leaf => leaf.properties.photo).sort(newestFirst) : [single]
  const element = pin(photos[0], photos.length)
  element.setAttribute('aria-label', photos.length > 1 ? `Explore ${photos.length} photographs from this area` : `Explore photograph from ${dateLong.format(new Date(photos[0].capturedAt))}`)
  element.addEventListener('click', event => { event.stopPropagation(); openPhoto(photos[0], photos, element) })
  return new maplibregl.Marker({ element, anchor: 'bottom', offset: [0, -12] }).setLngLat(item.geometry.coordinates).addTo(map)
}
function syncMarkers() {
  if (!index) return
  const bounds = map.getBounds()
  const padLng = (bounds.getEast() - bounds.getWest()) * .2, padLat = (bounds.getNorth() - bounds.getSouth()) * .2
  const box = [Math.max(-180, bounds.getWest() - padLng), Math.max(-85, bounds.getSouth() - padLat), Math.min(180, bounds.getEast() + padLng), Math.min(85, bounds.getNorth() + padLat)]
  // Supercluster counts 256px tiles; MapLibre zooms are one level lower for the same scale.
  const items = index.getClusters(box, Math.min(17, Math.floor(map.getZoom()) + 1))
  const wanted = new Map(items.map(item => [item.properties.cluster ? `c${item.properties.cluster_id}:${item.properties.point_count}` : `p${item.properties.photo.id}`, item]))
  for (const [key, marker] of live) if (!wanted.has(key)) { marker.remove(); live.delete(key) }
  for (const [key, item] of wanted) if (!live.has(key)) live.set(key, createMarker(item))
}
map.on('moveend', syncMarkers)
// CSS changes the print size at the same breakpoint; rebuild geometry too.
desktopPins.addEventListener('change', () => {
  clearMarkers()
  buildIndex()
  map.resize()
  fitPhotos()
  syncMarkers()
})

function setView(view) {
  state.view = view
  $('pd-map-view').hidden = view !== 'map'
  $('pd-stack-view').hidden = view !== 'stack'
  $('pd-map-button').setAttribute('aria-pressed', String(view === 'map'))
  $('pd-stack-button').setAttribute('aria-pressed', String(view === 'stack'))
  if (view === 'map') map.resize()
}

function fitPhotos() {
  const located = state.photos.filter(photo => 'latitude' in photo)
  const frameSize = desktopPins.matches ? 136 : 72
  if (located.length) {
    const bounds = located.reduce((box, photo) => box.extend([photo.longitude, photo.latitude]), new maplibregl.LngLatBounds())
    map.fitBounds(bounds, { padding: { top: frameSize + 48, bottom: 60, left: frameSize / 2 + 32, right: frameSize / 2 + 32 }, maxZoom: 11, animate: false })
  } else map.jumpTo({ center: [15, 22], zoom: 1 })
}

function photoButton(photo, collection) {
  const button = document.createElement('button')
  button.type = 'button'
  button.className = 'pd-photo-button'
  const date = dateLong.format(new Date(photo.capturedAt))
  button.setAttribute('aria-label', `Open photograph taken ${date}${'latitude' in photo ? '' : ', no recorded location'}`)
  const image = document.createElement('img')
  image.src = photo.thumbUrl
  image.alt = `Photograph taken ${date}`
  image.loading = 'lazy'
  image.decoding = 'async'
  const caption = document.createElement('span')
  caption.className = 'pd-photo-date'
  caption.textContent = `${dateShort.format(new Date(photo.capturedAt))}${'latitude' in photo ? '' : ' · No location'}`
  button.append(image, caption)
  button.addEventListener('click', () => openPhoto(photo, collection, button))
  return button
}

function renderStacks() {
  const stacks = $('pd-stack-view')
  stacks.replaceChildren()
  if (!state.photos.length) {
    const empty = document.createElement('p')
    empty.className = 'pd-stack-empty'
    empty.textContent = 'The first photograph is still to come.'
    stacks.append(empty)
    return
  }
  const groups = new Map()
  for (const photo of state.photos) {
    const key = photo.capturedAt.slice(0, 7)
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key).push(photo)
  }
  for (const photos of groups.values()) {
    const title = monthLong.format(new Date(photos[0].capturedAt))
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'pd-pile-button'
    button.setAttribute('aria-label', `Open ${photos.length} photographs from ${title} in a grid`)
    const pile = document.createElement('span')
    pile.className = 'pd-pile'
    const rotations = [-11, 8, -5, 4, -2]
    const offsets = [[-24, 8], [22, -9], [-9, -18], [12, 10], [0, 0]]
    photos.slice(0, 5).reverse().forEach((photo, index) => {
      const print = document.createElement('span')
      print.className = 'pd-pile-print'
      print.style.setProperty('--turn', `${rotations[index]}deg`)
      print.style.setProperty('--x', `${offsets[index][0]}px`)
      print.style.setProperty('--y', `${offsets[index][1]}px`)
      print.style.setProperty('--order', index)
      const image = document.createElement('img')
      image.src = photo.thumbUrl
      image.alt = ''
      image.loading = 'lazy'
      print.append(image)
      pile.append(print)
    })
    const caption = document.createElement('span')
    caption.className = 'pd-pile-caption'
    const name = document.createElement('span')
    name.textContent = title
    const count = document.createElement('span')
    count.textContent = `${photos.length} photograph${photos.length === 1 ? '' : 's'}`
    caption.append(name, count)
    button.append(pile, caption)
    button.addEventListener('click', () => openCollection(photos, title, button))
    stacks.append(button)
  }
}

function renderPhotos() {
  clearMarkers()
  buildIndex()
  const located = state.photos.filter(photo => 'latitude' in photo)
  const total = state.photos.length
  const unlocated = total - located.length
  $('pd-count').textContent = `${total} photograph${total === 1 ? '' : 's'}${unlocated ? ` · ${unlocated} without a location` : ''}`
  $('pd-map-empty').hidden = located.length > 0
  if (total && !located.length) {
    $('pd-map-empty').querySelector('h2').textContent = 'These moments have no map pins.'
    $('pd-map-empty').querySelector('p').textContent = 'Their locations weren’t recorded. Find every photograph in Stack.'
  } else {
    $('pd-map-empty').querySelector('h2').textContent = 'A little room for everywhere.'
    $('pd-map-empty').querySelector('p').textContent = 'Your photographs will find their places here.'
  }
  renderStacks()
  fitPhotos()
  syncMarkers()
}

async function refresh() {
  state.controller?.abort()
  const controller = new AbortController()
  state.controller = controller
  const timeout = setTimeout(() => controller.abort(), 30_000)
  $('pd-refresh').disabled = true
  $('pd-refresh').textContent = 'Refreshing…'
  $('photodump').setAttribute('aria-busy', 'true')
  $('pd-message').hidden = true
  try {
    const photos = await loadPhotos({ signal: controller.signal })
    if (state.controller !== controller) return
    state.photos = photos
    state.loaded = true
    renderPhotos()
    $('pd-last-updated').textContent = `Updated ${new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date())}`
  } catch (error) {
    if (state.controller !== controller) return
    $('pd-message').hidden = false
    $('pd-retry').hidden = false
    $('pd-message-text').textContent = state.loaded ? 'The collection couldn’t refresh. Your last view is still here.' : 'The photographs couldn’t load. Please try again.'
    if (!state.loaded) {
      $('pd-count').textContent = 'Photographs unavailable'
      $('pd-map-empty').hidden = false
      $('pd-map-empty').querySelector('h2').textContent = 'The journal will be back shortly.'
      $('pd-map-empty').querySelector('p').textContent = 'Try refreshing the photographs.'
    }
  } finally {
    clearTimeout(timeout)
    entry.dataReady = true
    if (map.loaded()) entry.tilesReady = true
    revealMap()
    if (state.controller === controller) {
      $('pd-refresh').disabled = false
      $('pd-refresh').textContent = 'Refresh'
      $('photodump').removeAttribute('aria-busy')
    }
  }
}

const dialog = $('pd-dialog')
function showDialog(trigger) {
  if (dialog.open) return
  state.dialogTrigger = trigger || document.activeElement
  dialog.showModal()
}
function openPhoto(photo, collection, trigger) {
  state.dialogPhotos = [...collection].sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
  state.dialogIndex = state.dialogPhotos.findIndex(item => item.id === photo.id)
  state.dialogMode = 'photo'
  state.dialogTitle = 'Photographs'
  renderDialog()
  showDialog(trigger)
}
function openCollection(photos, title, trigger) {
  state.dialogPhotos = photos
  state.dialogTitle = title
  state.dialogMode = 'grid'
  renderDialog()
  showDialog(trigger)
}
function renderDialog() {
  const gridMode = state.dialogMode === 'grid'
  dialog.dataset.view = state.dialogMode
  $('pd-dialog-label').textContent = state.dialogTitle
  $('pd-dialog-grid-view').hidden = !gridMode
  $('pd-dialog-photo-view').hidden = gridMode
  if (gridMode) {
    $('pd-dialog-count').textContent = `${state.dialogPhotos.length} photographs`
    $('pd-dialog-image').removeAttribute('src')
    const grid = $('pd-dialog-grid-view')
    grid.replaceChildren(...state.dialogPhotos.map(photo => {
      return photoButton(photo, state.dialogPhotos)
    }))
    return
  }
  const photo = state.dialogPhotos[state.dialogIndex]
  $('pd-dialog-image').hidden = false
  $('pd-image-error').hidden = true
  $('pd-dialog-image').src = photo.imageUrl
  $('pd-dialog-image').alt = `Photograph taken ${dateLong.format(new Date(photo.capturedAt))}`
  $('pd-dialog-caption').textContent = dateLong.format(new Date(photo.capturedAt))
  $('pd-dialog-count').textContent = `${state.dialogIndex + 1} / ${state.dialogPhotos.length}`
  // Warm the neighbours so an endless swipe never waits on a blank frame.
  for (const step of [-1, 1]) new Image().src = state.dialogPhotos[(state.dialogIndex + step + state.dialogPhotos.length) % state.dialogPhotos.length].imageUrl
}
function stepPhoto(direction) {
  const count = state.dialogPhotos.length
  if (state.dialogMode !== 'photo' || count < 2) return
  state.dialogIndex = (state.dialogIndex + direction + count) % count
  renderDialog()
}
dialog.addEventListener('close', () => {
  $('pd-dialog-image').removeAttribute('src')
  $('pd-dialog-grid-view').replaceChildren()
  state.dialogTrigger?.isConnected && state.dialogTrigger.focus({ preventScroll: true })
})
let backdropPointerDown = false
dialog.addEventListener('pointerdown', event => { backdropPointerDown = event.target === dialog }, { passive: true })
dialog.addEventListener('click', event => { if (event.target === dialog && backdropPointerDown) dialog.close() })
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') stepPhoto(-1)
  if (event.key === 'ArrowRight') stepPhoto(1)
  if (event.key === 'Tab') {
    const controls = [...dialog.querySelectorAll('button:not(:disabled)')].filter(button => button.getClientRects().length)
    if (!controls.length) { event.preventDefault(); return }
    const first = controls[0], last = controls[controls.length - 1]
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus() }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus() }
  }
})
// Swipe: left/right steps photos, down closes. Ignored for multi-touch (pinch).
let swipe = null
dialog.addEventListener('touchstart', event => {
  swipe = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY, top: dialog.scrollTop } : null
}, { passive: true })
dialog.addEventListener('touchend', event => {
  if (!swipe) return
  const touch = event.changedTouches[0]
  const dx = touch.clientX - swipe.x, dy = touch.clientY - swipe.y
  const startedAtTop = swipe.top === 0 && dialog.scrollTop === 0
  swipe = null
  if (state.dialogMode === 'photo' && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) stepPhoto(dx < 0 ? 1 : -1)
  else if (startedAtTop && dy > 90 && dy > Math.abs(dx) * 1.5) dialog.close()
}, { passive: true })
$('pd-dialog-image').addEventListener('error', () => { $('pd-dialog-image').hidden = true; $('pd-image-error').hidden = false })
$('pd-map-button').addEventListener('click', () => setView('map'))
$('pd-stack-button').addEventListener('click', () => setView('stack'))
$('pd-refresh').addEventListener('click', refresh)
$('pd-retry').addEventListener('click', refresh)
$('pd-fit').addEventListener('click', fitPhotos)
$('pd-zoom-in').addEventListener('click', () => map.zoomIn({ duration: 250 }))
$('pd-zoom-out').addEventListener('click', () => map.zoomOut({ duration: 250 }))
await refresh()
