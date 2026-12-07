/**
 * House rules that used to live only in agent prose.
 * Error strings name this file so a failure is the instruction.
 */

import { readdirSync, readFileSync, existsSync } from 'fs'
import { dirname, join, relative } from 'path'
import { fileURLToPath } from 'url'

const HERE = dirname(fileURLToPath(import.meta.url))
export const REPO_ROOT = dirname(HERE)

export const EM_DASH = '\u2014'

export const MESSAGES = {
  emDash: 'Field Notes ban em dashes (U+2014). The check is checks/house-rules.js.',
  creator: 'Field Notes require a creator and creatorUrl. An entry without a creator is not publishable. The check is checks/house-rules.js.',
  thumb: 'Field Note thumbnails must be a file under /field-notes-media/, not a hotlinked project asset. The check is checks/house-rules.js.',
  slug: 'The Field Note slug is the filename. The check is checks/house-rules.js.',
  italic: 'No italic. Do not set font-style: italic or oblique, and do not load an italic font axis. The check is checks/house-rules.js.',
  backstop: 'style.css must keep font-style: normal on em, i, cite, address, dfn, var, blockquote, q. The check is checks/house-rules.js.',
  scroll: 'Never animate against native scroll. No preventDefault on wheel or touch, and those listeners must stay passive. The check is checks/house-rules.js.',
  crimson: 'Crimson is for interaction or live status (links, buttons, hover, focus, badges), not decoration. The check is checks/house-rules.js.',
  token: 'Update tokens stay out of browser code. The check is checks/house-rules.js.',
  credit: 'Field Notes credit is structural: creator on the card, under the title, and in the closing Credit block. The check is checks/house-rules.js.',
  index: 'public/field-notes-data/index.json is generated. It stays gitignored. The check is checks/house-rules.js.',
}

/** Files that already hijack a gesture. New files are rejected.
 *  about-field-hold.js: Shina's call (2026-12-07). Blocks scroll only after a
 *  finger has rested still on the About field, for that touch only; see its
 *  header. Keep any other touch handling out of it. */
export const SCROLL_HIJACK_ALLOW = ['art.js', 'photodump.js', 'photodump-gesture.js', 'about-field-hold.js']

const SKIP_DIRS = new Set([
  'node_modules', 'dist', '.git', 'design', 'client-handoff', 'checks', 'tests', 'docs', '.claude',
])

/** Unshipped prototypes. Not in vite.config.js input. */
const ITALIC_SKIP_FILES = new Set([
  'v2.css',
  'v2.html',
  'solmi-compare.html',
  'solmi-restyle.html',
  'index.lithos-backup.html',
])

const ITALIC_SKIP_DIRS = new Set([...SKIP_DIRS, 'src'])

const SCROLL_EVENTS = new Set([
  'wheel', 'touchstart', 'touchmove', 'touchend', 'touchcancel',
  'gesturestart', 'gesturechange', 'gestureend',
])

const HIJACK_EVENTS = new Set(['wheel', 'touchstart', 'touchmove', 'gesturestart', 'gesturechange', 'gestureend'])

export function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/[^\n]*/g, '$1')
    .replace(/<!--[\s\S]*?-->/g, '')
}

export function fieldNoteProblems(note, filename) {
  const problems = []
  const slug = String(filename).replace(/\.json$/, '')
  if (note && note.slug && note.slug !== slug) {
    problems.push(`${MESSAGES.slug} ${filename} is "${slug}", not "${note.slug}".`)
  }
  const dashed = []
  const walk = (value, path) => {
    if (typeof value === 'string') {
      if (value.includes(EM_DASH)) dashed.push(path || '(root)')
    } else if (value && typeof value === 'object') {
      for (const key of Object.keys(value)) walk(value[key], path ? `${path}.${key}` : key)
    }
  }
  walk(note, '')
  if (dashed.length) problems.push(`${MESSAGES.emDash} In ${dashed.join(', ')}.`)
  const creator = String(note?.creator || '').trim()
  const creatorUrl = String(note?.creatorUrl || '').trim()
  if (!creator || !creatorUrl) problems.push(MESSAGES.creator)
  const thumb = String(note?.thumb || '')
  if (thumb && (!thumb.startsWith('/field-notes-media/') || /:\/\//.test(thumb))) {
    problems.push(`${MESSAGES.thumb} Got "${thumb}".`)
  }
  return problems
}

function walk(root, { exts, skipDirs, skipFiles }, onFile) {
  const visit = (dir) => {
    if (!existsSync(dir)) return
    for (const ent of readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === '.git') continue
      const full = join(dir, ent.name)
      if (ent.isDirectory()) {
        if (skipDirs.has(ent.name)) continue
        visit(full)
      } else if (ent.isFile()) {
        if (skipFiles?.has(ent.name)) continue
        if (exts.some((ext) => ent.name.endsWith(ext))) onFile(full)
      }
    }
  }
  visit(root)
}

export function fieldNoteCopyProblems(root = REPO_ROOT) {
  const problems = []
  const files = [
    'field-notes.html', 'field-note.html', 'field-notes.css', 'field-notes.js', 'field-note.js',
  ]
  for (const file of files) {
    const full = join(root, file)
    if (!existsSync(full)) continue
    const text = stripComments(readFileSync(full, 'utf8'))
    if (text.includes(EM_DASH)) problems.push(`${MESSAGES.emDash} In ${file}.`)
  }
  const dir = join(root, 'public', 'field-notes-data')
  if (existsSync(dir)) {
    for (const ent of readdirSync(dir)) {
      if (!ent.endsWith('.json') || ent === 'index.json') continue
      const raw = readFileSync(join(dir, ent), 'utf8')
      if (raw.includes(EM_DASH)) problems.push(`${MESSAGES.emDash} In public/field-notes-data/${ent}.`)
      try {
        problems.push(...fieldNoteProblems(JSON.parse(raw), ent).filter((p) => !p.startsWith(MESSAGES.emDash)))
      } catch (error) {
        problems.push(`Field Note ${ent} is not valid JSON (${error.message}). The check is checks/house-rules.js.`)
      }
    }
  }
  return problems
}

export function creditMarkupProblems(root = REPO_ROOT) {
  const problems = []
  const card = readFileSync(join(root, 'field-notes.js'), 'utf8')
  if (!card.includes('creatorUrl') || !card.includes('fn-by-name')) {
    problems.push(`${MESSAGES.credit} field-notes.js dropped the card credit.`)
  }
  const entry = readFileSync(join(root, 'field-note.js'), 'utf8')
  if (!entry.includes('fn-by-name') || !entry.includes("'Credit'") || !entry.includes('fn-inline-link') || !entry.includes('creatorUrl')) {
    problems.push(`${MESSAGES.credit} field-note.js dropped the title credit or the closing Credit block.`)
  }
  return problems
}

export function indexIgnored(root = REPO_ROOT) {
  const ignore = readFileSync(join(root, '.gitignore'), 'utf8')
  return ignore.split('\n').some((line) => line.trim() === 'public/field-notes-data/index.json')
}

function fontUrlRequestsItalic(url) {
  let decoded = url
  try { decoded = decodeURIComponent(url) } catch { /* keep the raw url */ }
  const families = [...decoded.matchAll(/(?:^|[?&])family=([^&"']+)/g)].map((m) => m[1])
  for (const family of families) {
    const spec = family.split(':').slice(1).join(':')
    if (!spec) continue
    const at = spec.indexOf('@')
    if (at < 0) continue
    const axes = spec.slice(0, at).split(',')
    const italIndex = axes.indexOf('ital')
    if (italIndex < 0) continue
    for (const tuple of spec.slice(at + 1).split(';')) {
      if (tuple.split(',')[italIndex] === '1') return true
    }
  }
  return false
}

export function italicProblemsInSource(filename, source) {
  const problems = []
  const text = stripComments(source)
  if (/font-style\s*:\s*italic\b/i.test(text) || /font-style\s*:\s*oblique\b/i.test(text)) {
    problems.push(`${MESSAGES.italic} ${filename} sets an italic or oblique face.`)
  }
  const urls = text.match(/https:\/\/fonts\.googleapis\.com[^"'\s)]+/g) || []
  for (const url of urls) {
    if (fontUrlRequestsItalic(url)) problems.push(`${MESSAGES.italic} ${filename} requests an italic Google Fonts axis.`)
  }
  return problems
}

export function italicProblems(root = REPO_ROOT) {
  const problems = []
  walk(root, { exts: ['.css', '.html'], skipDirs: ITALIC_SKIP_DIRS, skipFiles: ITALIC_SKIP_FILES }, (file) => {
    problems.push(...italicProblemsInSource(relative(root, file), readFileSync(file, 'utf8')))
  })
  const style = readFileSync(join(root, 'style.css'), 'utf8')
  const backstop = stripComments(style)
  if (!/em\s*,\s*i\s*,\s*cite\s*,\s*address\s*,\s*dfn\s*,\s*var\s*,\s*blockquote\s*,\s*q\s*\{[^}]*font-style\s*:\s*normal/.test(backstop)) {
    problems.push(MESSAGES.backstop)
  }
  return problems
}

export function scrollHijacksInSource(source) {
  const src = stripComments(source)
  const hits = []
  const re = /addEventListener\(\s*(['"`])([A-Za-z]+)\1/g
  let match
  while ((match = re.exec(src))) {
    const event = match[2]
    if (!SCROLL_EVENTS.has(event)) continue
    const paren = src.indexOf('(', match.index)
    let depth = 0
    let end = paren
    for (let i = paren; i < src.length && i < paren + 8000; i++) {
      if (src[i] === '(') depth++
      else if (src[i] === ')') {
        depth--
        if (depth === 0) { end = i; break }
      }
    }
    const call = src.slice(match.index, end + 1)
    const passiveFalse = /passive\s*:\s*false/.test(call)
    const prevents = /preventDefault\s*\(/.test(call)
    if (passiveFalse || (prevents && HIJACK_EVENTS.has(event))) {
      hits.push({ event, passiveFalse, prevents })
    }
  }
  return hits
}

export function scrollHijackFiles(root = REPO_ROOT) {
  const found = []
  walk(root, { exts: ['.js', '.html'], skipDirs: SKIP_DIRS }, (file) => {
    if (scrollHijacksInSource(readFileSync(file, 'utf8')).length) found.push(relative(root, file))
  })
  return found.sort()
}

export function unexpectedScrollHijacks(root = REPO_ROOT) {
  return scrollHijackFiles(root).filter((file) => !SCROLL_HIJACK_ALLOW.some((allowed) => file === allowed || file.endsWith(`/${allowed}`)))
}

const INTERACTIVE = /:hover\b|:focus\b|:active\b|:focus-visible\b|(?:^|[\s,>+~])a(?:[\s.#:[,+~>]|$)|(?:^|[\s,>+~])input(?:[\s.#:[,+~>]|$)|textarea\b|select\b|button\b|\bsummary\b|\[role=|\[aria-|badge|\.cursor\b|\bcursor\b|link\b|cta\b|btn\b|burger|toggle|is-active|\.active\b|is-on\b|is-open\b/i

export function selectorAllowsCrimson(selector, property) {
  if (property === 'outline' || property === 'caret-color') return true
  if (/^:root\b/.test(selector) || /--[\w-]+\s*:/.test(selector)) return true
  return INTERACTIVE.test(selector)
}

function selectorBefore(src, openBrace) {
  let i = openBrace - 1
  let depth = 0
  while (i >= 0) {
    const ch = src[i]
    if (ch === '}') {
      if (depth === 0) { i += 1; break }
      depth++
    } else if (ch === '{') {
      if (depth === 0) { i += 1; break }
      depth--
    }
    i--
  }
  if (i < 0) i = 0
  return src.slice(i, openBrace).replace(/\s+/g, ' ').trim()
}

function propertyAt(src, index, openBrace) {
  const bodyStart = openBrace + 1
  let semi = src.lastIndexOf(';', index)
  if (semi < bodyStart) semi = bodyStart - 1
  const chunk = src.slice(semi + 1, index)
  const colon = chunk.indexOf(':')
  if (colon < 0) return ''
  return chunk.slice(0, colon).replace(/\s+/g, ' ').trim()
}

export function crimsonUsesInSource(filename, source) {
  const src = stripComments(source)
  const uses = []
  const re = /var\(--crimson\)|#7[Ff]1[Ff]12/g
  let match
  while ((match = re.exec(src))) {
    const lineStart = src.lastIndexOf('\n', match.index) + 1
    const lineEnd = src.indexOf('\n', match.index)
    const line = src.slice(lineStart, lineEnd === -1 ? src.length : lineEnd).trim()
    if (/^--[\w-]+\s*:/.test(line)) continue
    const open = src.lastIndexOf('{', match.index)
    const close = src.lastIndexOf('}', match.index)
    if (open < 0 || open < close) continue
    const selector = selectorBefore(src, open)
    const property = propertyAt(src, match.index, open)
    if (!property || property.startsWith('--')) continue
    if (selectorAllowsCrimson(selector, property)) continue
    uses.push({ file: filename, selector, property })
  }
  return uses
}

export function decorativeCrimson(root = REPO_ROOT) {
  const uses = []
  walk(root, { exts: ['.css'], skipDirs: SKIP_DIRS }, (file) => {
    const rel = relative(root, file)
    uses.push(...crimsonUsesInSource(rel, readFileSync(file, 'utf8')))
  })
  const seen = new Set()
  return uses.filter((use) => {
    const key = `${use.file}\t${use.selector}\t${use.property}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).sort((a, b) => `${a.file}\t${a.selector}\t${a.property}`.localeCompare(`${b.file}\t${b.selector}\t${b.property}`))
}

export function crimsonBaselineKeys(baseline) {
  return new Set(baseline.map((use) => `${use.file}\t${use.selector}\t${use.property}`))
}

const TOKEN_NAMES = ['LOCATION_UPDATE_TOKEN', 'PHOTODUMP_UPDATE_TOKEN', 'BLOB_READ_WRITE_TOKEN']
const TOKEN_SKIP_DIRS = new Set([...SKIP_DIRS, 'api', 'scripts'])

export function sourceLeaksToken(source) {
  return TOKEN_NAMES.some((name) => source.includes(name))
}

export function tokenLeakFiles(root = REPO_ROOT) {
  const found = []
  walk(root, { exts: ['.js', '.html'], skipDirs: TOKEN_SKIP_DIRS }, (file) => {
    if (sourceLeaksToken(readFileSync(file, 'utf8'))) found.push(relative(root, file))
  })
  return found.sort()
}
