import { Hono } from 'hono'

import { pool } from '../db.js'
import { checkUrl, fetchPageText } from '../fetch-url.js'
import { ownBookmark, ownList } from '../lib.js'
import { requirePremium } from '../middleware.js'

export const premium = new Hono()
premium.use('*', requirePremium)

// ブックマーク1件の生存チェック
premium.post('/bookmarks/:id/check', async (c) => {
  const bookmark = await ownBookmark(c.get('user').id, c.req.param('id'))
  if (!bookmark) return c.json({ error: 'not_found' }, 404)
  const result = await checkUrl(bookmark.url)
  await pool.query(
    'INSERT INTO site_checks (bookmark_id, status_code, ok, error) VALUES (?, ?, ?, ?)',
    [bookmark.id, result.status, result.ok, result.error],
  )
  return c.json({ bookmark_id: bookmark.id, ...result })
})

// リスト内の全ブックマークを生存チェック
premium.post('/lists/:id/check', async (c) => {
  const list = await ownList(c.get('user').id, c.req.param('id'))
  if (!list) return c.json({ error: 'not_found' }, 404)
  const [bookmarks] = await pool.query('SELECT id, url FROM bookmarks WHERE list_id = ?', [
    list.id,
  ])
  const results = await Promise.all(
    bookmarks.map(async (b) => {
      const result = await checkUrl(b.url)
      await pool.query(
        'INSERT INTO site_checks (bookmark_id, status_code, ok, error) VALUES (?, ?, ?, ?)',
        [b.id, result.status, result.ok, result.error],
      )
      return { bookmark_id: b.id, url: b.url, ...result }
    }),
  )
  return c.json(results)
})

// 保存済みのAI概要を取得 (生成はclient側のWebLLMが行う)
premium.get('/bookmarks/:id/summary', async (c) => {
  const bookmark = await ownBookmark(c.get('user').id, c.req.param('id'))
  if (!bookmark) return c.json({ error: 'not_found' }, 404)
  const [rows] = await pool.query(
    'SELECT content, model, generated_at FROM summaries WHERE bookmark_id = ?',
    [bookmark.id],
  )
  if (!rows.length) return c.json({ error: 'not_found' }, 404)
  return c.json({ bookmark_id: bookmark.id, ...rows[0] })
})

// 概要生成の入力用: ページ本文をサーバ側で取得して返す (CORS回避プロキシ)
premium.get('/bookmarks/:id/content', async (c) => {
  const bookmark = await ownBookmark(c.get('user').id, c.req.param('id'))
  if (!bookmark) return c.json({ error: 'not_found' }, 404)
  try {
    const text = await fetchPageText(bookmark.url)
    if (!text) return c.json({ error: 'empty_page' }, 502)
    return c.json({ bookmark_id: bookmark.id, text })
  } catch (e) {
    return c.json({ error: 'fetch_failed', detail: String(e.message ?? e) }, 502)
  }
})

// client (WebLLM) が生成した概要を保存
premium.put('/bookmarks/:id/summary', async (c) => {
  const bookmark = await ownBookmark(c.get('user').id, c.req.param('id'))
  if (!bookmark) return c.json({ error: 'not_found' }, 404)
  const { content, model } = await c.req.json()
  if (!content?.trim()) return c.json({ error: 'content_required' }, 400)
  await pool.query(
    `INSERT INTO summaries (bookmark_id, content, model) VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE content = VALUES(content), model = VALUES(model)`,
    [bookmark.id, content.trim(), model ?? null],
  )
  return c.json({ bookmark_id: bookmark.id, content: content.trim(), model: model ?? null })
})

// 他ユーザも含めたURL保存数ランキング (URL別 / ドメイン別)
premium.get('/ranking', async (c) => {
  const [byUrl] = await pool.query(
    `SELECT url, COUNT(*) AS bookmark_count
     FROM bookmarks GROUP BY url
     ORDER BY bookmark_count DESC, url LIMIT 50`,
  )
  const domains = {}
  for (const row of byUrl) {
    try {
      const host = new URL(row.url).hostname
      domains[host] = (domains[host] ?? 0) + Number(row.bookmark_count)
    } catch {
      // 無効なURLはスキップ
    }
  }
  const byDomain = Object.entries(domains)
    .map(([domain, count]) => ({ domain, bookmark_count: count }))
    .sort((a, b) => b.bookmark_count - a.bookmark_count)
    .slice(0, 50)
  return c.json({ by_url: byUrl, by_domain: byDomain })
})
