import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const url = process.env.DATABASE_URL
if (!url) {
  // Without this, pg silently falls back to localhost:5432 and every query fails with ECONNREFUSED.
  throw new Error('DATABASE_URL is not set. Copy .env.example to .env, fill it in, then restart `npm run dev`.')
}

// In dev the pool is cached across hot reloads. Rebuild it if the connection string changed
// (e.g. .env was edited while the server was running), otherwise the stale pool keeps failing.
const globalForDb = globalThis as unknown as { pool?: Pool; poolUrl?: string }

if (globalForDb.pool && globalForDb.poolUrl !== url) {
  void globalForDb.pool.end().catch(() => {})
  globalForDb.pool = undefined
}

const pool =
  globalForDb.pool ??
  new Pool({
    connectionString: url,
    max: 10,
    // Supabase / Neon / Railway need TLS; local Postgres does not.
    // Neon's certificate is verified (sslmode=verify-full in the URL). Local Postgres has no TLS.
    ...(/localhost|127\.0\.0\.1/.test(url) ? { ssl: false } : {}),
  })

if (process.env.NODE_ENV !== 'production') {
  globalForDb.pool = pool
  globalForDb.poolUrl = url
}

export const db = drizzle(pool, { schema })
export { schema }
