import { Hono } from 'hono'

import { pool } from '../db.js'
import { ownFolder } from '../lib.js'

export const folders = new Hono()

folders.patch('/:id', async (c) => {
  const folder = await ownFolder(c.get('user').id, c.req.param('id'))
  if (!folder) return c.json({ error: 'not_found' }, 404)
  const { name, parent_id } = await c.req.json()
  if (name !== undefined && !name?.trim()) return c.json({ error: 'name_required' }, 400)

  if (parent_id != null) {
    if (Number(parent_id) === folder.id) return c.json({ error: 'invalid_parent' }, 400)
    const [p] = await pool.query('SELECT id FROM folders WHERE id = ? AND list_id = ?', [
      parent_id,
      folder.list_id,
    ])
    if (!p.length) return c.json({ error: 'parent_not_found' }, 400)
  }
  await pool.query(
    `UPDATE folders SET
       name = COALESCE(?, name),
       parent_id = CASE WHEN ? THEN ? ELSE parent_id END
     WHERE id = ?`,
    [name?.trim() ?? null, parent_id !== undefined, parent_id ?? null, folder.id],
  )
  const [rows] = await pool.query('SELECT id, parent_id, name FROM folders WHERE id = ?', [
    folder.id,
  ])
  return c.json(rows[0])
})

folders.delete('/:id', async (c) => {
  const folder = await ownFolder(c.get('user').id, c.req.param('id'))
  if (!folder) return c.json({ error: 'not_found' }, 404)
  // 子フォルダは FK CASCADE、ブックマークは folder_id が NULL になる
  await pool.query('DELETE FROM folders WHERE id = ?', [folder.id])
  return c.json({ ok: true })
})
