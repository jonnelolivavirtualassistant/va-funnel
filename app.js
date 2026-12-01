// Settings live in config.js
const { web3formsKey, bookingUrl, email } = window.FUNNEL

document.getElementById('year').textContent = new Date().getFullYear()

// With a booking link, the buttons can honestly say "Book".
if (bookingUrl) {
  document.querySelectorAll('[data-cta]').forEach((a) => { a.textContent = 'Book a free 15-min call →' })
  document.querySelector('[data-submit]').textContent = 'Book my free call →'
}

// Recent-build videos play only while on screen (saves data on phones).
const vids = document.querySelectorAll('.proof video')
if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()))
  }, { threshold: 0.4 })
  vids.forEach((v) => io.observe(v))
}

// Mobile sticky button hides once the form is on screen.
const sticky = document.querySelector('.sticky-cta')
const book = document.getElementById('book')
function updateSticky() {
  const r = book.getBoundingClientRect()
  sticky.classList.toggle('is-hidden', r.top < innerHeight * 0.85 && r.bottom > 0)
}
addEventListener('scroll', updateSticky, { passive: true })
updateSticky()

// ── Lead form ──
const form = document.getElementById('lead-form')
const note = document.getElementById('form-note')
const btn = form.querySelector('[data-submit]')
const btnText = btn.textContent
const emailInput = form.querySelector('[name=email]')

// Friendly email check when the visitor leaves the field, with a fix suggestion.
const typos = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmail.co': 'gmail.com', 'yahoo.co': 'yahoo.com', 'hotmial.com': 'hotmail.com', 'outlok.com': 'outlook.com' }
const emailMsg = document.createElement('span')
emailMsg.className = 'field-error'
emailInput.after(emailMsg)
emailInput.addEventListener('blur', () => {
  const v = emailInput.value.trim()
  const domain = v.split('@')[1]
  emailMsg.textContent = !v ? ''
    : !emailInput.checkValidity() ? 'Please enter a valid email, like name@company.com'
    : typos[domain] ? `Did you mean ${v.split('@')[0]}@${typos[domain]}?` : ''
})

function thankYou() {
  window.location.href = 'thank-you.html' + (bookingUrl ? '?book=1' : '')
}

form.addEventListener('submit', async (e) => {
  e.preventDefault()
  if (!form.reportValidity()) return
  const d = Object.fromEntries(new FormData(form))
  const body = `Name: ${d.name}\nEmail: ${d.email}\nNeeds help with: ${d.need}\n\n${d.message || ''}`

  if (!web3formsKey) {
    window.location.href = `mailto:${email}?subject=${encodeURIComponent('Free call request')}&body=${encodeURIComponent(body)}`
    setTimeout(thankYou, 600)
    return
  }

  btn.disabled = true
  btn.textContent = 'Sending…'
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ access_key: web3formsKey, subject: `Free call request: ${d.name}`, name: d.name, email: d.email, message: body }),
    })
    if (!res.ok) throw new Error()
    sessionStorage.setItem('sent', '1')
    thankYou()
  } catch {
    // keep everything they typed; just explain and offer another route
    btn.disabled = false
    btn.textContent = btnText
    note.textContent = `Something went wrong sending that. Try again, or email me at ${email}.`
    note.classList.add('is-error')
  }
})
