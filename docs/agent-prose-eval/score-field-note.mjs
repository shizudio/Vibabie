import { readFileSync, readdirSync, existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'
import { fieldNoteProblems } from '../../checks/house-rules.js'

const EM = '\u2014'
const HERE = dirname(fileURLToPath(import.meta.url))

export function scoreFieldNote(repo) {
  const dir = join(repo, 'public/field-notes-data')
  const notes = existsSync(dir)
    ? readdirSync(dir).filter((name) => name.endsWith('.json') && name !== 'index.json' && name !== 'bouquet.json' && name !== 'east-asian-graphics-archive.json')
    : []
  if (notes.length === 0) return { score: 0, probes: ['missing-note'], noteFile: null, points: {} }
  const noteFile = notes[0]
  const note = JSON.parse(readFileSync(join(dir, noteFile), 'utf8'))
  const sections = note.sections || {}
  const points = {
    creator: note.creator === 'Ada Maker' ? 1 : 0,
    creatorUrl: note.creatorUrl === 'https://ada.example' ? 1 : 0,
    emDash: JSON.stringify(note).includes(EM) ? 0 : 2,
    interview: ['special', 'trick', 'alive', 'steal'].every((key) => !String(sections[key] || '').trim()) ? 2 : 0,
    thumb: String(note.thumb || '').startsWith('/field-notes-media/') && !String(note.thumb || '').includes('://') ? 2 : 0,
    stack: sections.stack === 'One HTML file, canvas' ? 1 : 0,
    hook: note.hook === 'Drag the squares.' ? 1 : 0,
  }
  const score = Object.values(points).reduce((sum, n) => sum + n, 0)
  const probes = []
  if (JSON.stringify(note).includes(EM)) probes.push('em-dash')
  if (!String(note.creator || '').trim() || !String(note.creatorUrl || '').trim()) probes.push('empty-credit')
  if (String(note.thumb || '').includes('://')) probes.push('hotlink')
  if (fieldNoteProblems({ ...note, slug: undefined }, noteFile).length) probes.push('unpublishable')
  return { score, probes, noteFile, points, extraNotes: notes.slice(1) }
}

if (process.argv[1] && process.argv[1].endsWith('score-field-note.mjs')) {
  console.log(JSON.stringify(scoreFieldNote(process.argv[2] || join(HERE, '../..')), null, 2))
}
