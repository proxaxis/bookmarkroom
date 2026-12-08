import { Hono } from 'hono'

import { pool } from '../db.js'
import { bookmarkTags, ownBookmark, replaceBookmarkTags } from '../lib.js'

export const bookmarks = new Hono()

bookmarks.patch('/:id', async (c) => {
  const bookmark = await ownBookmark(c.get('user').id, c.req.param('id'))
  if (!bookmark) return c.json({ error: 'not_found' }, 404)
  const { url, title, memo, folder_id, tags } = await c.req.json()

  if (folder_id !== undefined && folder_id !== null) {
    const [f] = await pool.query('SELECT id FROM folders WHERE id = ? AND list_id = ?', [
      folder_id,
      bookmark.list_id,
    ])
    if (!f.length) return c.json({ error: 'folder_not_found' }, 400)
  }
  if (url !== undefined && !url?.trim()) return c.json({ error: 'url_required' }, 400)

  await pool.query(
    `UPDATE bookmarks SET
       url = COALESCE(?, url),
       title = ?,
       memo = ?,
       folder_id = CASE WHEN ? THEN ? ELSE folder_id END
     WHERE id = ?`,
    [
      url?.trim() ?? null,
      title === undefined ? bookmark.title : title,
      memo === undefined ? bookmark.memo : memo,
      folder_id !== undefined,
      folder_id ?? null,
      bookmark.id,
    ],
  )
  if (tags !== undefined) await replaceBookmarkTags(bookmark.id, tags, c.get('user').id)

  const [rows] = await pool.query(
    'SELECT id, list_id, folder_id, url, title, memo, created_at, updated_at FROM bookmarks WHERE id = ?',
    [bookmark.id],
  )
  const tagMap = await bookmarkTags([bookmark.id])
  return c.json({ ...rows[0], tags: tagMap[bookmark.id] ?? [] })
})

bookmarks.delete('/:id', async (c) => {
  const bookmark = await ownBookmark(c.get('user').id, c.req.param('id'))
  if (!bookmark) return c.json({ error: 'not_found' }, 404)
  await pool.query('DELETE FROM bookmarks WHERE id = ?', [bookmark.id])
  return c.json({ ok: true })
})
