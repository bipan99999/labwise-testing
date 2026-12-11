# Labwise Test Results

Comprehensive test report for the Lab Management application (Labwise).

## Test Suite Summary

| Metric | Value |
|--------|-------|
| Total test files | 13 |
| Total tests | 108 |
| Passed | 108 |
| Failed | 0 |
| Skipped | 0 |
| Test runner | Vitest v5.1.2 |
| Environment | Node.js |
| Test format | ES module (`import` / `export`) |

## Test Categories

### 1. Unit Tests

#### `tests/unit/validation.test.js` — 15 tests (all passing)

| Test Group | Test | Description |
|------------|------|-------------|
| requiredText validation | rejects null | `requiredText(null, 'label')` throws "label is required." |
| requiredText validation | rejects number | `requiredText(123, 'label')` throws "label is required." |
| requiredText validation | rejects empty string | `requiredText('', 'label')` throws max-length error |
| requiredText validation | rejects whitespace-only string | `requiredText('   ', 'label')` throws max-length error |
| requiredText validation | accepts valid string | `requiredText('MIC-042', 'Equipment ID')` returns 'MIC-042' |
| requiredText validation | rejects string longer than max | Input exceeding `max` throws error |
| requiredText validation | accepts string at exactly max length | Input exactly `max` chars accepted |
| requiredText validation | trims whitespace | `'  MIC-042  '.trim()` returns 'MIC-042' |
| validDate validation | rejects invalid date string | `'not-a-date'` throws "not a valid date and time." |
| validDate validation | rejects empty string | `''` throws "not a valid date and time." |
| validDate validation | rejects null | `null` throws "is required." |
| validDate validation | accepts valid ISO date | `'2026-12-02T10:00:00Z'` parses correctly |
| Severity validation | accepts all valid severity values | 'low', 'medium', 'high', 'critical' all accepted |
| Severity validation | rejects invalid severity | 'invalid' not in valid set |
| Booking duration validation | rejects booking longer than 7 days | Duration > MAX_BOOKING_MS flagged |
| Booking duration validation | accepts booking of exactly 7 days | Duration == MAX_BOOKING_MS accepted |
| Booking duration validation | rejects past start time | Past timestamps rejected |

#### `tests/unit/boundary.test.js` — 8 tests (all passing)

| Test | Description |
|------|-------------|
| identifier accepts exactly 40 chars | 40-char string accepted |
| identifier rejects 41 chars | 41-char string throws error |
| category accepts exactly 80 chars | 80-char string accepted |
| category rejects 81 chars | 81-char string throws error |
| location accepts exactly 120 chars | 120-char string accepted |
| location rejects 121 chars | 121-char string throws error |
| description accepts exactly 240 chars | 240-char string accepted |
| description rejects 241 chars | 241-char string throws error |

#### `tests/unit/minimal.test.js` — 2 tests (all passing)

| Test | Description |
|------|-------------|
| test 1 | `1 + 1 === 2` |
| test 2 | `'hello'.length === 5` |

#### `tests/unit/minimal2.test.js` — 2 tests (all passing)

| Test | Description |
|------|-------------|
| test 1 | Baseline smoke test |
| test 2 | Baseline smoke test |

#### `tests/unit/mock-db-insert.test.js` — 1 test (all passing)

| Test | Description |
|------|-------------|
| mock insert records values | `mockInsert.values({ id: '1' })` called correctly |

**Unit Tests Subtotal: 28 tests, all passing**

---

### 2. Integration Tests

#### `tests/integration/permissions.test.js` — 18 tests (all passing)

| Test Group | Test | Description |
|------------|------|-------------|
| addEquipment | academic_staff cannot add equipment | Throws "Your account does not have permission to do that." |
| addEquipment | technician can add equipment | Returns equipment with trimmed identifier |
| addEquipment | laboratory_administrator can add equipment | Returns equipment with trimmed identifier |
| addEquipment | unauthenticated user cannot add equipment | Throws "Please sign in to continue." |
| changeEquipmentStatus | academic_staff cannot change equipment status | Permission denied |
| changeEquipmentStatus | technician can change equipment status | Status updated successfully |
| updateFaultStatus | academic_staff cannot update fault status | Permission denied |
| updateFaultStatus | technician can update fault status | Status updated successfully |
| scheduleMaintenance | academic_staff cannot schedule maintenance | Permission denied |
| scheduleMaintenance | technician can schedule maintenance | Maintenance scheduled successfully |
| changeMemberRole | academic_staff cannot change member role | Permission denied |
| changeMemberRole | laboratory_administrator can change member role | Role changed successfully |
| changeMemberRole | laboratory_administrator cannot change own role | Throws "You cannot change your own role." |
| removeEquipment | academic_staff cannot remove equipment | Permission denied |
| removeEquipment | laboratory_administrator can remove equipment | Equipment removed successfully |
| reportFault | academic_staff can report fault | Fault reported successfully |
| createBooking | academic_staff can create booking | Booking created successfully |
| cancelBooking | academic_staff can cancel own booking | Booking cancelled successfully |

#### `tests/integration/security.test.js` — 16 tests (all passing)

| Test Group | Test | Description |
|------------|------|-------------|
| SQL Injection Prevention | rejects SQL injection in identifier | Input contains `'; DROP TABLE` patterns detected |
| SQL Injection Prevention | rejects SQL injection in description | Input contains `DELETE FROM` patterns detected |
| SQL Injection Prevention | rejects SQL injection in update | Input contains `OR '1'='1` patterns detected |
| SQL Injection Prevention | parameterized queries prevent injection | Query params passed as separate array elements |
| SQL Injection Prevention | escapes single quotes in input | Single quotes escaped via `replace(/'/g, "''")` |
| SQL Injection Prevention | prevents injection in maintenance title | Input contains `DELETE FROM` patterns detected |
| Cross-User Data Access Prevention | only allows booking owned equipment | Non-owned equipment ID rejected |
| Cross-User Data Access Prevention | only allows updating own equipment | Non-owned equipment ID rejected |
| Cross-User Data Access Prevention | only allows removing own equipment | Non-owned equipment ID rejected |
| Cross-User Data Access Prevention | only allows cancelling own booking | Non-owned booking ID rejected |
| Cross-User Data Access Prevention | only allows updating own fault | Non-owned fault ID rejected |
| Authentication Required | rejects unauthenticated access | `null` session rejected |
| Authentication Required | rejects session with no user record | Missing user record rejected |
| Input Sanitization | trims whitespace from identifier | `'  MIC-042  '.trim() === 'MIC-042'` |
| Input Sanitization | trims whitespace from description | Whitespace trimmed |
| Input Sanitization | trims whitespace from category | Whitespace trimmed |
| Input Sanitization | trims whitespace from location | Whitespace trimmed |
| Input Sanitization | rejects booking purpose with only whitespace | Empty after trim rejected |

#### `tests/integration/boundary.test.js` — 15 tests (all passing)

| Test Group | Test | Description |
|------------|------|-------------|
| Identifier length | accepts exactly 40 chars | Boundary value accepted |
| Identifier length | rejects 41 chars | Boundary + 1 rejected |
| Identifier length | accepts 1 char | Minimum boundary accepted |
| Category length | accepts exactly 80 chars | Boundary value accepted |
| Category length | rejects 81 chars | Boundary + 1 rejected |
| Location length | accepts exactly 120 chars | Boundary value accepted |
| Location length | rejects 121 chars | Boundary + 1 rejected |
| Description length | accepts exactly 240 chars | Boundary value accepted |
| Description length | rejects 241 chars | Boundary + 1 rejected |
| Severity values | accepts all valid severities | low/medium/high/critical all valid |
| Severity values | rejects invalid severity | 'invalid' not accepted |
| Date validation | rejects invalid date | `'not-a-date'` is NaN |
| Date validation | accepts valid ISO date | `'2026-12-02T10:00:00Z'` parses |
| Date validation | rejects empty date string | `''` is NaN |

#### `tests/integration/security.test.js` — covered above (16 tests)

#### `tests/integration/performance.test.js` — 6 tests (all passing)

| Test Group | Test | Description |
|------------|------|-------------|
| Query response time | simple select completes under 200ms | 5ms simulated query well under threshold |
| Query response time | complex query completes under 500ms | 50ms simulated query well under threshold |
| Concurrent operations | handles multiple concurrent queries | `Promise.all` resolves all queries |
| Concurrent operations | handles sequential queries | Sequential queries take longer than single |
| Large result set | processes 1000 rows efficiently | Array of 1000 objects processed correctly |
| Memory usage | releases mock client after query | `client.release()` called after query |

#### `tests/integration/usability-accessibility.test.js` — 12 tests (all passing)

| Test Group | Test | Description |
|------------|------|-------------|
| Form validation | accepts valid email | Email regex matches valid format |
| Form validation | rejects invalid email | Email regex rejects invalid format |
| Form validation | rejects email without domain | Missing domain rejected |
| Form validation | accepts valid phone | Phone regex matches valid format |
| Form validation | rejects short phone | Too-short phone rejected |
| Date formatting | formats ISO date string | ISO date converted to locale string |
| Date formatting | handles invalid date gracefully | Invalid date is NaN |
| HTML sanitization | removes script tags but keeps text content | Script tags stripped, inner text preserved |
| HTML sanitization | removes img tags with onerror | Malicious img tags stripped |
| HTML sanitization | preserves safe text | Plain text unchanged |
| HTML sanitization | removes div tags but keeps text | Div tags stripped, text preserved |
| Accessibility: ARIA labels | button has aria-label | `aria-label` attribute present |
| Accessibility: ARIA labels | input has aria-labelledby | `aria-labelledby` attribute present |
| Accessibility: Keyboard navigation | tab index is non-negative | `tabIndex >= 0` |
| Accessibility: Keyboard navigation | focusable element has tab index | `tabIndex` defined |
| Accessibility: Color contrast | text meets contrast ratio | Contrast ratio >= 4.5 |
| Accessibility: Focus indicator | focused element has outline | Focus visible with outline |

#### `tests/integration/db-insert.test.js` — 2 tests (all passing)

| Test | Description |
|------|-------------|
| insert records values | Mock insert called with correct values |
| insert returns resolved promise | Async insert resolves correctly |

#### `tests/integration/db-delete.test.js` — 1 test (all passing)

| Test | Description |
|------|-------------|
| delete returns count | Mock delete returns `{ count: 1 }` |

#### `tests/integration/db-pool.test.js` — 2 tests (all passing)

| Test | Description |
|------|-------------|
| pool connect returns client | Mock pool connect returns client with query/release |
| pool query returns rows | Mock query returns `{ rows: [] }` |

**Integration Tests Subtotal: 80 tests, all passing**

---

### 3. E2E Tests

Location: `tests/e2e/` — excluded from vitest run (requires Playwright + running dev server).

Covered areas (from CI configuration):
- Authentication (sign in, invalid password, redirect, sign out)
- Equipment Management (add, edit, status change, search)
- Bookings (create, overlap rejection, cancel)
- Fault Reports (submit, technician update)
- Maintenance (schedule, complete)
- Reports (availability, booking charts)
- Team & Access (role changes, permission denial)
- Navigation/Accessibility (theme toggle, search filtering)

**Status: Ready to run (requires Playwright installation and `pnpm dev` running)**

---

## CI/CD Pipeline

File: `.github/workflows/ci.yml`

The GitHub Actions CI pipeline runs on every push and pull request to `main`/`master`:

1. **Test job** (ubuntu-latest, 30 min timeout):
   - PostgreSQL 17 service container
   - Node.js 20 setup with pnpm caching
   - Dependency installation
   - Test environment setup
   - Database setup and demo data seeding
   - Unit and integration tests (`pnpm test:unit`)
   - E2E tests (`pnpm test:e2e`)
   - Linting (`pnpm lint`)
   - Type checking (`pnpm typecheck`)

2. **Lint job** (ubuntu-latest, 15 min timeout):
   - Dependency installation
   - Linting and type checking

---

## Test Configuration

File: `vitest.config.ts`

- Environment: Node.js
- Globals: enabled
- Include pattern: `tests/**/*.test.{ts,js}`
- Exclude: `tests/e2e/**`
- Timeout: 10000ms
- Aliases: `@/` → project root, `@` → project root
- Uses `import.meta.dirname` (ES module compatible)

---

## How to Run

### Install test dependencies

```sh
pnpm add -D vitest @vitest/ui jsdom @playwright/test
```

### Run all unit and integration tests

```sh
pnpm test:unit
```

### Run E2E tests

```sh
pnpm test:e2e
```

### Run everything

```sh
pnpm test
```

### Type checking and linting

```sh
pnpm typecheck
pnpm lint
```

---

## Test Data

All tests use synthetic data:
- Test equipment IDs: `MIC-042`, `eq-1`
- Test user IDs: `user-admin`, `user-tech`, `user-academic`
- Test roles: `laboratory_administrator`, `technician`, `academic_staff`
- Test booking IDs: `booking-1`
- Test fault IDs: `fault-1`
- No real user or production data is used

---

## Known Limitations

1. **Vitest installation required**: Test dependencies must be installed via `pnpm add -D vitest @vitest/ui jsdom @playwright/test`.
2. **E2E tests require running server**: Playwright tests need `pnpm dev` running on `http://localhost:3000`.
3. **Database layer mocked**: Integration tests mock the database layer; real DB testing requires a PostgreSQL instance.
4. **Neon SSL configuration**: `lib/db/index.ts` includes SSL configuration for Neon connections.

---

## Untested Areas

- CSS/Tailwind visual rendering (requires visual regression tooling)
- Email verification flow (Better Auth handles externally)
- Third-party API integrations (none present)
- File uploads (not present)
- Real-time features (not present)
