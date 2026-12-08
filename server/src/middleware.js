import { currentUser } from './auth.js'

export async function requireAuth(c, next) {
  const user = await currentUser(c)
  if (!user) return c.json({ error: 'unauthorized' }, 401)
  c.set('user', user)
  await next()
}

export async function requirePremium(c, next) {
  const user = c.get('user') ?? (await currentUser(c))
  if (!user) return c.json({ error: 'unauthorized' }, 401)
  if (!user.is_premium) return c.json({ error: 'premium_required' }, 403)
  c.set('user', user)
  await next()
}
