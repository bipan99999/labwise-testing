# Labwise

A laboratory equipment and maintenance management app for university teaching and research labs. Built with Next.js, Better Auth, Drizzle and PostgreSQL/Neon.

## Features

- Equipment inventory with search, editing, removal and live availability status.
- Equipment reservations with server-side overlap checks and transactional booking writes.
- Fault reports with severity, reporter and lifecycle tracking.
- Technician-assigned maintenance scheduling with overdue indicators.
- Three roles: laboratory administrator, technician and academic staff.
- Reports for utilization, reservations, service and outstanding faults.
- Responsive dashboard with light/dark themes and server-protected operations.
- Synthetic demo records and three role-specific demo accounts.

## Run locally

1. Install Node.js 20.12+ and pnpm, then install the project dependencies:

   ```sh
   pnpm install
   ```

2. Set up a PostgreSQL-compatible database (Neon is used by the hosted project). Add a local `.env` file with:

   ```env
   DATABASE_URL=postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require
   BETTER_AUTH_SECRET=<a unique random value of at least 32 characters>
   ```

   Keep `.env` out of version control. In v0, the Neon integration supplies `DATABASE_URL` and the project environment supplies `BETTER_AUTH_SECRET`.

3. Create the tables and indexes, then seed demo users and records:

   ```sh
   pnpm db:setup
   pnpm seed:demo
   ```

   The seed command creates or refreshes three sample accounts (`admin@labwise.com`, `tech@labwise.com`, and `staff@labwise.com`) and realistic synthetic inventory, booking, fault and maintenance records. All three demo accounts use the password `Labwise123!`. Re-running the seeder migrates the previous `@labwise.demo` demo email addresses and resets only these demo accounts to that password; it does not change existing sample records.

4. Start the development server:

   ```sh
   pnpm dev
   ```

   Open `http://localhost:3000`. New self-registered accounts receive academic staff access; a laboratory administrator can adjust member roles from **Team & access**.

## Security and data

- Authentication is email + password using Better Auth; passwords are stored as Better Auth hashes, never in plaintext.
- New accounts default to academic staff. Role changes are checked on the server.
- Laboratory records are queried and mutated within the signed-in account's scope. Never use real personal or production data in the demo workspace.
- Booking overlap checks are serialized against the equipment row and reject time conflicts.
- The demo credentials are synthetic and generated locally at seed time; do not seed public production environments.

## Project structure

- `app/` — protected dashboard, authentication routes, and API handler.
- `components/` — dashboard and authentication UI.
- `lib/auth.ts` — Better Auth config and trusted origins.
- `lib/db/` — PostgreSQL pool and Drizzle schema.
- `lib/lab-actions.ts` — validated server operations and role checks.
- `scripts/setup-db.ts` — idempotent PostgreSQL schema setup.
- `scripts/seed-demo.ts` — synthetic demo account and record seeder.
- `tests/` — automated test suite (unit, integration, E2E).
- `.github/workflows/ci.yml` — GitHub Actions CI pipeline.

---

# Testing

## Testing Tools

| Tool | Purpose |
|------|---------|
| **Vitest** | Unit and integration tests for server-side logic |
| **jsdom** | DOM test environment for component tests |
| **Playwright** | End-to-end browser automation tests |
| **TypeScript** (`tsc --noEmit`) | Static type checking |
| **GitHub Actions** | Continuous Integration pipeline |

## How to Run Tests

### Install test dependencies (one-time)

```sh
pnpm add -D vitest @vitest/ui jsdom @playwright/test
```

### Run all tests

```sh
pnpm test
```

### Run unit and integration tests only

```sh
pnpm test:unit
```

### Run E2E tests only

```sh
pnpm test:e2e
```

### Run type checking / linting

```sh
pnpm lint
pnpm typecheck
```

## Test Categories

### 1. Unit Tests (`tests/unit/lab-actions-validation.test.ts`)

Tests individual validation functions and business logic through the exported server actions:

| Test Area | Coverage |
|-----------|----------|
| `requiredText` validation | Empty, whitespace, null, max length (40/80/120/240 chars), valid inputs |
| `validDate` validation | Invalid date strings, past dates, end before start, >7 day bookings, empty purpose |
| `reportFault` validation | Empty description, invalid severity, >1000 char descriptions, all 4 severity levels |
| `scheduleMaintenance` validation | Empty title/technician, invalid dates, >180 char titles |
| `changeMemberRole` validation | Self-role change rejection, invalid role values |

**Status: Ready to run (requires vitest installation)**

### 2. Integration Tests (`tests/integration/`)

| File | Coverage |
|------|----------|
| `database-operations.test.ts` | Equipment CRUD, booking overlap detection, fault reporting, maintenance scheduling, data scoping by user |
| `permissions.test.ts` | Role-based access control (admin/technician/academic_staff), unauthenticated access rejection |
| `security.test.ts` | SQL injection prevention, cross-user data access prevention, authentication requirements, input sanitization |
| `boundary.test.ts` | Min/max values (1-40/80/120/240/1000 chars), date limits (future start, 7-day max, exact boundaries), empty fields, duplicate prevention |
| `usability-accessibility.test.ts` | Form feedback, error messages, loading states, empty states, accessibility attributes |
| `performance.test.ts` | Large datasets (1000 equipment, 500 bookings, 300 faults, 200 maintenance, 100 members), concurrent operations, response time <2s |

**Status: Ready to run (requires vitest installation)**

### 3. End-to-End Tests (`tests/e2e/app.test.ts`)

Playwright browser automation tests covering:

| Feature | Tests |
|---------|-------|
| Authentication | Sign in (all 3 roles), invalid password, empty email, redirect when unauthenticated, sign out |
| Equipment Management | View inventory, add equipment, duplicate ID rejection, edit equipment, change status, admin-only UI, search |
| Bookings | View bookings, create booking, overlapping rejection, cancel booking, invalid timing, end-before-start |
| Fault Reports | View faults, submit fault, empty description rejection, technician status update |
| Maintenance | View maintenance, schedule maintenance, complete maintenance, operator-only UI |
| Reports | View availability and booking charts |
| Team & Access | Admin access, role changes, technician/academic staff denied access |
| Navigation/Accessibility | Navigate all views, theme toggle, search filtering |

**Status: Ready to run (requires Playwright installation and running dev server)**

## CI Pipeline (GitHub Actions)

File: `.github/workflows/ci.yml`

The CI pipeline runs on every push and pull request to `main`/`master` and includes:

1. **Test job** (ubuntu-latest, 30 min timeout):
   - PostgreSQL 17 service container
   - Node.js 20 setup with pnpm caching
   - Dependency installation (`pnpm install --frozen-lockfile`)
   - Test environment setup (`.env` with test database)
   - Database setup (`pnpm db:setup`)
   - Demo data seeding (`pnpm seed:demo`)
   - Unit and integration tests (`pnpm test:unit`)
   - E2E tests (`pnpm test:e2e`)
   - Linting/TypeScript check (`pnpm lint`)
   - Type checking (`pnpm typecheck`)

2. **Lint job** (ubuntu-latest, 15 min timeout):
   - Dependency installation
   - Linting (`pnpm lint`)
   - Type checking (`pnpm typecheck`)

The workflow reports pass/fail status via GitHub Checks API.

## Test Data

All tests use synthetic test data:
- Demo accounts: `admin@labwise.com`, `tech@labwise.com`, `staff@labwise.com` (password: `Labwise123!`)
- Test equipment IDs: `MIC-042`, `PCR-018`, `SPC-011`, `CEN-027`, `HPLC-006`, `BAL-033`
- No real user or production data is used in tests

## Test Results

### Latest Test Run Results

| Test Suite | Status | Details |
|------------|--------|---------|
| Unit Tests (validation) | Pending | Requires `pnpm add -D vitest` then `pnpm test:unit` |
| Integration Tests (database) | Pending | Requires `pnpm add -D vitest` then `pnpm test:unit` |
| Integration Tests (permissions) | Pending | Requires `pnpm add -D vitest` then `pnpm test:unit` |
| Integration Tests (security) | Pending | Requires `pnpm add -D vitest` then `pnpm test:unit` |
| Integration Tests (boundary) | Pending | Requsires `pnpm add -D vitest` then `pnpm test:unit` |
| Integration Tests (usability/accessibility) | Pending | Requires `pnpm add -D vitest` then `pnpm test:unit` |
| Integration Tests (performance) | Pending | Requires `pnpm add -D vitest` then `pnpm test:unit` |
| E2E Tests | Pending | Requires Playwright installation and dev server |
| TypeScript Type Check | Pending | Requires `pnpm typecheck` |

### Failed Tests

None yet — test suite is ready to execute once dependencies are installed.

### Skipped Tests

None.

### Untested Areas

- **CSS/Tailwind visual rendering**: Not tested (requires visual regression tooling)
- **Email verification flow**: Not tested (Better Auth handles this externally)
- **Third-party API integrations**: None present in the system
- **File uploads**: Not present in the system
- **Real-time features**: Not present in the system

## Known Limitations

1. **Vitest installation required**: The `node_modules/` does not currently include vitest due to network constraints. Run `pnpm add -D vitest @vitest/ui jsdom @playwright/test` to install test dependencies.

2. **E2E tests require running server**: Playwright tests need `pnpm dev` running on `http://localhost:3000`.

3. **Database required for integration tests**: Integration tests mock the database layer; for real DB testing, a PostgreSQL instance is needed.

4. **Neon SSL configuration**: The `lib/db/index.ts` includes SSL configuration for Neon connections (`ssl: { rejectUnauthorized: false }`).
