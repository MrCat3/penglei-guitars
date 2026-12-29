const TO = 'yuchsh1988@163.com'
const FROM = { address: 'noreply@peterguitar.com', name: 'Peter Guitar' }

const LIMITS = {
  name: 120,
  email: 200,
  country: 120,
  series: 160,
  type: 160,
  style: 160,
  budget: 160,
  message: 4000,
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

function clip(value, max) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, max)
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= LIMITS.email
}

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

async function readFields(request) {
  const type = request.headers.get('content-type') || ''
  if (type.includes('application/json')) {
    const data = await request.json()
    return data && typeof data === 'object' ? data : {}
  }
  const form = await request.formData()
  return Object.fromEntries(form.entries())
}

function compose(fields) {
  const lang = fields.lang === 'ch' ? 'ch' : 'en'
  const name = clip(fields.name, LIMITS.name)
  const email = clip(fields.email, LIMITS.email)
  const country = clip(fields.country, LIMITS.country)
  const series = clip(fields.series, LIMITS.series) || (lang === 'ch' ? '尚未确定' : 'Not sure yet')
  const type = clip(fields.type, LIMITS.type)
  const style = clip(fields.style, LIMITS.style)
  const budget = clip(fields.budget, LIMITS.budget)
  const message = clip(fields.message, LIMITS.message)

  if (!name || !country || !type || message.length < 8 || !isEmail(email)) {
    return { error: 'invalid' }
  }

  const subject = lang === 'ch' ? `询价 — ${name}` : `Inquiry — ${name}`
  const text =
    lang === 'ch'
      ? [
          `姓名: ${name}`,
          `邮箱: ${email}`,
          `国家或地区: ${country}`,
          `定制系列: ${series}`,
          `感兴趣的琴型: ${type}`,
          ...(style ? [`演奏方式: ${style}`] : []),
          ...(budget ? [`预算: ${budget}`] : []),
          '',
          '留言:',
          message,
        ].join('\n')
      : [
          `Name: ${name}`,
          `Email: ${email}`,
          `Country: ${country}`,
          `Series: ${series}`,
          `Body shape: ${type}`,
          ...(style ? [`Playing style: ${style}`] : []),
          ...(budget ? [`Budget: ${budget}`] : []),
          '',
          'Message:',
          message,
        ].join('\n')

  const html = `<pre style="font:14px/1.5 sans-serif;white-space:pre-wrap">${escapeHtml(text)}</pre>`
  return { name, email, subject, text, html }
}

async function sendWithBinding(env, mail) {
  if (!env.EMAIL || typeof env.EMAIL.send !== 'function') return null
  const result = await env.EMAIL.send({
    to: TO,
    from: { email: FROM.address, name: FROM.name },
    replyTo: { email: mail.email, name: mail.name },
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
  })
  return { ok: true, id: result?.messageId || null }
}

async function sendWithRest(env, mail) {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID
  const token = env.CLOUDFLARE_EMAIL_TOKEN
  if (!accountId || !token) return null

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/email/sending/send`,
    {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({
        to: TO,
        from: FROM,
        reply_to: { address: mail.email, name: mail.name },
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
      }),
    },
  )

  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload?.success) {
    const code = payload?.errors?.[0]?.message || `http_${response.status}`
    const error = new Error(code)
    error.code = code
    throw error
  }

  const bounced = payload.result?.permanent_bounces || []
  if (bounced.includes(TO)) {
    const error = new Error('bounced')
    error.code = 'bounced'
    throw error
  }

  return { ok: true, id: payload.result?.message_id || null }
}

export async function onRequest(context) {
  const { request, env } = context
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204 })
  }
  if (request.method !== 'POST') {
    return json({ ok: false, error: 'method' }, 405)
  }

  const site = request.headers.get('Sec-Fetch-Site')
  if (site && site !== 'same-origin' && site !== 'none') {
    return json({ ok: false, error: 'forbidden' }, 403)
  }

  let fields
  try {
    fields = await readFields(request)
  } catch {
    return json({ ok: false, error: 'invalid' }, 400)
  }

  if (clip(fields.company, 80)) {
    return json({ ok: true })
  }

  const mail = compose(fields)
  if (mail.error) return json({ ok: false, error: 'invalid' }, 400)

  try {
    const sent = (await sendWithBinding(env, mail)) || (await sendWithRest(env, mail))
    if (!sent) {
      console.error('inquire send is not configured')
      return json({ ok: false, error: 'unconfigured' }, 503)
    }
    return json({ ok: true })
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? error.code : 'send_failed'
    console.error('inquire send failed', code)
    return json({ ok: false, error: 'send_failed' }, 502)
  }
}
