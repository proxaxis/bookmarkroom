import { Hono } from 'hono'

import { config } from '../config.js'
import { pool } from '../db.js'

export const billing = new Hono()
export const dev = new Hono()

billing.get('/plans', (c) =>
  c.json([
    {
      id: 'premium',
      name: 'プレミアム',
      price_jpy: 500,
      currency: 'JPY',
      interval: 'month',
      features: ['サイト生存チェック', 'みんなのブックマークランキング', 'AIによるページ概要生成'],
    },
  ]),
)

// TODO: 決済プロバイダ (Stripe等) を後日実装
billing.post('/checkout', (c) =>
  c.json({ error: 'not_implemented', message: '決済機能は後日実装予定です' }, 501),
)

// 開発用: ALLOW_DEV_PREMIUM=1 のときだけ自分のプレミアム状態を切り替えられる
dev.post('/premium', async (c) => {
  if (!config.allowDevPremium) return c.json({ error: 'not_found' }, 404)
  const { enabled } = await c.req.json().catch(() => ({}))
  const value = enabled === undefined ? 1 : enabled ? 1 : 0
  await pool.query('UPDATE users SET is_premium = ? WHERE id = ?', [value, c.get('user').id])
  return c.json({ is_premium: Boolean(value) })
})
