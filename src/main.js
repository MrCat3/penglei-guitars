import './styles.css'

const LANG_KEY = 'plg-lang'
const toggle = document.querySelector('.nav-toggle')
const nav = document.querySelector('.site-nav')

function currentLang() {
  return document.documentElement.dataset.lang === 'ch' ? 'ch' : 'en'
}

function syncMenuLabel() {
  const label = toggle?.querySelector('.sr-only')
  if (!label) return
  const open = document.body.classList.contains('nav-open')
  const lang = currentLang()
  const attr = open
    ? lang === 'ch'
      ? 'data-close-ch'
      : 'data-close-en'
    : lang === 'ch'
      ? 'data-open-ch'
      : 'data-open-en'
  const text = label.getAttribute(attr)
  if (text) label.textContent = text
}

function applyLang(lang, { writeUrl = false } = {}) {
  const next = lang === 'ch' ? 'ch' : 'en'
  document.documentElement.dataset.lang = next
  document.documentElement.lang = next === 'ch' ? 'zh-Hans' : 'en'
  try {
    localStorage.setItem(LANG_KEY, next)
  } catch {
    /* private mode */
  }

  if (writeUrl) {
    const url = new URL(location.href)
    url.searchParams.set('lang', next)
    history.replaceState(null, '', url)
  }

  const title = document.querySelector('title')
  const titleText = title?.getAttribute(next === 'ch' ? 'data-title-ch' : 'data-title-en')
  if (title && titleText) title.textContent = titleText

  document.querySelectorAll('[data-set-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.getAttribute('data-set-lang') === next))
  })

  const group = document.querySelector('.lang-switch')
  if (group) group.setAttribute('aria-label', next === 'ch' ? '语言' : 'Language')
  if (nav) nav.setAttribute('aria-label', next === 'ch' ? '主导航' : 'Primary')

  document.querySelectorAll('option[data-en]').forEach((option) => {
    const text = option.getAttribute(next === 'ch' ? 'data-ch' : 'data-en') || ''
    option.textContent = text
    option.value = text
  })

  document.querySelectorAll('[data-ph-en]').forEach((field) => {
    const text = field.getAttribute(next === 'ch' ? 'data-ph-ch' : 'data-ph-en') || ''
    field.setAttribute('placeholder', text)
  })

  const langField = document.querySelector('#form-lang')
  if (langField instanceof HTMLInputElement) langField.value = next

  syncMenuLabel()
}

document.querySelectorAll('[data-set-lang]').forEach((button) => {
  button.addEventListener('click', () => {
    applyLang(button.getAttribute('data-set-lang') || 'en', { writeUrl: true })
  })
})

function setNav(open) {
  document.body.classList.toggle('nav-open', open)
  if (!toggle) return
  toggle.setAttribute('aria-expanded', String(open))
  syncMenuLabel()
}

toggle?.addEventListener('click', () => {
  setNav(!document.body.classList.contains('nav-open'))
})

nav?.addEventListener('click', (event) => {
  if (event.target instanceof Element && event.target.closest('a')) setNav(false)
})

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setNav(false)
})

const form = document.querySelector('#inquire-form')
const sendButton = document.querySelector('#send-button')
const sendStatus = document.querySelector('#send-status')

function setStatus(kind) {
  if (!(sendStatus instanceof HTMLElement)) return
  const ch = currentLang() === 'ch'
  sendStatus.hidden = false
  sendStatus.dataset.kind = kind
  if (kind === 'sending') sendStatus.textContent = ch ? '正在发送。' : 'Sending.'
  else if (kind === 'sent') sendStatus.textContent = ch ? '已发送。' : 'Sent.'
  else sendStatus.textContent = ch ? '未能发送。请写信至 inquire@peterguitar.com。' : 'Could not send. Write to inquire@peterguitar.com.'
}

if (form instanceof HTMLFormElement) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return

    const langField = document.querySelector('#form-lang')
    if (langField instanceof HTMLInputElement) langField.value = currentLang()

    if (sendButton instanceof HTMLButtonElement) sendButton.disabled = true
    setStatus('sending')

    try {
      const response = await fetch('/api/inquire', {
        method: 'POST',
        headers: { accept: 'application/json' },
        body: new FormData(form),
      })
      const payload = await response.json().catch(() => null)
      if (response.ok && payload?.ok) {
        setStatus('sent')
        form.reset()
        const langFieldAfter = document.querySelector('#form-lang')
        if (langFieldAfter instanceof HTMLInputElement) langFieldAfter.value = currentLang()
      } else {
        setStatus('failed')
      }
    } catch {
      setStatus('failed')
    } finally {
      if (sendButton instanceof HTMLButtonElement) sendButton.disabled = false
    }
  })
}

applyLang(currentLang())
