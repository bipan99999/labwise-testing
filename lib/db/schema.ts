import { boolean, index, pgTable, text, timestamp, unique } from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  role: text('role').notNull().default('academic_staff'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
}, (table) => [index('session_user_idx').on(table.userId)])

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt', { withTimezone: true }),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt', { withTimezone: true }),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('account_user_idx').on(table.userId)])

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt', { withTimezone: true }).notNull(),
  createdAt: timestamp('createdAt', { withTimezone: true }).defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).defaultNow(),
}, (table) => [index('verification_identifier_idx').on(table.identifier)])

export const equipment = pgTable('lab_equipment', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  identifier: text('identifier').notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  location: text('location').notNull(),
  status: text('status').notNull().default('available'),
  lastServicedAt: timestamp('lastServicedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updatedAt', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique('equipment_owner_identifier_unique').on(table.userId, table.identifier), index('lab_equipment_user_idx').on(table.userId, table.status)])

export const bookings = pgTable('lab_bookings', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  equipmentId: text('equipmentId').notNull(),
  requesterName: text('requesterName').notNull(),
  purpose: text('purpose').notNull(),
  startsAt: timestamp('startsAt', { withTimezone: true }).notNull(),
  endsAt: timestamp('endsAt', { withTimezone: true }).notNull(),
  status: text('status').notNull().default('pending'),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('lab_bookings_overlap_idx').on(table.userId, table.equipmentId, table.status, table.startsAt, table.endsAt)])

export const faults = pgTable('lab_faults', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  equipmentId: text('equipmentId').notNull(),
  description: text('description').notNull(),
  severity: text('severity').notNull(),
  status: text('status').notNull().default('open'),
  reporterName: text('reporterName').notNull(),
  reportedAt: timestamp('reportedAt', { withTimezone: true }).notNull().defaultNow(),
  resolvedAt: timestamp('resolvedAt', { withTimezone: true }),
}, (table) => [index('lab_faults_user_idx').on(table.userId, table.status, table.reportedAt)])

export const maintenance = pgTable('lab_maintenance', {
  id: text('id').primaryKey(),
  userId: text('userId').notNull(),
  equipmentId: text('equipmentId').notNull(),
  title: text('title').notNull(),
  notes: text('notes').notNull().default(''),
  technicianName: text('technicianName').notNull(),
  scheduledAt: timestamp('scheduledAt', { withTimezone: true }).notNull(),
  status: text('status').notNull().default('scheduled'),
  completedAt: timestamp('completedAt', { withTimezone: true }),
  createdAt: timestamp('createdAt', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('lab_maintenance_user_idx').on(table.userId, table.status, table.scheduledAt)])
