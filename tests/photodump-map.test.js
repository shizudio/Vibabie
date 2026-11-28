import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync(new URL('../photodump.js', import.meta.url), 'utf8')
const css = readFileSync(new URL('../photodump.css', import.meta.url), 'utf8')
const style = JSON.parse(readFileSync(new URL('../public/photodump-style.json', import.meta.url), 'utf8'))

test('photodump draws keyless OpenFreeMap vector tiles in the paper palette', () => {
  assert.doesNotMatch(source, /tile\.openstreetmap\.org|arcgisonline|leaflet/)
  assert.doesNotMatch(source, /cartocdn|api[_-]?key|access_token/i)
  assert.match(source, /style: '\/photodump-style\.json'/)
  assert.match(source, /setWorkerUrl\(workerUrl\)/)
  assert.match(source, /maxZoom: 17/)
  assert.match(source, /AttributionControl\(\{ compact: true \}\)/)
  assert.match(source, /'error'[\s\S]*pd-tile-error/)
  assert.match(source, /disableRotation\(\)/)
  assert.match(source, /map\.loaded\(\)/)
  assert.equal(style.sources.openmaptiles.url, 'https://tiles.openfreemap.org/backup_planet')
  assert.equal(style.layers.find(layer => layer.id === 'background').paint['background-color'], '#f4f0e8')
  assert.doesNotMatch(css, /leaflet/)
})
