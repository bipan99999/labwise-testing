import { pool } from '@/lib/db'

const statements = [
  `CREATE TABLE IF NOT EXISTS public."user" ("id" text PRIMARY KEY, "name" text NOT NULL, "email" text NOT NULL UNIQUE, "emailVerified" boolean NOT NULL DEFAULT false, "image" text, "role" text NOT NULL DEFAULT 'academic_staff', "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now())`,
  `ALTER TABLE public."user" ADD COLUMN IF NOT EXISTS "role" text NOT NULL DEFAULT 'academic_staff'`,
  `CREATE TABLE IF NOT EXISTS public."session" ("id" text PRIMARY KEY, "expiresAt" timestamptz NOT NULL, "token" text NOT NULL UNIQUE, "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(), "ipAddress" text, "userAgent" text, "userId" text NOT NULL REFERENCES public."user"("id") ON DELETE CASCADE)`,
  `CREATE TABLE IF NOT EXISTS public."account" ("id" text PRIMARY KEY, "accountId" text NOT NULL, "providerId" text NOT NULL, "userId" text NOT NULL REFERENCES public."user"("id") ON DELETE CASCADE, "accessToken" text, "refreshToken" text, "idToken" text, "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz, "scope" text, "password" text, "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS public."verification" ("id" text PRIMARY KEY, "identifier" text NOT NULL, "value" text NOT NULL, "expiresAt" timestamptz NOT NULL, "createdAt" timestamptz DEFAULT now(), "updatedAt" timestamptz DEFAULT now())`,
  `CREATE TABLE IF NOT EXISTS public.lab_equipment (id text PRIMARY KEY, "userId" text NOT NULL, identifier text NOT NULL, description text NOT NULL, category text NOT NULL, location text NOT NULL, status text NOT NULL DEFAULT 'available' CHECK (status IN ('available','booked','under_maintenance','out_of_service')), "lastServicedAt" timestamptz, "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(), UNIQUE ("userId", identifier))`,
  `CREATE TABLE IF NOT EXISTS public.lab_bookings (id text PRIMARY KEY, "userId" text NOT NULL, "equipmentId" text NOT NULL, "requesterName" text NOT NULL, purpose text NOT NULL, "startsAt" timestamptz NOT NULL, "endsAt" timestamptz NOT NULL, status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','cancelled','completed')), "createdAt" timestamptz NOT NULL DEFAULT now(), CONSTRAINT booking_time_order CHECK ("endsAt" > "startsAt"))`,
  `CREATE TABLE IF NOT EXISTS public.lab_faults (id text PRIMARY KEY, "userId" text NOT NULL, "equipmentId" text NOT NULL, description text NOT NULL, severity text NOT NULL CHECK (severity IN ('low','medium','high','critical')), status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','in_progress','resolved')), "reporterName" text NOT NULL, "reportedAt" timestamptz NOT NULL DEFAULT now(), "resolvedAt" timestamptz)`,
  `CREATE TABLE IF NOT EXISTS public.lab_maintenance (id text PRIMARY KEY, "userId" text NOT NULL, "equipmentId" text NOT NULL, title text NOT NULL, notes text NOT NULL DEFAULT '', "technicianName" text NOT NULL, "scheduledAt" timestamptz NOT NULL, status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','in_progress','completed','cancelled')), "completedAt" timestamptz, "createdAt" timestamptz NOT NULL DEFAULT now())`,
  `CREATE INDEX IF NOT EXISTS session_user_idx ON public."session" ("userId")`,
  `CREATE INDEX IF NOT EXISTS account_user_idx ON public."account" ("userId")`,
  `CREATE INDEX IF NOT EXISTS verification_identifier_idx ON public."verification" ("identifier")`,
  `CREATE INDEX IF NOT EXISTS lab_equipment_user_idx ON public.lab_equipment ("userId", status)`,
  `CREATE INDEX IF NOT EXISTS lab_bookings_overlap_idx ON public.lab_bookings ("userId", "equipmentId", status, "startsAt", "endsAt")`,
  `CREATE INDEX IF NOT EXISTS lab_faults_user_idx ON public.lab_faults ("userId", status, "reportedAt")`,
  `CREATE INDEX IF NOT EXISTS lab_maintenance_user_idx ON public.lab_maintenance ("userId", status, "scheduledAt")`,
]

export async function setupDatabase() {
  for (const statement of statements) await pool.query(statement)
  console.info(`Database is ready (${statements.length} idempotent schema steps).`)
}

if (process.argv[1] && /(?:^|[/\\])setup-db\.ts$/.test(process.argv[1])) {
  setupDatabase().catch((error) => {
    console.error('Database setup failed:', error instanceof Error ? error.message : 'Unknown error')
    process.exitCode = 1
  }).finally(() => pool.end())
}
