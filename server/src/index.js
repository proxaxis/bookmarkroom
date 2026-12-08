import { serve } from '@hono/node-server'
import { Hono } from 'hono'

import { auth } from './auth.js'
import { config } from './config.js'
import { migrate, waitForDb } from './db.js'
import { requireAuth } from './middleware.js'
import { billing, dev } from './routes/billing.js'
import { bookmarks } from './routes/bookmarks.js'
import { folders } from './routes/folders.js'
import { lists } from './routes/lists.js'
import { premium } from './routes/premium.js'
import { tags } from './routes/tags.js'

const app = new Hono()

app.get('/healthz', (c) => c.json({ ok: true }))
app.route('/auth', auth)

const api = new Hono()
api.use('*', requireAuth)

api.get('/me', (c) => {
  const { id, email, name, picture, is_premium } = c.get('user')
  return c.json({ id, email, name, picture, is_premium: Boolean(is_premium) })
})
api.route('/lists', lists)
api.route('/folders', folders)
api.route('/bookmarks', bookmarks)
api.route('/tags', tags)
api.route('/premium', premium)
api.route('/billing', billing)
api.route('/dev', dev)

app.route('/api', api)

app.notFound((c) => c.json({ error: 'not_found' }, 404))
app.onError((err, c) => {
  console.error(err)
  return c.json({ error: 'internal_error' }, 500)
})

await waitForDb()
await migrate()
serve({ fetch: app.fetch, port: config.port }, (info) =>
  console.log(`bookmarkroom-server listening on :${info.port}`),
)
