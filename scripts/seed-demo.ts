import { randomUUID } from 'node:crypto'
import { auth } from '@/lib/auth'
import { db, pool } from '@/lib/db'
import { account as accountTable, bookings, equipment, faults, maintenance, user } from '@/lib/db/schema'
import { and, eq } from 'drizzle-orm'
import { setupDatabase } from './setup-db'

const demoPassword = 'Labwise123!'
const accounts = [
  { email: 'admin@labwise.com', legacyEmail: 'admin@labwise.demo', name: 'Avery Bennett', role: 'laboratory_administrator' },
  { email: 'tech@labwise.com', legacyEmail: 'tech@labwise.demo', name: 'Jordan Lee', role: 'technician' },
  { email: 'staff@labwise.com', legacyEmail: 'staff@labwise.demo', name: 'Morgan Ellis', role: 'academic_staff' },
] as const

const sampleEquipment = [
  { identifier: 'MIC-042', description: 'Confocal microscope', category: 'Microscopy', location: 'Science building · Lab 2.14', status: 'booked' },
  { identifier: 'PCR-018', description: 'Thermal cycler', category: 'Molecular biology', location: 'Biology block · Room 1.08', status: 'available' },
  { identifier: 'SPC-011', description: 'UV-Vis spectrophotometer', category: 'Analytical', location: 'Chemistry wing · Lab 3.02', status: 'available' },
  { identifier: 'CEN-027', description: 'Refrigerated centrifuge', category: 'Sample preparation', location: 'Science building · Lab 2.06', status: 'under_maintenance' },
  { identifier: 'HPLC-006', description: 'High-performance liquid chromatograph', category: 'Analytical', location: 'Chemistry wing · Lab 3.12', status: 'out_of_service' },
  { identifier: 'BAL-033', description: 'Analytical balance', category: 'Measurement', location: 'Teaching lab · Room 1.21', status: 'available' },
] as const

async function main() {
  await setupDatabase()
  const authContext = await auth.$context
  for (const account of accounts) {
    const [existing] = await db.select({ id: user.id }).from(user).where(eq(user.email, account.email)).limit(1)
    const [legacy] = existing
      ? []
      : await db.select({ id: user.id }).from(user).where(eq(user.email, account.legacyEmail)).limit(1)
    let userId = existing?.id ?? legacy?.id
    if (!userId) {
      await auth.api.signUpEmail({ body: { name: account.name, email: account.email, password: demoPassword } })
      const [created] = await db.select({ id: user.id }).from(user).where(eq(user.email, account.email)).limit(1)
      if (!created) throw new Error(`Better Auth did not create ${account.email}.`)
      userId = created.id
    } else if (legacy) {
      await db.update(user).set({ email: account.email }).where(eq(user.id, userId))
    }
    const hashedPassword = await authContext.password.hash(demoPassword)
    await db.update(accountTable).set({ password: hashedPassword, updatedAt: new Date() }).where(and(eq(accountTable.userId, userId), eq(accountTable.providerId, 'credential')))
    await db.update(user).set({ name: account.name, role: account.role }).where(eq(user.id, userId))
    const [firstEquipment] = await db.select({ id: equipment.id }).from(equipment).where(eq(equipment.userId, userId)).limit(1)
    if (firstEquipment) continue

    const now = new Date()
    const seeded = sampleEquipment.map((item, index) => ({
      id: randomUUID(), userId, ...item,
      lastServicedAt: index === 1 || index === 2 ? new Date(now.getTime() - 1000 * 60 * 60 * 24 * (18 + index * 7)) : null,
      createdAt: now, updatedAt: now,
    }))
    await db.insert(equipment).values(seeded)
    const bookingStart = new Date(now.getTime() + 1000 * 60 * 60 * 24 * 3)
    await db.insert(bookings).values([
      { id: randomUUID(), userId, equipmentId: seeded[0].id, requesterName: account.name, purpose: 'Fluorescence imaging for cell culture study', startsAt: bookingStart, endsAt: new Date(bookingStart.getTime() + 2 * 60 * 60 * 1000), status: 'approved' },
      { id: randomUUID(), userId, equipmentId: seeded[2].id, requesterName: 'Dr. Riley Carter', purpose: 'Absorbance measurements for undergraduate practical', startsAt: new Date(bookingStart.getTime() + 24 * 60 * 60 * 1000), endsAt: new Date(bookingStart.getTime() + 26 * 60 * 60 * 1000), status: 'approved' },
    ])
    await db.insert(faults).values([
      { id: randomUUID(), userId, equipmentId: seeded[4].id, description: 'Pressure reading is unstable during the gradient run; paused use and retained the sample log.', severity: 'high', status: 'open', reporterName: 'Morgan Ellis', reportedAt: new Date(now.getTime() - 1000 * 60 * 60 * 7) },
      { id: randomUUID(), userId, equipmentId: seeded[3].id, description: 'Rotor takes longer than expected to reach set speed. Please inspect before next session.', severity: 'medium', status: 'in_progress', reporterName: 'Avery Bennett', reportedAt: new Date(now.getTime() - 1000 * 60 * 60 * 31) },
    ])
    await db.insert(maintenance).values([
      { id: randomUUID(), userId, equipmentId: seeded[3].id, title: 'Inspect rotor and balance sensor', notes: 'Check calibration before returning to service.', technicianName: 'Jordan Lee', scheduledAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 2), status: 'scheduled' },
      { id: randomUUID(), userId, equipmentId: seeded[1].id, title: 'Quarterly temperature calibration', notes: 'Confirm block uniformity and update service log.', technicianName: 'Jordan Lee', scheduledAt: new Date(now.getTime() + 1000 * 60 * 60 * 24 * 8), status: 'scheduled' },
      { id: randomUUID(), userId, equipmentId: seeded[5].id, title: 'Annual accuracy check', notes: '', technicianName: 'Jordan Lee', scheduledAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 52), status: 'completed', completedAt: new Date(now.getTime() - 1000 * 60 * 60 * 24 * 50) },
    ])
  }

  console.info('\nLabwise demo accounts (password: Labwise123!)')
  for (const account of accounts) console.info(`${account.role}\n  email: ${account.email}`)
}

main().catch((error) => {
  console.error('Demo seeding failed:', error instanceof Error ? error.message : 'Unknown error')
  process.exitCode = 1
}).finally(() => pool.end())
