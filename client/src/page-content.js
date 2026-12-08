import { api } from './api.js'

// ページ本文を取得する。
// 1) まずブラウザから直接 fetch (CORS許可サイトなら成功 & DOMParser で高品質に抽出)
// 2) 失敗したらサーバ側のプロキシ (/api/premium/bookmarks/:id/content) にフォールバック
export async function fetchPageContent(bookmark) {
  try {
    const res = await fetch(bookmark.url, { signal: AbortSignal.timeout(8000) })
    const contentType = res.headers.get('content-type') ?? ''
    if (!res.ok || !contentType.includes('text/html')) throw new Error('not_html')
    const html = await res.text()
    const text = extractText(html)
    if (!text) throw new Error('empty')
    return { text, via: 'direct' }
  } catch {
    // CORS等で失敗 → サーバプロキシ
    const data = await api.get(`/api/premium/bookmarks/${bookmark.id}/content`)
    return { text: data.text, via: 'proxy' }
  }
}

function extractText(html, maxChars = 8000) {
  const doc = new DOMParser().parseFromString(html, 'text/html')
  doc.querySelectorAll('script, style, noscript, header, footer, nav').forEach((el) => el.remove())
  return (doc.body?.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, maxChars)
}
