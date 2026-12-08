import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import mysql from 'mysql2/promise'

import { config } from './config.js'

export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  // caching_sha2_password 用 (開発環境・ローカルネットワーク前提)
  allowPublicKeyRetrieval: true,
})

export async function waitForDb(retries = 30) {
  for (let i = 0; i < retries; i++) {
    try {
      await pool.query('SELECT 1')
      return
    } catch {
      await new Promise((r) => setTimeout(r, 2000))
    }
  }
  throw new Error('database not reachable')
}

export async function migrate() {
  const schemaPath = fileURLToPath(new URL('../schema.sql', import.meta.url))
  const sql = await readFile(schemaPath, 'utf8')
  const statements = sql
    .split(/;\s*\n/)
    .map((s) => s.trim())
    .filter(Boolean)
  for (const stmt of statements) {
    await pool.query(stmt)
  }

  // 既存DB向けのカラム追加 (MySQLは ADD COLUMN IF NOT EXISTS 非対応)
  const [cols] = await pool.query(
    `SELECT COLUMN_NAME FROM information_schema.COLUMNS
     WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'lists'`,
  )
  const names = new Set(cols.map((c) => c.COLUMN_NAME))
  if (!names.has('is_public')) {
    await pool.query('ALTER TABLE lists ADD COLUMN is_public TINYINT(1) NOT NULL DEFAULT 0')
  }
  if (!names.has('share_id')) {
    await pool.query('ALTER TABLE lists ADD COLUMN share_id CHAR(36) NULL')
    await pool.query('ALTER TABLE lists ADD UNIQUE KEY uq_lists_share_id (share_id)')
  }
}
