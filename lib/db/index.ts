import { drizzle } from 'drizzle-orm/node-postgres'
import { Pool } from 'pg'
import * as schema from './schema'

const globalForDb = globalThis as unknown as { labPool?: Pool }

export const pool = globalForDb.labPool ?? new Pool({
  connectionString: process.env.DATABASE_URL,
  ...(process.env.DATABASE_URL?.includes('neon.tech')
    ? { ssl: { rejectUnauthorized: false } }
    : {}),
})
if (process.env.NODE_ENV !== 'production') globalForDb.labPool = pool

export const db = drizzle(pool, { schema })
