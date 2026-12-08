import { Hono } from 'hono'

import { pool } from '../db.js'
import { bookmarkTags } from '../lib.js'

// 公開リストの閲覧用 (認証不要)。/api の requireAuth の外にマウントする
export const share = new Hono()

share.get('/:uuid', async (c) => {
  const [rows] = await pool.query(
    'SELECT id, name, created_at FROM lists WHERE share_id = ? AND is_public = 1',
    [c.req.param('uuid')],
  )
  const list = rows[0]
  if (!list) return c.json({ error: 'not_found' }, 404)

  const [folders] = await pool.query(
    'SELECT id, parent_id, name FROM folders WHERE list_id = ? ORDER BY name',
    [list.id],
  )
  const [bookmarks] = await pool.query(
    'SELECT id, folder_id, url, title, memo, created_at FROM bookmarks WHERE list_id = ? ORDER BY id DESC',
    [list.id],
  )
  const tagMap = await bookmarkTags(bookmarks.map((b) => b.id))
  return c.json({
    list,
    folders,
    bookmarks: bookmarks.map((b) => ({ ...b, tags: tagMap[b.id] ?? [] })),
  })
})
