// "Currently shipping" on /about: the Design project whose repo was pushed to
// most recently, from /api/shipping. The link in the HTML is the fallback,
// kept when the endpoint is offline or unconfigured (and in local dev).
const link = document.querySelector('[data-shipping]')

if (link) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 5000)

  fetch('/api/shipping', { signal: controller.signal, credentials: 'omit' })
    .then((response) => {
      if (!response.ok) throw new Error('Shipping unavailable')
      return response.json()
    })
    .then(({ title, href, external }) => {
      // A soft navigation can replace the page while this request is pending.
      if (!link.isConnected) return
      if (typeof title !== 'string' || !title.trim() || title.length > 80) return
      const safe = typeof href === 'string' &&
        (/^https:\/\/[^\s"'<>]+$/.test(href) || /^[\w./-]+$/.test(href))
      if (!safe) return
      link.textContent = title
      link.href = href
      if (external) {
        link.target = '_blank'
        link.rel = 'noopener'
      } else {
        link.removeAttribute('target')
        link.removeAttribute('rel')
      }
    })
    .catch(() => { /* keep the link already in the page */ })
    .finally(() => clearTimeout(timeout))
}
