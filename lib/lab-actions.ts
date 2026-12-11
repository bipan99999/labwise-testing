'use server'

import { auth } from '@/lib/auth'
import { db, pool } from '@/lib/db'
import { bookings, equipment, faults, maintenance, user } from '@/lib/db/schema'
import { and, desc, eq, gt } from 'drizzle-orm'
import { headers } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { randomUUID } from 'node:crypto'

export type LabRole = 'laboratory_administrator' | 'technician' | 'academic_staff'
export type EquipmentStatus = 'available' | 'booked' | 'under_maintenance' | 'out_of_service'

async function identity() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Please sign in to continue.')
  const [record] = await db.select({ role: user.role }).from(user).where(eq(user.id, session.user.id)).limit(1)
  if (!record) throw new Error('Your account could not be found.')
  return { id: session.user.id, name: session.user.name, role: record.role as LabRole }
}

function requireRole(role: LabRole, allowed: LabRole[]) {
  if (!allowed.includes(role)) throw new Error('Your account does not have permission to do that.')
}

function requiredText(value: unknown, label: string, max = 240) {
  if (typeof value !== 'string') throw new Error(`${label} is required.`)
  const text = value.trim()
  if (!text || text.length > max) throw new Error(`${label} must be between 1 and ${max} characters.`)
  return text
}

function validDate(value: unknown, label: string) {
  if (typeof value !== 'string') throw new Error(`${label} is required.`)
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) throw new Error(`${label} is not a valid date and time.`)
  return date
}

export async function getLabData() {
  const current = await identity()
  const [items, reservations, reports, schedules] = await Promise.all([
    db.select().from(equipment).where(eq(equipment.userId, current.id)).orderBy(equipment.identifier),
    db.select().from(bookings).where(eq(bookings.userId, current.id)).orderBy(desc(bookings.startsAt)),
    db.select().from(faults).where(eq(faults.userId, current.id)).orderBy(desc(faults.reportedAt)),
    db.select().from(maintenance).where(eq(maintenance.userId, current.id)).orderBy(maintenance.scheduledAt),
  ])
  const names = new Map(items.map((item) => [item.id, item.identifier]))
  return {
    user: { id: current.id, name: current.name, role: current.role },
    members: current.role === 'laboratory_administrator'
      ? await db.select({ id: user.id, name: user.name, email: user.email, role: user.role }).from(user).orderBy(user.name)
      : [],
    equipment: items.map((item) => ({ ...item, lastServicedAt: item.lastServicedAt?.toISOString() ?? null, createdAt: item.createdAt.toISOString() })),
    bookings: reservations.map((item) => ({ ...item, equipmentLabel: names.get(item.equipmentId) ?? 'Removed equipment', startsAt: item.startsAt.toISOString(), endsAt: item.endsAt.toISOString(), createdAt: item.createdAt.toISOString() })),
    faults: reports.map((item) => ({ ...item, equipmentLabel: names.get(item.equipmentId) ?? 'Removed equipment', reportedAt: item.reportedAt.toISOString(), resolvedAt: item.resolvedAt?.toISOString() ?? null })),
    maintenance: schedules.map((item) => ({ ...item, equipmentLabel: names.get(item.equipmentId) ?? 'Removed equipment', scheduledAt: item.scheduledAt.toISOString(), completedAt: item.completedAt?.toISOString() ?? null })),
  }
}

export async function addEquipment(input: { identifier: string; description: string; category: string; location: string }) {
  const current = await identity()
  requireRole(current.role, ['laboratory_administrator'])
  const identifier = requiredText(input.identifier, 'Equipment ID', 40)
  const description = requiredText(input.description, 'Description')
  const category = requiredText(input.category, 'Category', 80)
  const location = requiredText(input.location, 'Location', 120)
  try {
    await db.insert(equipment).values({ id: randomUUID(), userId: current.id, identifier, description, category, location })
  } catch (error) {
    if (String(error).includes('identifier')) throw new Error('That equipment ID already exists in your inventory.')
    throw new Error('Could not add equipment. Please try again.')
  }
  revalidatePath('/')
}

export async function updateEquipment(input: { id: string; identifier: string; description: string; category: string; location: string }) {
  const current = await identity()
  requireRole(current.role, ['laboratory_administrator'])
  const identifier = requiredText(input.identifier, 'Equipment ID', 40)
  const description = requiredText(input.description, 'Description')
  const category = requiredText(input.category, 'Category', 80)
  const location = requiredText(input.location, 'Location', 120)
  try {
    const changed = await db.update(equipment).set({ identifier, description, category, location, updatedAt: new Date() }).where(and(eq(equipment.id, input.id), eq(equipment.userId, current.id))).returning({ id: equipment.id })
    if (!changed.length) throw new Error('Equipment was not found.')
  } catch (error) {
    if (error instanceof Error && error.message === 'Equipment was not found.') throw error
    if (String(error).includes('identifier')) throw new Error('That equipment ID already exists in your inventory.')
    throw new Error('Could not update equipment. Please try again.')
  }
  revalidatePath('/')
}

export async function changeEquipmentStatus(input: { id: string; status: EquipmentStatus }) {
  const current = await identity()
  requireRole(current.role, ['laboratory_administrator', 'technician'])
  const allowed: EquipmentStatus[] = ['available', 'booked', 'under_maintenance', 'out_of_service']
  if (!allowed.includes(input.status)) throw new Error('Choose a valid equipment status.')
  const [item] = await db.select().from(equipment).where(and(eq(equipment.id, input.id), eq(equipment.userId, current.id))).limit(1)
  if (!item) throw new Error('Equipment was not found.')
  if (input.status === 'booked') throw new Error('Equipment becomes booked automatically when a reservation is approved.')
  if (input.status === 'under_maintenance' || input.status === 'out_of_service' || input.status === 'available') {
    const future = await db.select({ id: bookings.id }).from(bookings).where(and(
      eq(bookings.userId, current.id), eq(bookings.equipmentId, item.id), eq(bookings.status, 'approved'), gt(bookings.endsAt, new Date()),
    )).limit(1)
    if (future.length) throw new Error('Cancel future bookings before changing this equipment’s availability.')
  }
  await db.update(equipment).set({ status: input.status, updatedAt: new Date() }).where(and(eq(equipment.id, item.id), eq(equipment.userId, current.id)))
  revalidatePath('/')
}

export async function removeEquipment(id: string) {
  const current = await identity()
  requireRole(current.role, ['laboratory_administrator'])
  const [bookingHistory] = await db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.userId, current.id), eq(bookings.equipmentId, id))).limit(1)
  if (bookingHistory) throw new Error('Equipment with reservation history cannot be removed. Mark it out of service instead.')
  const [faultHistory] = await db.select({ id: faults.id }).from(faults).where(and(eq(faults.userId, current.id), eq(faults.equipmentId, id))).limit(1)
  const [maintenanceHistory] = await db.select({ id: maintenance.id }).from(maintenance).where(and(eq(maintenance.userId, current.id), eq(maintenance.equipmentId, id))).limit(1)
  if (faultHistory || maintenanceHistory) throw new Error('Equipment with maintenance or fault history cannot be removed. Mark it out of service instead.')
  await db.delete(equipment).where(and(eq(equipment.id, id), eq(equipment.userId, current.id)))
  revalidatePath('/')
}

export async function createBooking(input: { equipmentId: string; purpose: string; startsAt: string; endsAt: string }) {
  const current = await identity()
  const purpose = requiredText(input.purpose, 'Booking purpose', 500)
  const startsAt = validDate(input.startsAt, 'Start time')
  const endsAt = validDate(input.endsAt, 'End time')
  if (endsAt <= startsAt) throw new Error('End time must be after the start time.')
  if (startsAt <= new Date()) throw new Error('Choose a start time in the future.')
  if (endsAt.getTime() - startsAt.getTime() > 7 * 24 * 60 * 60 * 1000) throw new Error('A single booking cannot be longer than seven days.')
  const client = await pool.connect()
  try {
    await client.query('BEGIN ISOLATION LEVEL SERIALIZABLE')
    const { rows: selected } = await client.query('SELECT id, status FROM public.lab_equipment WHERE id = $1 AND "userId" = $2 FOR UPDATE', [input.equipmentId, current.id])
    if (!selected.length) throw new Error('Equipment was not found in your inventory.')
    if (selected[0].status === 'under_maintenance' || selected[0].status === 'out_of_service') throw new Error('This equipment is unavailable for booking.')
    const { rows: conflicts } = await client.query(
      'SELECT id FROM public.lab_bookings WHERE "userId" = $1 AND "equipmentId" = $2 AND status IN (\'approved\', \'pending\') AND "startsAt" < $4 AND "endsAt" > $3 LIMIT 1',
      [current.id, input.equipmentId, startsAt, endsAt],
    )
    if (conflicts.length) throw new Error('That time overlaps an existing reservation. Choose another time.')
    await client.query(
      'INSERT INTO public.lab_bookings (id, "userId", "equipmentId", "requesterName", purpose, "startsAt", "endsAt", status) VALUES ($1, $2, $3, $4, $5, $6, $7, \'approved\')',
      [randomUUID(), current.id, input.equipmentId, current.name, purpose, startsAt, endsAt],
    )
    await client.query('UPDATE public.lab_equipment SET status = \'booked\', "updatedAt" = now() WHERE id = $1 AND "userId" = $2', [input.equipmentId, current.id])
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    if (error instanceof Error && error.message.startsWith('That time overlaps')) throw error
    if (error instanceof Error && (error.message.includes('unavailable') || error.message.includes('was not found'))) throw error
    throw new Error('The reservation could not be saved. Please try again.')
  } finally {
    client.release()
  }
  revalidatePath('/')
}

export async function cancelBooking(id: string) {
  const current = await identity()
  const [reservation] = await db.select().from(bookings).where(and(eq(bookings.id, id), eq(bookings.userId, current.id))).limit(1)
  if (!reservation || reservation.status !== 'approved' || reservation.endsAt <= new Date()) throw new Error('This reservation can no longer be cancelled.')
  await db.update(bookings).set({ status: 'cancelled' }).where(and(eq(bookings.id, id), eq(bookings.userId, current.id)))
  const [remaining] = await db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.userId, current.id), eq(bookings.equipmentId, reservation.equipmentId), eq(bookings.status, 'approved'), gt(bookings.endsAt, new Date()))).limit(1)
  if (!remaining) await db.update(equipment).set({ status: 'available', updatedAt: new Date() }).where(and(eq(equipment.id, reservation.equipmentId), eq(equipment.userId, current.id), eq(equipment.status, 'booked')))
  revalidatePath('/')
}

export async function reportFault(input: { equipmentId: string; description: string; severity: string }) {
  const current = await identity()
  const description = requiredText(input.description, 'Fault description', 1000)
  if (!['low', 'medium', 'high', 'critical'].includes(input.severity)) throw new Error('Choose a valid severity.')
  const [item] = await db.select().from(equipment).where(and(eq(equipment.id, input.equipmentId), eq(equipment.userId, current.id))).limit(1)
  if (!item) throw new Error('Equipment was not found.')
  await db.insert(faults).values({ id: randomUUID(), userId: current.id, equipmentId: item.id, description, severity: input.severity, reporterName: current.name })
  if (input.severity === 'critical' || input.severity === 'high') {
    await db.update(equipment).set({ status: 'out_of_service', updatedAt: new Date() }).where(and(eq(equipment.id, item.id), eq(equipment.userId, current.id)))
  }
  revalidatePath('/')
}

export async function updateFaultStatus(input: { id: string; status: 'open' | 'in_progress' | 'resolved' }) {
  const current = await identity()
  requireRole(current.role, ['laboratory_administrator', 'technician'])
  if (!['open', 'in_progress', 'resolved'].includes(input.status)) throw new Error('Choose a valid fault status.')
  await db.update(faults).set({ status: input.status, resolvedAt: input.status === 'resolved' ? new Date() : null }).where(and(eq(faults.id, input.id), eq(faults.userId, current.id)))
  revalidatePath('/')
}

export async function scheduleMaintenance(input: { equipmentId: string; title: string; notes: string; technicianName: string; scheduledAt: string }) {
  const current = await identity()
  requireRole(current.role, ['laboratory_administrator', 'technician'])
  const title = requiredText(input.title, 'Maintenance task', 180)
  const notes = (input.notes ?? '').trim().slice(0, 1000)
  const technicianName = requiredText(input.technicianName, 'Technician', 120)
  const scheduledAt = validDate(input.scheduledAt, 'Scheduled time')
  const [item] = await db.select().from(equipment).where(and(eq(equipment.id, input.equipmentId), eq(equipment.userId, current.id))).limit(1)
  if (!item) throw new Error('Equipment was not found.')
  const [activeBooking] = await db.select({ id: bookings.id }).from(bookings).where(and(eq(bookings.userId, current.id), eq(bookings.equipmentId, item.id), eq(bookings.status, 'approved'), gt(bookings.endsAt, new Date()))).limit(1)
  if (activeBooking) throw new Error('Cancel future reservations before scheduling maintenance for this equipment.')
  await db.insert(maintenance).values({ id: randomUUID(), userId: current.id, equipmentId: item.id, title, notes, technicianName, scheduledAt })
  if (item.status !== 'out_of_service') await db.update(equipment).set({ status: 'under_maintenance', updatedAt: new Date() }).where(and(eq(equipment.id, item.id), eq(equipment.userId, current.id)))
  revalidatePath('/')
}

export async function updateMaintenanceStatus(input: { id: string; status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled' }) {
  const current = await identity()
  requireRole(current.role, ['laboratory_administrator', 'technician'])
  if (!['scheduled', 'in_progress', 'completed', 'cancelled'].includes(input.status)) throw new Error('Choose a valid maintenance status.')
  const [item] = await db.select().from(maintenance).where(and(eq(maintenance.id, input.id), eq(maintenance.userId, current.id))).limit(1)
  if (!item) throw new Error('Maintenance task was not found.')
  await db.update(maintenance).set({ status: input.status, completedAt: input.status === 'completed' ? new Date() : null }).where(and(eq(maintenance.id, item.id), eq(maintenance.userId, current.id)))
  if (input.status === 'completed' || input.status === 'cancelled') {
    const [reservation] = await db.select({ id: bookings.id }).from(bookings).where(and(
      eq(bookings.userId, current.id), eq(bookings.equipmentId, item.equipmentId), eq(bookings.status, 'approved'), gt(bookings.endsAt, new Date()),
    )).limit(1)
    const nextStatus = reservation ? 'booked' : 'available'
    await db.update(equipment).set({
      status: nextStatus,
      ...(input.status === 'completed' ? { lastServicedAt: new Date() } : {}),
      updatedAt: new Date(),
    }).where(and(eq(equipment.id, item.equipmentId), eq(equipment.userId, current.id), eq(equipment.status, 'under_maintenance')))
  }
  revalidatePath('/')
}

export async function changeMemberRole(input: { userId: string; role: LabRole }) {
  const current = await identity()
  requireRole(current.role, ['laboratory_administrator'])
  if (input.userId === current.id) throw new Error('You cannot change your own role.')
  if (!['laboratory_administrator', 'technician', 'academic_staff'].includes(input.role)) throw new Error('Choose a valid role.')
  await db.update(user).set({ role: input.role }).where(eq(user.id, input.userId))
  revalidatePath('/')
}

export async function listMembers() {
  const current = await identity()
  requireRole(current.role, ['laboratory_administrator'])
  return db.select({ id: user.id, name: user.name, email: user.email, role: user.role }).from(user).orderBy(user.name)
}
