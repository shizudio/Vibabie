import test from 'node:test'
import assert from 'node:assert/strict'
import { createShippingHandler, latestShipping } from '../api/shipping.js'

const projects = [
  { title: 'Old', href: 'old.html', repo: 'me/old' },
  { title: 'New', href: 'https://new.example', external: true, repo: 'me/new' },
  { title: 'No repo', href: 'none.html' },
  { title: 'Unfinished', href: 'soon.html', repo: 'me/soon', comingSoon: true },
]

function fakeGitHub(repos) {
  const calls = []
  const fetchImpl = async (url, { headers }) => {
    calls.push({ url, headers })
    const name = url.replace('https://api.github.com/repos/', '')
    const info = repos[name]
    if (!info) return { ok: false, json: async () => ({}) }
    return { ok: true, json: async () => info }
  }
  return { fetchImpl, calls }
}

async function request({ repos, env = {}, method = 'GET', load = () => projects } = {}) {
  const gh = fakeGitHub(repos)
  const res = {
    headers: {},
    setHeader(k, v) { this.headers[k] = v },
    status(code) { this.statusCode = code; return this },
    json(v) { this.body = v; return this },
  }
  await createShippingHandler({ env, fetchImpl: gh.fetchImpl, loadProjects: load })({ method, headers: {} }, res)
  return { res, calls: gh.calls }
}

test('the most recently pushed repo wins', async () => {
  const { res } = await request({ repos: {
    'me/old': { pushed_at: '2026-01-01T00:00:00Z' },
    'me/new': { pushed_at: '2026-06-01T00:00:00Z' },
    'me/soon': { pushed_at: '2026-12-01T00:00:00Z' },
  } })
  assert.equal(res.statusCode, 200)
  assert.equal(res.body.title, 'New')
  assert.equal(res.body.external, true)
  assert.match(res.headers['Cache-Control'], /s-maxage=3600/)
})

test('archived and unreachable repos do not count', async () => {
  const { res } = await request({ repos: {
    'me/old': { pushed_at: '2026-01-01T00:00:00Z' },
    'me/new': { pushed_at: '2026-06-01T00:00:00Z', archived: true },
  } })
  assert.equal(res.body.title, 'Old')
})

test('the token is sent only when configured', async () => {
  const a = await request({ repos: {}, env: {} })
  assert.ok(a.calls.every((c) => !c.headers.authorization))
  const b = await request({ repos: {}, env: { GITHUB_TOKEN: 't' } })
  assert.ok(b.calls.every((c) => c.headers.authorization === 'Bearer t'))
})

test('no active repo is a 503, and only GET is allowed', async () => {
  assert.equal((await request({ repos: {} })).res.statusCode, 503)
  assert.equal((await request({ repos: {}, method: 'POST' })).res.statusCode, 405)
})

test('latestShipping ignores entries without a repo or a valid date', () => {
  const pushed = new Map([['me/old', 'not a date'], ['me/new', '2026-06-01T00:00:00Z']])
  assert.equal(latestShipping(projects, pushed).title, 'New')
  assert.equal(latestShipping([], pushed), null)
})

test('every repo in the Design manifest is owner/name', async () => {
  const { readFileSync } = await import('node:fs')
  const manifest = JSON.parse(readFileSync(new URL('../public/work-manifest-v2.json', import.meta.url), 'utf8'))
  for (const p of manifest) if (p.repo !== undefined) assert.match(p.repo, /^[\w.-]+\/[\w.-]+$/, p.title)
})
