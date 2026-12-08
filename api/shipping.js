import { readFileSync } from 'node:fs'

/**
 * GET /api/shipping — what "Currently shipping" on /about points to.
 *
 * The rule: of the projects on the Design page (public/work-manifest-v2.json)
 * that name a GitHub `repo`, the one whose repo was pushed to most recently.
 * Archived repos and unfinished projects (comingSoon) never count. Nothing is
 * hardcoded here: give a Design project a `repo` ("owner/name") and it takes
 * part; take it away and it stops.
 *
 * Private repos are only visible with GITHUB_TOKEN set (a fine-grained token
 * with read-only Metadata on those repos). Without it, only public repos take
 * part. The answer is cached at the edge for an hour.
 */

const MANIFEST = new URL('../public/work-manifest-v2.json', import.meta.url)
const REPO = /^[\w.-]+\/[\w.-]+$/

/** The project with the most recent push. Pure, so it is easy to test. */
export function latestShipping(projects, pushedAt) {
  let best = null
  for (const p of Array.isArray(projects) ? projects : []) {
    if (!p || p.comingSoon || typeof p.repo !== 'string' || typeof p.title !== 'string') continue
    const t = Date.parse(pushedAt.get(p.repo))
    if (!Number.isFinite(t)) continue
    if (!best || t > best.t) best = { p, t }
  }
  if (!best) return null
  return {
    title: best.p.title,
    href: best.p.href || 'work.html',
    external: !!best.p.external,
    pushedAt: new Date(best.t).toISOString(),
  }
}

export function createShippingHandler({
  env = process.env,
  fetchImpl = fetch,
  loadProjects = () => JSON.parse(readFileSync(MANIFEST, 'utf8')),
} = {}) {
  return async (req, res) => {
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET')
      return res.status(405).json({ error: 'Method not allowed' })
    }

    let projects
    try {
      projects = loadProjects()
    } catch {
      res.setHeader('Cache-Control', 'no-store')
      return res.status(500).json({ error: 'Manifest unavailable' })
    }

    const repos = [...new Set((Array.isArray(projects) ? projects : [])
      .map((p) => p?.repo)
      .filter((r) => typeof r === 'string' && REPO.test(r)))]
    const headers = {
      accept: 'application/vnd.github+json',
      'user-agent': 'site-shipping-endpoint',
      'x-github-api-version': '2022-11-28',
    }
    if (env.GITHUB_TOKEN) headers.authorization = `Bearer ${env.GITHUB_TOKEN}`

    const pushedAt = new Map()
    await Promise.all(repos.map(async (repo) => {
      try {
        const resp = await fetchImpl(`https://api.github.com/repos/${repo}`, {
          headers,
          signal: AbortSignal.timeout(4000),
        })
        if (!resp.ok) return // private without a token, renamed, or deleted
        const info = await resp.json()
        if (!info.archived && typeof info.pushed_at === 'string') pushedAt.set(repo, info.pushed_at)
      } catch { /* one slow or failing repo does not sink the answer */ }
    }))

    const latest = latestShipping(projects, pushedAt)
    if (!latest) {
      res.setHeader('Cache-Control', 'public, s-maxage=300')
      return res.status(503).json({ error: 'No active repo found' })
    }
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400')
    return res.status(200).json(latest)
  }
}

export default createShippingHandler()
