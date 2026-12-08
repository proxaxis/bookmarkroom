export const config = {
  port: Number(process.env.PORT || 3000),
  db: {
    host: process.env.DATABASE_HOST || 'localhost',
    port: Number(process.env.DATABASE_PORT || 3306),
    user: process.env.DATABASE_USER || 'root',
    password: process.env.DATABASE_PASSWORD || 'root',
    database: process.env.DATABASE_NAME || 'bookmarkroom',
  },
  jwtSecret: process.env.JWT_SECRET || 'dev-secret-change-me',
  jwtTtlSeconds: 60 * 60 * 24 * 7,
  cookieName: 'br_session',
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    redirectUri: process.env.GOOGLE_REDIRECT_URI || 'http://localhost:5173/auth/callback',
  },
  clientBaseUrl: process.env.CLIENT_BASE_URL || 'http://localhost:5173',
  allowDevPremium: process.env.ALLOW_DEV_PREMIUM === '1',
}
