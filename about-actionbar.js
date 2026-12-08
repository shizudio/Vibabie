/**
 * about-actionbar.js — the phone's "Have a chat / About Shina" bar, and the
 * wardrobe it opens.
 *
 * Below 1024px the hero's two actions become a bar fixed to the bottom of the
 * screen (about.css), and each tab opens its own sheet, like the two doors of
 * a wardrobe: "Have a chat" slides in from the left, "About Shina" from the
 * right. Both work from anywhere on the page, and closing one puts the visitor
 * back exactly where they were, because the page underneath never moves.
 *
 * Placement. In the markup the bar and the bio live inside the hero's pinned
 * stage, and a fixed element cannot climb out of the stacking context of a
 * sticky ancestor: every section after the hero painted over them, and the
 * bio opened 1700px above the viewport. So on phones both are moved to the end
 * of <main>, where nothing stacks above them, and put back in place for the
 * desktop layout, which keeps them in the hero.
 *
 * About Shina is the hero's own bio face (about-bio.js still owns its toggle
 * and its pages). Have a chat is the Contact page's form, fetched from
 * contact.html so there is one copy of it; if that fails the tab simply
 * navigates there, as its href always said.
 *
 * The bar also gets out of the way: it tucks down while the page scrolls and
 * comes back once scrolling has stopped.
 *
 * Soft-nav safe: about.html is re-run on every arrival, and <main> (with the
 * bar and sheets in it) is replaced wholesale, so only window and document
 * listeners need cleaning.
 */
import { wireContactForm } from './contact-form.js'

const SETTLE_MS = 260 // scrolling counts as stopped after this long

window.__aboutActionbar?.abort()

const bar = document.querySelector('.about-actions')
const main = document.querySelector('main')
const chatTab = bar?.querySelector('.about-cta')
const aboutTab = document.getElementById('aboutToggle')
const bio = document.getElementById('aboutFaceBio')

if (bar && main) {
  const ac = new AbortController()
  window.__aboutActionbar = ac
  const opts = { signal: ac.signal }
  const phone = window.matchMedia('(max-width: 1023px)')

  // ── Placement ──
  // Comments mark each piece's home in the hero, for the way back.
  const homes = [bar, bio].filter(Boolean).map((el) => {
    const mark = document.createComment('about-wardrobe-home')
    el.before(mark)
    return [el, mark]
  })

  // ── Have a chat ──
  const chat = document.createElement('section')
  chat.className = 'about-chat'
  chat.id = 'aboutChat'
  chat.setAttribute('aria-label', 'Have a chat')
  chat.tabIndex = -1
  const chatOpen = () => chat.classList.contains('is-active')

  let content = null
  const loadChat = () => {
    content ??= fetch('contact.html', { credentials: 'omit' })
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((html) => {
        const page = new DOMParser().parseFromString(html, 'text/html').querySelector('main')
        if (!page?.querySelector('.contact-form')) throw new Error('No form')
        const inner = document.createElement('div')
        inner.className = 'about-chat-inner'
        inner.append(...[...page.children].map((el) => document.importNode(el, true)))
        // The page's entrance animation belongs to a page load, not a sheet.
        inner.querySelectorAll('.fade-up').forEach((el) => el.classList.remove('fade-up'))
        chat.replaceChildren(inner)
        wireContactForm(inner)
      })
      .catch((err) => { content = null; throw err })
    return content
  }

  const label = (tab, open, closed) => {
    if (!tab) return
    tab.textContent = open ? 'Back' : closed
    tab.setAttribute('aria-expanded', String(open))
  }

  // `refocus`: hand focus back to the tab, unless the visitor's focus is
  // already going somewhere else (they pressed the other tab).
  const setChat = (open, refocus = true) => {
    if (open === chatOpen()) return
    chat.classList.toggle('is-active', open)
    label(chatTab, open, 'Have a chat')
    if (open) chat.focus({ preventScroll: true })
    else if (refocus && chat.contains(document.activeElement)) chatTab?.focus({ preventScroll: true })
  }

  const bioOpen = () => aboutTab?.getAttribute('aria-expanded') === 'true'
  // about-bio.js owns the bio's state; closing it is pressing its tab.
  const closeBio = () => { if (bioOpen()) aboutTab.click() }

  if (chatTab) {
    chatTab.setAttribute('aria-controls', 'aboutChat')
    chatTab.addEventListener('click', async (e) => {
      if (!phone.matches) return
      e.preventDefault()
      if (chatOpen()) { setChat(false); return }
      closeBio()
      try {
        await loadChat()
      } catch {
        window.location.href = chatTab.href
        return
      }
      setChat(true)
    }, opts)
  }
  // Opening the other door closes this one.
  aboutTab?.addEventListener('click', () => { if (phone.matches && chatOpen()) setChat(false, false) }, opts)

  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !phone.matches) return
    if (chatOpen()) setChat(false)
    else if (bioOpen()) { aboutTab.click(); aboutTab.focus({ preventScroll: true }) }
  }, opts)

  const place = () => {
    if (phone.matches) {
      for (const [el] of homes) if (el.parentElement !== main) main.append(el)
      if (!chat.isConnected) bar.before(chat)
      // Warm the sheet so the first tap opens it at once.
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1200))
      idle(() => loadChat().catch(() => {}))
    } else {
      setChat(false)
      chat.remove()
      chatTab?.removeAttribute('aria-expanded')
      for (const [el, mark] of homes) if (mark.isConnected && mark.nextSibling !== el) mark.after(el)
      bar.classList.remove('is-tucked')
    }
  }
  place()
  phone.addEventListener('change', place, opts)

  // ── Tuck while scrolling ──
  let timer = 0
  const show = () => bar.classList.remove('is-tucked')
  window.addEventListener('scroll', () => {
    if (!phone.matches || !bar.isConnected) return
    clearTimeout(timer)
    timer = setTimeout(show, SETTLE_MS)
    if (window.scrollY <= 0 || bar.contains(document.activeElement) || chatOpen() || bioOpen()) { show(); return }
    bar.classList.add('is-tucked')
  }, { passive: true, signal: ac.signal })
  bar.addEventListener('focusin', show, opts)
  ac.signal.addEventListener('abort', () => clearTimeout(timer))
}
