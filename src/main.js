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

  syncMenuLabel()
  refreshLetter()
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
const mailto = document.querySelector('#mailto-link')
const letterEl = document.querySelector('#letter')

function composeLetter() {
  if (!(form instanceof HTMLFormElement)) return null
  const data = new FormData(form)
  const ch = currentLang() === 'ch'
  const name = String(data.get('name') || '').trim()
  const body = ch
    ? [
        `姓名: ${name}`,
        `国家或地区: ${String(data.get('country') || '').trim()}`,
        `感兴趣的琴型: ${String(data.get('type') || '').trim()}`,
        `演奏方式: ${String(data.get('style') || '').trim()}`,
        `预算区间: ${String(data.get('budget') || '').trim()}`,
        '',
        '留言:',
        String(data.get('message') || '').trim(),
      ].join('\n')
    : [
        `Name: ${name}`,
        `Country: ${String(data.get('country') || '').trim()}`,
        `Guitar type: ${String(data.get('type') || '').trim()}`,
        `Playing style: ${String(data.get('style') || '').trim()}`,
        `Budget range: ${String(data.get('budget') || '').trim()}`,
        '',
        'Message:',
        String(data.get('message') || '').trim(),
      ].join('\n')
  const subject = ch ? `询价 — ${name}` : `Inquiry — ${name}`
  return {
    subject,
    body,
    letter: `To: yuchsh1988@163.com\nSubject: ${subject}\n\n${body}`,
  }
}

function refreshLetter() {
  const composed = composeLetter()
  if (!composed) return
  if (letterEl) letterEl.textContent = composed.letter
  if (mailto instanceof HTMLAnchorElement) {
    mailto.href = `mailto:yuchsh1988@163.com?subject=${encodeURIComponent(composed.subject)}&body=${encodeURIComponent(composed.body)}`
  }
}

if (form instanceof HTMLFormElement) {
  form.addEventListener('input', refreshLetter)
  form.addEventListener('change', refreshLetter)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (!form.reportValidity()) return
    refreshLetter()
    if (mailto instanceof HTMLAnchorElement) location.href = mailto.href
  })
}

mailto?.addEventListener('click', (event) => {
  if (!(form instanceof HTMLFormElement)) return
  if (!form.reportValidity()) {
    event.preventDefault()
    return
  }
  refreshLetter()
})

applyLang(currentLang())
