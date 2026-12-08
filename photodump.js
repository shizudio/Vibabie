import * as maplibregl from 'maplibre-gl'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import Supercluster from 'supercluster'
import 'maplibre-gl/dist/maplibre-gl.css'
import { loadPhotos } from './photodump-data.js'
import { cityFromGeocode, photosInCity } from './photodump-city.js'
import { attachPhotoGestures, createPhotoGesture, mapShouldDrag, pageLockStyle, photoTransformStyle } from './photodump-gesture.js'

const $ = id => document.getElementById(id)
const dateLong = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
const dateShort = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' })
const monthLong = new Intl.DateTimeFormat('en', { year: 'numeric', month: 'long', timeZone: 'UTC' })
/* ANIMATION STORYBOARD — first visit only; refresh and zoom never replay it.
 *  ready   data settled + first map tiles ready + camera on the current city
 *          (2400ms safety fallback)
 *    0ms   paper veil begins its 1200ms dissolve
 *  180ms   framed photo pins emerge
 *  320ms   map controls finish their quieter entrance
 */
const ENTRY = { fallback: 2400 }
const entry = { dataReady: false, tilesReady: false, hereReady: false, revealed: false }
function revealMap(force = false) {
  if (entry.revealed || (!force && !(entry.dataReady && entry.tilesReady && entry.hereReady))) return
  entry.revealed = true
  clearTimeout(entryFallback)
  document.body.classList.add('pd-entered')
}
const entryFallback = setTimeout(() => revealMap(true), ENTRY.fallback)
const state = { photos: [], view: 'map', controller: null, dialogPhotos: [], dialogIndex: 0, dialogTrigger: null, dialogMode: 'photo', dialogTitle: '', loaded: false }
let citiesReady = Promise.resolve()
const cityCache = new Map()
const desktopPins = matchMedia('(min-width: 1024px)')
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
// Vite pre-bundling moves the library, so point it at the worker explicitly.
maplibregl.setWorkerUrl(workerUrl)
// Vector tiles from OpenFreeMap, recoloured to the paper palette (scripts/build-photodump-style.py).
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
const newestFirst = (a, b) => b.capturedAt.localeCompare(a.capturedAt) || a.id.localeCompare(b.id)
const live = new Map()
let index = null
// Fallback city: photos within roughly 50km, used until (or unless) the geocoder names the city.
const nearby = new Map()
function clearMarkers() {
  for (const marker of live.values()) marker.remove()
  live.clear()
}
function buildIndex() {
  const located = state.photos.filter(photo => 'latitude' in photo)
  const features = located.map(photo => ({ type: 'Feature', properties: { photo }, geometry: { type: 'Point', coordinates: [photo.longitude, photo.latitude] } }))
  index = new Supercluster({ radius: desktopPins.matches ? 90 : 60, maxZoom: 16, minPoints: 2 })
  index.load(features)
  const metro = new Supercluster({ radius: 40, maxZoom: 6, minPoints: 2 })
  metro.load(features)
  nearby.clear()
  for (const item of metro.getClusters([-180, -85, 180, 85], 6)) {
    const photos = item.properties.cluster ? metro.getLeaves(item.properties.cluster_id, Infinity).map(leaf => leaf.properties.photo) : [item.properties.photo]
    for (const photo of photos) nearby.set(photo.id, photos)
  }
}
function createMarker(item) {
  const { cluster, cluster_id: clusterId, photo: single } = item.properties
  const photos = cluster ? index.getLeaves(clusterId, Infinity).map(leaf => leaf.properties.photo).sort(newestFirst) : [single]
  const element = pin(photos[0], photos.length)
  element.setAttribute('aria-label', photos.length > 1 ? `Explore ${photos.length} photographs from this area` : `Explore photograph from ${dateLong.format(new Date(photos[0].capturedAt))}`)
  element.addEventListener('click', event => { event.stopPropagation(); openPhoto(photos[0], element, photos) })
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

function fitTo(photos, animate = false) {
  const located = photos.filter(photo => 'latitude' in photo)
  const frameSize = desktopPins.matches ? 136 : 72
  if (located.length) {
    const bounds = located.reduce((box, photo) => box.extend([photo.longitude, photo.latitude]), new maplibregl.LngLatBounds())
    map.fitBounds(bounds, { padding: { top: frameSize + 48, bottom: 60, left: frameSize / 2 + 32, right: frameSize / 2 + 32 }, maxZoom: 11, animate, duration: 1400 })
  } else map.jumpTo({ center: [15, 22], zoom: 1 })
}
function fitPhotos() { fitTo(state.photos) }

// On arrival the map opens on the city Shina is in now — the same city the
// About page shows, published by her phone to /api/location. It matches the
// photographs' geocoded cities; with no photographs there yet, or if the
// visitor has already moved the map, it leaves the view on every place.
const hereReady = fetch('/api/location', { cache: 'no-store', credentials: 'omit' })
  .then(response => (response.ok ? response.json() : null))
  .catch(() => null)
let mapTouched = false
map.on('movestart', event => { if (event.originalEvent) mapTouched = true })
const cityId = name => name.normalize('NFC').toLocaleLowerCase('en').replace(/\s+(city|shi)$|市$/u, '').replace(/[^\p{L}\p{N}]/gu, '')
async function focusHere(signal) {
  const here = await hereReady
  if (typeof here?.city !== 'string' || !here.city.trim() || signal.aborted) return
  const want = cityId(here.city)
  const country = typeof here.countryCode === 'string' ? `${here.countryCode.toUpperCase()}\n` : ''
  // Cities are geocoded after the photographs load; give that a moment, but
  // never hold the entrance for long.
  await Promise.race([citiesReady, new Promise(resolve => setTimeout(resolve, 1800))])
  if (signal.aborted || mapTouched) return
  const photos = state.photos.filter(photo => 'latitude' in photo && photo.city && cityId(photo.city) === want && (!country || photo.cityKey.startsWith(country)))
  if (photos.length) fitTo(photos, entry.revealed && !reducedMotion.matches)
}

function photoButton(photo) {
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
  button.addEventListener('click', () => openPhoto(photo, button))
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
    const first = !state.loaded
    state.loaded = true
    citiesReady = resolveCities(photos, controller.signal)
    renderPhotos()
    if (first) focusHere(controller.signal).finally(() => { entry.hereReady = true; revealMap() })
    else entry.hereReady = true
    $('pd-last-updated').textContent = `Updated ${new Intl.DateTimeFormat('en', { hour: 'numeric', minute: '2-digit' }).format(new Date())}`
  } catch (error) {
    if (state.controller !== controller) return
    entry.hereReady = true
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

async function lookupCity(latitude, longitude, signal) {
  const coord = `${latitude},${longitude}`
  if (cityCache.has(coord)) return cityCache.get(coord)
  const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(latitude)}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`
  const response = await fetch(url, { signal, headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('The city could not be resolved.')
  const city = cityFromGeocode(await response.json())
  if (city.key) cityCache.set(coord, city)
  return city
}
async function resolveCities(photos, signal) {
  const groups = new Map()
  for (const photo of photos) {
    if (!Number.isFinite(photo.latitude) || !Number.isFinite(photo.longitude)) continue
    const coord = `${photo.latitude},${photo.longitude}`
    if (!groups.has(coord)) groups.set(coord, [])
    groups.get(coord).push(photo)
  }
  await Promise.all([...groups].map(async ([coord, group]) => {
    if (signal.aborted) return
    const [latitude, longitude] = coord.split(',').map(Number)
    try {
      const city = await lookupCity(latitude, longitude, signal)
      if (signal.aborted || state.photos !== photos || !city.key) return
      for (const photo of group) {
        photo.cityKey = city.key
        photo.city = city.name
      }
    } catch {
      // An unresolved city stays one photograph. It does not join a district or another city.
    }
  }))
  if (!signal.aborted && state.photos === photos) widenOpenGallery()
}

const dialog = $('pd-dialog')
const zoomEl = $('pd-dialog-zoom')
const zoom = { scale: 1, x: 0, y: 0, photoId: '' }
const gestures = createPhotoGesture()
function lockMap(locked) {
  const container = map.getContainer()
  container.classList.toggle('pd-map-locked', locked)
  for (const handler of [map.dragPan, map.touchZoomRotate, map.doubleClickZoom]) {
    if (mapShouldDrag(locked)) handler.enable()
    else handler.disable()
  }
  map.touchZoomRotate.disableRotation()
  // pan-y lets iOS rubber-band the viewport instead of dragging the map.
  container.style.touchAction = 'none'
}
function lockPage(locked) {
  const style = pageLockStyle(locked)
  for (const el of [document.documentElement, document.body]) {
    el.style.position = style.position
    el.style.inset = style.inset
    el.style.width = style.width
    el.style.overflow = style.overflow
  }
}
function applyZoom() {
  const image = $('pd-dialog-image')
  const active = zoom.scale !== 1 || zoom.x !== 0 || zoom.y !== 0
  // The entrance animation and a backdrop-filtered dialog layer are what iOS
  // composites. Clear the animation first, then write the transform on the
  // image itself. A wrapper transform behind that layer stays at 1x.
  if (active) {
    image.style.animation = 'none'
    dialog.style.animation = 'none'
  }
  const transform = active ? photoTransformStyle(zoom) : ''
  image.style.transform = transform
  image.style.webkitTransform = transform
  zoomEl.classList.toggle('is-zoomed', zoom.scale > 1)
}
function resetZoom(photoId = '') {
  gestures.resetTransform()
  zoom.scale = 1
  zoom.x = 0
  zoom.y = 0
  zoom.photoId = photoId
  applyZoom()
}
function zoomFrame() {
  const image = $('pd-dialog-image')
  const rect = image.getBoundingClientRect()
  return {
    cx: rect.left + rect.width / 2 - zoom.x,
    cy: rect.top + rect.height / 2 - zoom.y,
    width: image.offsetWidth,
    height: image.offsetHeight,
  }
}
function showDialog(trigger) {
  if (dialog.open) return
  state.dialogTrigger = trigger || document.activeElement
  lockMap(true)
  lockPage(true)
  dialog.showModal()
}
function cityOf(photo) {
  // A geocoded city wins. Until then, or if it never resolves, nearby photographs (~50km) stand in.
  const named = photosInCity(state.photos, photo)
  return photo.cityKey ? named : (nearby.get(photo.id) || named)
}
// A map pin can hold more than one city (Guangzhou and Zhongshan share a pin when zoomed out).
// The gallery is every city in the pin, so its count always matches the number on the print.
function galleryFor(members) {
  const byId = new Map()
  for (const member of members) for (const photo of cityOf(member)) byId.set(photo.id, photo)
  return [...byId.values()].sort(newestFirst)
}
function titleFor(gallery) {
  const names = [...new Set(gallery.map(photo => photo.city).filter(Boolean))]
  return names.length ? names.join(' · ') : 'Photographs'
}
function showPhotoGallery(photo, trigger, members) {
  state.dialogMembers = members
  const gallery = galleryFor(members)
  state.dialogPhotos = gallery
  state.dialogIndex = Math.max(0, gallery.findIndex(item => item.id === photo.id))
  state.dialogMode = 'photo'
  state.dialogTitle = titleFor(gallery)
  renderDialog()
  showDialog(trigger)
}
async function openPhoto(photo, trigger, members = [photo]) {
  // Wait briefly so the first frame is the whole city, not the map cluster that was tapped.
  if (members.some(member => 'latitude' in member && !member.cityKey)) await Promise.race([citiesReady, new Promise(resolve => setTimeout(resolve, 4000))])
  showPhotoGallery(photo, trigger, members)
}
function widenOpenGallery() {
  if (!dialog.open || state.dialogMode !== 'photo') return
  const current = state.dialogPhotos[state.dialogIndex]
  if (!current) return
  const gallery = galleryFor(state.dialogMembers || [current])
  const title = titleFor(gallery)
  const same = state.dialogTitle === title && gallery.length === state.dialogPhotos.length && gallery.every((item, index) => item.id === state.dialogPhotos[index].id)
  if (same) return
  state.dialogPhotos = gallery
  state.dialogIndex = Math.max(0, gallery.findIndex(item => item.id === current.id))
  state.dialogTitle = title
  renderDialog()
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
    resetZoom('')
    $('pd-dialog-count').textContent = `${state.dialogPhotos.length} photographs`
    $('pd-dialog-image').removeAttribute('src')
    const grid = $('pd-dialog-grid-view')
    grid.replaceChildren(...state.dialogPhotos.map(photo => photoButton(photo)))
    return
  }
  const photo = state.dialogPhotos[state.dialogIndex]
  if (zoom.photoId !== photo.id) resetZoom(photo.id)
  const image = $('pd-dialog-image')
  image.hidden = false
  $('pd-image-error').hidden = true
  const nextUrl = new URL(photo.imageUrl, window.location.href).href
  if (image.src !== nextUrl) {
    image.classList.add('is-pending')
    image.addEventListener('load', () => image.classList.remove('is-pending'), { once: true })
    image.src = photo.imageUrl
    if (image.complete && image.naturalWidth) image.classList.remove('is-pending')
  }
  image.alt = `Photograph taken ${dateLong.format(new Date(photo.capturedAt))}`
  // Neighbours peek in at the edges to invite a swipe; the loop never ends.
  const count = state.dialogPhotos.length
  // Two on each side on wide screens (CSS hides the outer pair on phones) so the strip runs off the
  // edges and reads as "more this way". The outer pair waits for five photos so nothing repeats.
  for (const [id, step] of SLIDES) {
    const slide = $(id)
    slide.hidden = count < (Math.abs(step) === 2 ? 5 : 2)
    if (!slide.hidden) slide.src = state.dialogPhotos[(state.dialogIndex + step + count) % count].imageUrl
  }
  centerTrack(0, false)
  $('pd-dialog-caption').textContent = dateLong.format(new Date(photo.capturedAt))
  $('pd-dialog-count').textContent = `${state.dialogIndex + 1} / ${state.dialogPhotos.length}`
}
// Carousel: the track is translated so the current print sits centred; a drag adds a live offset.
const track = $('pd-track')
const SLIDES = [['pd-slide-prev2', -2], ['pd-slide-prev', -1], ['pd-slide-next', 1], ['pd-slide-next2', 2]]
let sliding = false
function centerOffset(slide) {
  return track.parentElement.clientWidth / 2 - (slide.offsetLeft + slide.offsetWidth / 2)
}
function centerTrack(drag = 0, animate = true) {
  track.style.transition = animate && !reducedMotion.matches ? 'transform 300ms cubic-bezier(.2,.7,.2,1)' : 'none'
  track.style.transform = `translate3d(${centerOffset(zoomEl) + drag}px,0,0)`
}
function stepPhoto(direction) {
  const count = state.dialogPhotos.length
  if (state.dialogMode !== 'photo' || count < 2 || sliding) return
  const advance = () => {
    state.dialogIndex = (state.dialogIndex + direction + count) % count
    renderDialog()
  }
  if (reducedMotion.matches) return advance()
  sliding = true
  const target = $(SLIDES.find(([, step]) => step === direction)[0])
  track.style.transition = 'transform 300ms cubic-bezier(.2,.7,.2,1)'
  track.style.transform = `translate3d(${centerOffset(target)}px,0,0)`
  const done = event => {
    if (event && event.target !== track) return
    clearTimeout(fallback)
    track.removeEventListener('transitionend', done)
    advance()
    sliding = false
  }
  const fallback = setTimeout(done, 400)
  track.addEventListener('transitionend', done)
}
for (const id of ['pd-dialog-image', ...SLIDES.map(([slide]) => slide)]) $(id).addEventListener('load', () => { if (!sliding && !drag) centerTrack(0, false) })
for (const [id, step] of SLIDES) $(id).addEventListener('click', () => stepPhoto(step))
addEventListener('resize', () => { if (dialog.open && state.dialogMode === 'photo') centerTrack(0, false) })
dialog.addEventListener('close', () => {
  resetZoom('')
  lockMap(false)
  lockPage(false)
  for (const id of ['pd-dialog-image', ...SLIDES.map(([slide]) => slide)]) $(id).removeAttribute('src')
  $('pd-dialog-image').style.animation = ''
  $('pd-dialog-image').style.transform = ''
  $('pd-dialog-image').style.webkitTransform = ''
  dialog.style.animation = ''
  $('pd-dialog-grid-view').replaceChildren()
  state.dialogTrigger?.isConnected && state.dialogTrigger.focus({ preventScroll: true })
})
let backdropPointerDown = false
function isBackdropTarget(target) {
  return target === dialog || (target instanceof Element && target.classList.contains('pd-dialog-catcher'))
}
dialog.addEventListener('click', event => { if (backdropPointerDown && isBackdropTarget(event.target)) dialog.close() })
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
$('pd-dialog-image').addEventListener('animationend', event => {
  if (event.target !== $('pd-dialog-image')) return
  // The entrance and the step animations leave a transform on the image.
  // That transform is the one iOS composites, so the wrapper's pinch scale
  // would not show. Drop it once the animation has finished.
  event.target.style.animation = 'none'
})
$('pd-dialog-image').addEventListener('error', () => {
  $('pd-dialog-image').classList.remove('is-pending')
  $('pd-dialog-image').hidden = true
  $('pd-image-error').hidden = false
})

// Phone pinch lives on touch and gesture events. See photodump-gesture.js.
// At 1x a horizontal swipe steps the city. Two fingers zoom. While zoomed, one
// finger pans the photograph and does not advance the gallery.
let swallowPhotoClick = false
let swallowPhotoTimer = 0
function isControl(target) {
  return target instanceof Element && Boolean(target.closest('button, a, input, textarea, select'))
}
function syncZoom() {
  const next = gestures.transform()
  zoom.scale = next.scale
  zoom.x = next.x
  zoom.y = next.y
  applyZoom()
}
function swallowClick() {
  swallowPhotoClick = true
  clearTimeout(swallowPhotoTimer)
  swallowPhotoTimer = setTimeout(() => { swallowPhotoClick = false }, 400)
}
function applyGestureResult(result) {
  if (!result) return
  if (result.backdrop != null) backdropPointerDown = result.backdrop
  if (result.zoom) syncZoom()
  if (result.swallow) {
    backdropPointerDown = false
    swallowClick()
  }
  if (result.direction) stepPhoto(result.direction)
}
attachPhotoGestures(dialog, document, gestures, {
  open: () => dialog.open,
  mode: () => state.dialogMode,
  isControl,
  isBackdrop: isBackdropTarget,
  frame: zoomFrame,
  capturePointer(pointerId) {
    try { dialog.setPointerCapture(pointerId) } catch { /* pointer already released */ }
  },
  apply: applyGestureResult,
})
// Desktop: a two-finger trackpad swipe, or a mouse wheel, slides the strip under the gesture and
// steps once it passes WHEEL_STEP. A trackpad keeps sending momentum after the fingers lift, so the
// rest of that gesture is swallowed until the wheel has been quiet for WHEEL_QUIET: one swipe, one photo.
// Cancelling the event also stops the browser's swipe-to-go-back while the lightbox is open.
const WHEEL_STEP = 70
const WHEEL_QUIET = 180
const wheel = { dx: 0, spent: false, timer: 0 }
dialog.addEventListener('wheel', event => {
  if (!dialog.open || state.dialogMode !== 'photo' || event.ctrlKey) return
  event.preventDefault()
  if (zoom.scale !== 1 || state.dialogPhotos.length < 2) return
  const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerWidth : 1
  const delta = (Math.abs(event.deltaX) >= Math.abs(event.deltaY) ? event.deltaX : event.deltaY) * unit
  clearTimeout(wheel.timer)
  wheel.timer = setTimeout(() => {
    if (!wheel.spent && wheel.dx && !sliding) centerTrack(0)
    wheel.dx = 0
    wheel.spent = false
  }, WHEEL_QUIET)
  if (wheel.spent || sliding) return
  wheel.dx += delta
  if (Math.abs(wheel.dx) >= WHEEL_STEP) {
    wheel.spent = true
    stepPhoto(wheel.dx > 0 ? 1 : -1)
    return
  }
  centerTrack(-wheel.dx, false)
}, { passive: false })

// Visual follow for the swipe. photodump-gesture.js still decides on release whether to step;
// this only slides the strip under one finger at 1x, and closes on a long downward swipe.
let drag = null
dialog.addEventListener('touchstart', event => {
  drag = event.touches.length === 1 && !sliding && zoom.scale === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY, top: dialog.scrollTop, moving: false } : null
}, { passive: true })
dialog.addEventListener('touchmove', event => {
  if (!drag || event.touches.length !== 1 || zoom.scale !== 1) { if (drag?.moving) centerTrack(0); drag = null; return }
  const dx = event.touches[0].clientX - drag.x, dy = event.touches[0].clientY - drag.y
  if (!drag.moving && state.dialogMode === 'photo' && state.dialogPhotos.length > 1 && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) drag.moving = true
  if (drag.moving) centerTrack(dx, false)
}, { passive: true })
dialog.addEventListener('touchend', event => {
  if (!drag) return
  const touch = event.changedTouches[0]
  const dy = touch.clientY - drag.y, dx = touch.clientX - drag.x
  const { moving, top } = drag
  drag = null
  if (moving) { if (!sliding) centerTrack(0); return }
  if (top === 0 && dialog.scrollTop === 0 && zoom.scale === 1 && dy > 90 && dy > Math.abs(dx) * 1.5) dialog.close()
}, { passive: true })
dialog.addEventListener('touchcancel', () => { if (drag?.moving && !sliding) centerTrack(0); drag = null })
document.addEventListener('click', event => {
  if (!swallowPhotoClick) return
  swallowPhotoClick = false
  clearTimeout(swallowPhotoTimer)
  event.preventDefault()
  event.stopPropagation()
}, true)
$('pd-map-button').addEventListener('click', () => setView('map'))
$('pd-stack-button').addEventListener('click', () => setView('stack'))
$('pd-refresh').addEventListener('click', refresh)
$('pd-retry').addEventListener('click', refresh)
$('pd-fit').addEventListener('click', fitPhotos)
await refresh()
