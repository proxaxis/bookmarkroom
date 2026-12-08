import { Hono } from 'hono'

import { pool } from '../db.js'

export const tags = new Hono()

// 自分の個人タグ + 全体タグ。usage_count はブックマークへの付与数
tags.get('/', async (c) => {
  const [rows] = await pool.query(
    `SELECT t.id, t.name, t.scope, COUNT(bt.bookmark_id) AS usage_count
     FROM tags t
     LEFT JOIN bookmark_tags bt ON bt.tag_id = t.id
     WHERE (t.scope = 'personal' AND t.owner_user_id = ?) OR t.scope = 'global'
     GROUP BY t.id
     ORDER BY t.scope DESC, t.name`,
    [c.get('user').id],
  )
  return c.json(rows)
})
