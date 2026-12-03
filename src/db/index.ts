import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { pool?: Pool }

const pool =
  globalForDb.pool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    // Supabase / Neon / Railway need TLS; local Postgres does not.
    // Neon's certificate is verified (sslmode=verify-full in the URL). Local Postgres has no TLS.
    ...(/localhost|127\.0\.0\.1/.test(process.env.DATABASE_URL ?? '') ? { ssl: false } : {}),
  })

if (process.env.NODE_ENV !== 'production') globalForDb.pool = pool

export const db = drizzle(pool, { schema })
export { schema }
