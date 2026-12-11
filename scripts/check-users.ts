import { Pool } from 'pg'
import * as schema from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
})

async function main() {
  const users = await db.select().from(schema.user)
  console.log('Users in database:', users.length)
  for (const u of users) {
    console.log(`  id: ${u.id}, email: ${u.email}, name: ${u.name}, role: ${u.role}`)
  }

  const accounts = await db.select().from(schema.account)
  console.log('\nAccounts in database:', accounts.length)
  for (const a of accounts) {
    console.log(`  userId: ${a.userId}, providerId: ${a.providerId}, accountId: ${a.accountId}, hasPassword: !!a.password}`)
  }

  await pool.end()
}

main().catch(console.error)
