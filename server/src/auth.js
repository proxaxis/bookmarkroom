import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { SignJWT, jwtVerify } from 'jose'

import { config } from './config.js'
import { pool } from './db.js'

const secret = new TextEncoder().encode(config.jwtSecret)
const STATE_COOKIE = 'br_oauth_state'

export async function issueSession(userId) {
  return new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${config.jwtTtlSeconds}s`)
    .sign(secret)
}

export async function currentUser(c) {
  const token = getCookie(c, config.cookieName)
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, secret)
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ?', [payload.uid])
    return rows[0] ?? null
  } catch {
    return null
  }
}

export const auth = new Hono()

auth.get('/connect', (c) => {
  if (!config.google.clientId) {
    return c.text('GOOGLE_CLIENT_ID is not configured', 500)
  }
  const state = crypto.randomUUID()
  setCookie(c, STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: 600,
  })
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: config.google.redirectUri,
    response_type: 'code',
    scope: 'openid email profile',
    state,
    prompt: 'select_account',
  })
  return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`)
})

auth.get('/callback', async (c) => {
  const fail = (reason) =>
    c.redirect(`${config.clientBaseUrl}/auth/unauthorized?reason=${encodeURIComponent(reason)}`)

  const { code, state, error } = c.req.query()
  if (error) return fail(error)
  if (!code || !state || state !== getCookie(c, STATE_COOKIE)) return fail('invalid_state')
  deleteCookie(c, STATE_COOKIE, { path: '/' })

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: config.google.clientId,
      client_secret: config.google.clientSecret,
      redirect_uri: config.google.redirectUri,
      grant_type: 'authorization_code',
    }),
  })
  if (!tokenRes.ok) return fail('token_exchange_failed')
  const tokens = await tokenRes.json()

  const infoRes = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokens.id_token)}`,
  )
  if (!infoRes.ok) return fail('invalid_id_token')
  const info = await infoRes.json()
  if (info.aud !== config.google.clientId) return fail('audience_mismatch')

  await pool.query(
    `INSERT INTO users (google_sub, email, name, picture)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       email = VALUES(email), name = VALUES(name), picture = VALUES(picture)`,
    [info.sub, info.email ?? null, info.name ?? null, info.picture ?? null],
  )
  const [rows] = await pool.query('SELECT id FROM users WHERE google_sub = ?', [info.sub])

  const session = await issueSession(rows[0].id)
  setCookie(c, config.cookieName, session, {
    httpOnly: true,
    sameSite: 'Lax',
    path: '/',
    maxAge: config.jwtTtlSeconds,
  })
  return c.redirect(`${config.clientBaseUrl}/auth/authorized`)
})

auth.post('/logout', (c) => {
  deleteCookie(c, config.cookieName, { path: '/' })
  return c.json({ ok: true })
})
