import { Hono } from 'hono'

import { pool } from '../db.js'
import { bookmarkTags, ownList, replaceBookmarkTags } from '../lib.js'

export const lists = new Hono()

const toList = (l) => ({ ...l, is_public: Boolean(l.is_public) })

lists.get('/', async (c) => {
  const [rows] = await pool.query(
    `SELECT l.id, l.name, l.is_public, l.share_id, l.created_at,
            (SELECT COUNT(*) FROM bookmarks b WHERE b.list_id = l.id) AS bookmark_count
     FROM lists l WHERE l.user_id = ? ORDER BY l.id`,
    [c.get('user').id],
  )
  return c.json(rows.map(toList))
})

lists.post('/', async (c) => {
  const { name } = await c.req.json()
  if (!name?.trim()) return c.json({ error: 'name_required' }, 400)
  const [r] = await pool.query('INSERT INTO lists (user_id, name) VALUES (?, ?)', [
    c.get('user').id,
    name.trim(),
  ])
  const [rows] = await pool.query('SELECT id, name, created_at FROM lists WHERE id = ?', [
    r.insertId,
  ])
  return c.json(rows[0], 201)
})

lists.get('/:id', async (c) => {
  const list = await ownList(c.get('user').id, c.req.param('id'))
  if (!list) return c.json({ error: 'not_found' }, 404)
  const publicList = toList(list)
  const [folders] = await pool.query(
    'SELECT id, parent_id, name FROM folders WHERE list_id = ? ORDER BY name',
    [list.id],
  )
  const [bookmarks] = await pool.query(
    `SELECT id, folder_id, url, title, memo, created_at, updated_at
     FROM bookmarks WHERE list_id = ? ORDER BY id DESC`,
    [list.id],
  )
  const tagMap = await bookmarkTags(bookmarks.map((b) => b.id))
  return c.json({
    list: publicList,
    folders,
    bookmarks: bookmarks.map((b) => ({ ...b, tags: tagMap[b.id] ?? [] })),
  })
})

lists.patch('/:id', async (c) => {
  const list = await ownList(c.get('user').id, c.req.param('id'))
  if (!list) return c.json({ error: 'not_found' }, 404)
  const { name, is_public } = await c.req.json()
  if (name !== undefined && !name?.trim()) return c.json({ error: 'name_required' }, 400)

  // 公開化のタイミングでUUIDを一度だけ発行し、その後は使い回す
  const shareId = is_public === true && !list.share_id ? crypto.randomUUID() : null

  await pool.query(
    `UPDATE lists SET
       name = COALESCE(?, name),
       is_public = COALESCE(?, is_public),
       share_id = COALESCE(?, share_id)
     WHERE id = ?`,
    [
      name?.trim() ?? null,
      is_public === undefined ? null : is_public ? 1 : 0,
      shareId,
      list.id,
    ],
  )
  const [rows] = await pool.query(
    'SELECT id, name, is_public, share_id, created_at FROM lists WHERE id = ?',
    [list.id],
  )
  return c.json(toList(rows[0]))
})

lists.delete('/:id', async (c) => {
  const list = await ownList(c.get('user').id, c.req.param('id'))
  if (!list) return c.json({ error: 'not_found' }, 404)
  await pool.query('DELETE FROM lists WHERE id = ?', [list.id])
  return c.json({ ok: true })
})

lists.post('/:id/folders', async (c) => {
  const list = await ownList(c.get('user').id, c.req.param('id'))
  if (!list) return c.json({ error: 'not_found' }, 404)
  const { name, parent_id } = await c.req.json()
  if (!name?.trim()) return c.json({ error: 'name_required' }, 400)
  if (parent_id != null) {
    const [p] = await pool.query('SELECT id FROM folders WHERE id = ? AND list_id = ?', [
      parent_id,
      list.id,
    ])
    if (!p.length) return c.json({ error: 'parent_not_found' }, 400)
  }
  const [r] = await pool.query(
    'INSERT INTO folders (list_id, parent_id, name) VALUES (?, ?, ?)',
    [list.id, parent_id ?? null, name.trim()],
  )
  return c.json({ id: r.insertId, parent_id: parent_id ?? null, name: name.trim() }, 201)
})

lists.post('/:id/bookmarks', async (c) => {
  const list = await ownList(c.get('user').id, c.req.param('id'))
  if (!list) return c.json({ error: 'not_found' }, 404)
  const { url, title, memo, folder_id, tags } = await c.req.json()
  if (!url?.trim()) return c.json({ error: 'url_required' }, 400)
  if (folder_id != null) {
    const [f] = await pool.query('SELECT id FROM folders WHERE id = ? AND list_id = ?', [
      folder_id,
      list.id,
    ])
    if (!f.length) return c.json({ error: 'folder_not_found' }, 400)
  }
  const [r] = await pool.query(
    'INSERT INTO bookmarks (list_id, folder_id, url, title, memo) VALUES (?, ?, ?, ?, ?)',
    [list.id, folder_id ?? null, url.trim(), title ?? null, memo ?? null],
  )
  await replaceBookmarkTags(r.insertId, tags, c.get('user').id)
  const tagMap = await bookmarkTags([r.insertId])
  const [rows] = await pool.query(
    'SELECT id, list_id, folder_id, url, title, memo, created_at, updated_at FROM bookmarks WHERE id = ?',
    [r.insertId],
  )
  return c.json({ ...rows[0], tags: tagMap[r.insertId] ?? [] }, 201)
})
