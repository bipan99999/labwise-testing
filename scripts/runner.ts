import { existsSync } from 'node:fs'

for (const file of ['.env.development.local', '.env.local', '.env']) {
  if (existsSync(file)) process.loadEnvFile(file)
}

async function main() {
  if (process.argv[2] === 'setup') {
    const [{ setupDatabase }, { pool }] = await Promise.all([import('./setup-db'), import('../lib/db')])
    try {
      await setupDatabase()
    } finally {
      await pool.end()
    }
    return
  }
  if (process.argv[2] === 'seed') {
    await import('./seed-demo')
    return
  }
  throw new Error('Choose either the "setup" or "seed" task.')
}

main().catch((error) => {
  console.error('Command failed:', error instanceof Error ? error.message : 'Unknown error')
  process.exitCode = 1
})
