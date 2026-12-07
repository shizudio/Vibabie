import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync, unlinkSync, existsSync } from 'node:fs'
import { join } from 'node:path'
import {
  REPO_ROOT,
  MESSAGES,
  fieldNoteProblems,
  fieldNoteCopyProblems,
  creditMarkupProblems,
  indexIgnored,
  italicProblems,
  italicProblemsInSource,
  scrollHijacksInSource,
  scrollHijackFiles,
  unexpectedScrollHijacks,
  SCROLL_HIJACK_ALLOW,
  crimsonUsesInSource,
  decorativeCrimson,
  crimsonBaselineKeys,
  sourceLeaksToken,
  tokenLeakFiles,
} from '../checks/house-rules.js'
import { buildIndex } from '../vite-plugin-field-notes.js'

const baseline = JSON.parse(readFileSync(join(REPO_ROOT, 'checks/crimson-baseline.json'), 'utf8'))

test('published Field Notes satisfy creator, slug, thumbnail, and em dash rules', () => {
  assert.deepEqual(fieldNoteCopyProblems(), [])
  assert.deepEqual(creditMarkupProblems(), [])
  assert.equal(indexIgnored(), true)
})

test('field note checker rejects em dashes, missing credit, hotlinks, and a mismatched slug', () => {
  const bad = {
    slug: 'other',
    title: 'A — title',
    creator: '',
    creatorUrl: '',
    thumb: 'https://example.com/stolen.png',
  }
  const problems = fieldNoteProblems(bad, 'note.json')
  assert.ok(problems.some((problem) => problem.includes(MESSAGES.emDash)))
  assert.ok(problems.some((problem) => problem.includes(MESSAGES.creator)))
  assert.ok(problems.some((problem) => problem.includes(MESSAGES.thumb)))
  assert.ok(problems.some((problem) => problem.includes(MESSAGES.slug)))
  assert.deepEqual(fieldNoteProblems({
    creator: 'Renee Du',
    creatorUrl: 'https://renee-du.github.io/',
    thumb: '/field-notes-media/bouquet.webp',
    title: 'Bouquet',
  }, 'bouquet.json'), [])
})

test('italic backstop holds and a new italic face fails', () => {
  assert.deepEqual(italicProblems(), [])
  const hit = italicProblemsInSource('page.html', 'a { font-style: italic }')
  assert.equal(hit.length, 1)
  assert.match(hit[0], /checks\/house-rules\.js/)
  const font = italicProblemsInSource('page.html', '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;1,500&display=swap">')
  assert.equal(font.length, 1)
  const roman = italicProblemsInSource('page.html', '<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500&display=swap">')
  assert.deepEqual(roman, [])
})

test('scroll hijacks stay inside the existing gesture files', () => {
  const found = scrollHijackFiles()
  for (const name of SCROLL_HIJACK_ALLOW) assert.ok(found.includes(name), name)
  assert.deepEqual(unexpectedScrollHijacks(), [])
  const sample = "el.addEventListener('wheel', (e) => { e.preventDefault() }, { passive: false })"
  const hits = scrollHijacksInSource(sample)
  assert.equal(hits.length, 1)
  assert.match(MESSAGES.scroll, /checks\/house-rules\.js/)
})

test('new decorative crimson fails and current uses stay in the baseline', () => {
  const allowed = crimsonBaselineKeys(baseline)
  const extra = decorativeCrimson().filter((use) => !allowed.has(`${use.file}\t${use.selector}\t${use.property}`))
  assert.deepEqual(extra, [])
  const novel = crimsonUsesInSource('new.css', 'p.lede { color: var(--crimson); }')
  assert.equal(novel.length, 1)
  assert.equal(novel[0].property, 'color')
  assert.equal(crimsonUsesInSource('new.css', 'a.more:hover { color: var(--crimson); }').length, 0)
  assert.match(MESSAGES.crimson, /checks\/house-rules\.js/)
})

test('update tokens are not referenced from browser sources', () => {
  assert.deepEqual(tokenLeakFiles(), [])
  assert.equal(sourceLeaksToken('const LOCATION_UPDATE_TOKEN = "secret"'), true)
  assert.match(MESSAGES.token, /checks\/house-rules\.js/)
})

test('field-note and portrait writers reject a real violation before writing', () => {
  const slug = `house-rules-probe-${process.pid}`
  const notePath = join(REPO_ROOT, 'public', 'field-notes-data', `${slug}.json`)
  const manifest = readFileSync(join(REPO_ROOT, 'public', 'portrait-manifest.json'), 'utf8')
  const cleanup = () => { if (existsSync(notePath)) unlinkSync(notePath) }
  try {
    const dashed = spawnSync(process.execPath, [
      'field-note-new.js',
      '--url', 'https://example.com/probe',
      '--title', 'Probe — Dash',
      '--creator', 'Probe Person',
      '--creator-url', 'https://example.com/probe',
      '--slug', slug,
    ], { cwd: REPO_ROOT, encoding: 'utf8' })
    assert.equal(dashed.status, 1)
    assert.match(dashed.stderr, /checks\/house-rules\.js/)
    assert.equal(existsSync(notePath), false)

    const missing = spawnSync(process.execPath, [
      'field-note-new.js',
      '--url', 'https://example.com/probe',
      '--title', 'Probe Missing Credit',
      '--slug', slug,
    ], { cwd: REPO_ROOT, encoding: 'utf8' })
    assert.equal(missing.status, 1)
    assert.match(missing.stderr, /creator/)
    assert.equal(existsSync(notePath), false)

    const portrait = spawnSync(process.execPath, ['add-portrait.js', '/tmp/not-a-portrait.png'], {
      cwd: REPO_ROOT, encoding: 'utf8',
    })
    assert.equal(portrait.status, 1)
    assert.match(portrait.stderr, /add-portrait\.js/)
    assert.match(portrait.stderr, /--alt/)
    assert.equal(readFileSync(join(REPO_ROOT, 'public', 'portrait-manifest.json'), 'utf8'), manifest)

    writeFileSync(notePath, JSON.stringify({
      title: 'Probe',
      creator: 'Probe Person',
      creatorUrl: 'https://example.com/probe',
      thumb: '',
      sections: { what: 'A — dash' },
    }))
    assert.throws(() => buildIndex(), /checks\/house-rules\.js/)
  } finally {
    cleanup()
    buildIndex()
  }
})
