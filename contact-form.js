/**
 * contact-form.js — sends the note form, shared by contact.html and the
 * "Have a chat" sheet on the About page.
 *
 * `root` holds one .contact-form, its .success-state, and anything else that
 * should step aside once the note is sent (the divider and channels).
 */
export function wireContactForm(root) {
  const form = root.querySelector('.contact-form')
  const successState = root.querySelector('.success-state')
  const submitBtn = form?.querySelector('.submit-btn')
  const submitText = form?.querySelector('.submit-text')
  if (!form || !submitBtn || !submitText || form.dataset.wired) return
  form.dataset.wired = '1'

  const showError = (msg) => {
    submitBtn.disabled = false
    submitText.textContent = 'Send note'
    form.querySelector('.form-error')?.remove()
    const err = document.createElement('p')
    err.className = 'form-error'
    err.textContent = msg
    submitBtn.insertAdjacentElement('beforebegin', err)
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault()
    submitBtn.disabled = true
    submitText.textContent = 'Sending…'
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json' },
      })
      if (res.ok) {
        form.style.display = 'none'
        successState?.setAttribute('aria-hidden', 'false')
        root.querySelectorAll('.contact-form ~ .divider, .channels').forEach((el) => {
          el.style.display = 'none'
        })
      } else {
        const data = await res.json().catch(() => null)
        showError(data?.errors?.map((x) => x.message).join(', ') || 'Something went wrong.')
      }
    } catch {
      showError('Network error — try emailing directly.')
    }
  })
}
