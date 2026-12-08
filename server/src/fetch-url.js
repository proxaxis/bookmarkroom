export async function fetchPageText(url, maxChars = 8000) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 15000)
  try {
    const res = await fetch(url, {
      signal: ctrl.signal,
      redirect: 'follow',
      headers: { 'user-agent': 'bookmarkroom-bot (+https://localhost)' },
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const html = await res.text()
    return htmlToText(html).slice(0, maxChars)
  } finally {
    clearTimeout(timer)
  }
}

export async function checkUrl(url) {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 10000)
  try {
    let res
    try {
      res = await fetch(url, { method: 'HEAD', signal: ctrl.signal, redirect: 'follow' })
      if (res.status === 405 || res.status === 501) {
        res = await fetch(url, { signal: ctrl.signal, redirect: 'follow' })
      }
    } catch {
      res = await fetch(url, { signal: ctrl.signal, redirect: 'follow' })
    }
    return { ok: res.status < 400, status: res.status, error: null }
  } catch (e) {
    return { ok: false, status: null, error: e.cause?.code ?? e.message ?? 'fetch_failed' }
  } finally {
    clearTimeout(timer)
  }
}

function htmlToText(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}
