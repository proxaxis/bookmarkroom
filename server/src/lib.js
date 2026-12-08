import { pool } from './db.js'

export async function ownList(userId, listId) {
  const [rows] = await pool.query('SELECT * FROM lists WHERE id = ? AND user_id = ?', [
    listId,
    userId,
  ])
  return rows[0] ?? null
}

export async function ownBookmark(userId, bookmarkId) {
  const [rows] = await pool.query(
    `SELECT b.* FROM bookmarks b
     JOIN lists l ON l.id = b.list_id
     WHERE b.id = ? AND l.user_id = ?`,
    [bookmarkId, userId],
  )
  return rows[0] ?? null
}

export async function ownFolder(userId, folderId) {
  const [rows] = await pool.query(
    `SELECT f.* FROM folders f
     JOIN lists l ON l.id = f.list_id
     WHERE f.id = ? AND l.user_id = ?`,
    [folderId, userId],
  )
  return rows[0] ?? null
}

export async function tagId(name, scope, ownerUserId) {
  const owner = scope === 'personal' ? ownerUserId : null
  const [rows] = await pool.query(
    'SELECT id FROM tags WHERE name = ? AND scope = ? AND owner_user_id <=> ?',
    [name, scope, owner],
  )
  if (rows.length) return rows[0].id
  const [r] = await pool.query('INSERT INTO tags (name, scope, owner_user_id) VALUES (?, ?, ?)', [
    name,
    scope,
    owner,
  ])
  return r.insertId
}

// tags: [{ name, scope: 'personal'|'global' }]
export async function replaceBookmarkTags(bookmarkId, tags, userId) {
  await pool.query('DELETE FROM bookmark_tags WHERE bookmark_id = ?', [bookmarkId])
  for (const t of tags ?? []) {
    const name = String(t.name ?? '').trim()
    if (!name) continue
    const scope = t.scope === 'global' ? 'global' : 'personal'
    const id = await tagId(name, scope, userId)
    await pool.query('INSERT IGNORE INTO bookmark_tags (bookmark_id, tag_id) VALUES (?, ?)', [
      bookmarkId,
      id,
    ])
  }
}

export async function bookmarkTags(bookmarkIds) {
  if (!bookmarkIds.length) return {}
  const [rows] = await pool.query(
    `SELECT bt.bookmark_id, t.id, t.name, t.scope
     FROM bookmark_tags bt JOIN tags t ON t.id = bt.tag_id
     WHERE bt.bookmark_id IN (?)`,
    [bookmarkIds],
  )
  const map = {}
  for (const r of rows) {
    ;(map[r.bookmark_id] ??= []).push({ id: r.id, name: r.name, scope: r.scope })
  }
  return map
}
