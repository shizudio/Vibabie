/**
 * build-about-field.mjs — turn a folder of Midjourney PNGs into the artwork
 * field on /about.
 *
 *   node scripts/build-about-field.mjs <folder of pngs>
 *
 * Writes three webp sizes per work into public/Midjourney/field/ (a phone tile, a
 * field tile and a lightbox view) and public/about-field-manifest.json with each work's
 * real pixel size, so the page can hold aspect ratios before anything loads.
 * Order is the folder's sorted order; about-field.js decides placement.
 */
import sharp from 'sharp'
import { readdirSync, mkdirSync, writeFileSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)))
const SRC = process.argv[2]
if (!SRC) { console.error('usage: node scripts/build-about-field.mjs <folder>'); process.exit(1) }

const OUT = join(ROOT, 'public', 'Midjourney', 'field')
const TILE = 960 // long edge of a field tile
const SMALL = 480 // long edge of the phone tile (srcset picks it on small screens)
const FULL = 1800 // long edge in the lightbox
mkdirSync(OUT, { recursive: true })

// Midjourney filenames are the prompt. Keep the words, drop links and flags.
const title = (file) => {
  let t = file.replace(/\.png$/i, '').split('--')[0]
  t = t.replace(/https?s?\.mj\.run[\w-]{11}_?/g, '').replace(/_[0-9a-f]{8}-[0-9a-f-]{27,}.*$/i, '')
  t = t.replace(/[_]+/g, ' ').replace(/\s+/g, ' ').replace(/\s*\.\s*$/, '').trim()
  return t ? t[0].toUpperCase() + t.slice(1) : 'Untitled'
}

// Written by looking at the works, in sorted-filename order. A new folder
// falls back to the prompt words until someone writes these.
const ALT = ["Two goldfish, single-colour etching","Three glass keys floating","Lavender bell-shaped bloom","Pale coral bloom on black","Terracotta bell on blue","Soft dimensional geometry, orange arc","Soft dimensional geometry, prism of light","Model in a cobalt puffer jacket","Model wrapped in a cobalt puffer","Model holding an embroidered nylon bag","Embroidered blue puff bag","Model in a lavender jacket among flowers","Woman in a lavender jacket among clematis","Illustrated portrait with red eyeliner","Crayon-textured face with a dried flower","Musician in a floral print shirt","Guitarist in orange shades","Green piano in a meadow under blue sky","Vinyl record with a painted sky","Portrait in green and orange light","Profile with an orange visor","Exploding dahlia","Glittered cloud in a rainbow sky","Glittered cloud at dawn","Goat, single-colour etching","Hiker among pines","Hiker in a floral tee","Hiker in a floral tee among wildflowers","Two figures beneath a rainbow cloud","Girl with flowers","Girl with flowers, close","Girl with flowers, painted","Hiker's pack with a bouquet","Hiker carrying wildflowers","Climbers in floral tees","Blue and orange cloud ribbon","Oil pastel alpine flower","Oil pastel alpine flower, lilac","Oil pastel alpine flower, open","Bold painted hillside with white flowers","Climbers crossing a flowered hillside","Long-sleeve tee with a floral print","Magazine cover, close-up face","Magazine cover, masked figure","Musical notes in green and orange","Oil pastel alpine flower, pink","Oil pastel alpine flower, spider lily","Oil pastel alpine flower, stem","Oil pastel alpine flower, coral","Hiker in a purple field","Runner on a grassy slope","Leaping figure in a floral shirt","Running through wildflowers","Illustrated reader behind a magazine","Illustrated portrait with red eyeshadow","Illustrated portrait, drinking","Close-up face with red-rimmed eyes","Woman with a frangipani","Temple Buddha with flowers"]

const files = readdirSync(SRC).filter((f) => /\.png$/i.test(f)).sort()
const works = []
for (const [i, file] of files.entries()) {
  const id = String(i + 1).padStart(2, '0')
  const img = sharp(join(SRC, file))
  const { width, height } = await img.metadata()
  await img.clone().resize(TILE, TILE, { fit: 'inside' }).webp({ quality: 78 }).toFile(join(OUT, `${id}.webp`))
  await img.clone().resize(SMALL, SMALL, { fit: 'inside' }).webp({ quality: 76 }).toFile(join(OUT, `${id}-sm.webp`))
  await img.clone().resize(FULL, FULL, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 82 }).toFile(join(OUT, `${id}-full.webp`))
  works.push({ id, src: `Midjourney/field/${id}.webp`, sm: `Midjourney/field/${id}-sm.webp`, full: `Midjourney/field/${id}-full.webp`, w: width, h: height, title: (files.length === ALT.length && ALT[i]) || title(file) })
}
writeFileSync(join(ROOT, 'public', 'about-field-manifest.json'), JSON.stringify({ works }, null, 2) + '\n')
console.log(`${works.length} works`)
