# Test Execution Log

Ensure high-priority test cases are executed early during Phase 5 testing. If a failure occurs, fix the defect and add a **new entry** below without altering the original failure record.

| Date | Run ID | Test Case ID | Status | Notes / Fix Description |
| :--- | :--- | :--- | :--- | :--- |
| 2026-03-04 | Run-1 | TC-01 | Pass | Customer auth flow works seamlessly and state persists. |
| 2026-03-04 | Run-1 | TC-02 | Fail | Navigation error. Pressing 'Back' from the processing screen incorrectly allowed the user to return to a broken scanner UI state. |
| 2026-03-04 | Run-1 | TC-03 | Pass | Catalog scrolling and customization limits work cleanly. |
| 2026-03-04 | Run-1 | TC-04 | Pass | Measurements dynamically link to the order without manually typing them. |
| 2026-03-04 | Run-1 | TC-05 | Pass | Tailor isolated heavily by authentication role guards. Flow updates successfully. |
| 2026-03-04 | Run-1 | TC-06 | Pass | Admin could approve/reject tailor accounts and manage user status; non-admin restrictions held. |
| 2026-03-05 | Run-2 | TC-02 | Pass | Re-ran after a frontend routing fix. Changed React Native stack routing from `.navigate()` to `.replace()` which successfully disallows broken backward navigation. Scan extraction parsed measurements successfully. |
| 2026-03-05 | Run-3 | TC-07 | Pass | Backend regression gate executed via `npm run test:cov`: 25/25 suites passed, 405/405 tests passed, 0 failures, statement coverage 97.18%, function coverage 97.6%. |
| 2026-03-05 | Run-4 | TC-08 | Pass | Frontend-backend API integration suite executed against `docker-compose.ci.yml` stack using `npm run test:integration`: 4/4 tests passed (auth/session refresh, order placement, scan lifecycle, admin/tailor auth boundary). |

## How to Run (Current Baseline)

- **Backend regression (TC-07):** from `src/prototypes/backend`, run `npm run test:cov`.
- **Frontend integration (TC-08):**
	1. From repo root: `docker compose -f docker-compose.ci.yml up -d --build`
	2. From `src/prototypes/frontend`: `API_BASE_URL=http://localhost:3000 TEST_MONGO_URI=mongodb://localhost:27018/3drobe_test TEST_MONGO_DB=3drobe_test npm run test:integration`
	3. Cleanup from repo root: `docker compose -f docker-compose.ci.yml down -v`
- **CI path:** `.github/workflows/frontend-integration.yml` runs TC-08 automatically and then tears down the test stack.

---

## Appendix A: Backend Detailed Execution Evidence (Merged)

### A1. Summary

| Metric | Value | Change from v2.0 |
|--------|-------|-------------------|
| **Test Suites** | 25 passed, 25 total | — |
| **Test Cases** | 405 passed, 405 total | +20 new tests |
| **Failures** | 0 | — |
| **Statement Coverage** | 97.18% | +1.81% |
| **Branch Coverage** | 78.22% | +1.52% |
| **Function Coverage** | 97.6% | +1.25% |
| **Line Coverage** | 97.57% | +1.96% |
| **Execution Time** | ~2.3 s | — |

### A2. Execution Details

**Run Command:** `npm run test:cov`

**Environment:** macOS (Apple Silicon), Node.js v22+, Jest 30.0.0, TypeScript 5.7.3

### A3. Test Suite Results

| # | Test Suite | Tests | Result | Notes |
|---|-----------|-------|--------|-------|
| 1 | auth.service.spec.ts | 38 | PASS | Covers register, login, OAuth, password flows |
| 2 | auth.controller.spec.ts | 16 | PASS | All auth endpoints incl. changePassword, serveResetPassword |
| 3 | admin.guard.spec.ts | 8 | PASS | Real implementation tested via parent mock, 100% coverage |
| 4 | tailor.guard.spec.ts | 8 | PASS | Real implementation tested via parent mock, 100% coverage |
| 5 | jwt-auth.guard.spec.ts | 1 | PASS | JWT guard definition |
| 6 | jwt.strategy.spec.ts | 2 | PASS | JWT strategy validation |
| 7 | optional-jwt-auth.guard.spec.ts | 5 | PASS | Optional auth handling |
| 8 | users.service.spec.ts | 16 | PASS | Full CRUD + preferences |
| 9 | users.controller.spec.ts | 11 | PASS | Profile, admin, preferences endpoints |
| 10 | orders.service.spec.ts | 12 | PASS | Order lifecycle + stats |
| 11 | orders.controller.spec.ts | 29 | PASS | All order endpoints + filters |
| 12 | email-order.util.spec.ts | 7 | PASS | Email utility functions |
| 13 | suits.service.spec.ts | 7 | PASS | Suit CRUD operations |
| 14 | suits.controller.spec.ts | 14 | PASS | Suit template endpoints |
| 15 | measurements.service.spec.ts | 5 | PASS | Measurement CRUD |
| 16 | measurements.controller.spec.ts | 6 | PASS | Measurement endpoints |
| 17 | analytics.service.spec.ts | 13 | PASS | Interaction tracking + trends |
| 18 | analytics.controller.spec.ts | 7 | PASS | Analytics endpoints |
| 19 | notifications.service.spec.ts | 18 | PASS | Full notification lifecycle |
| 20 | notifications.controller.spec.ts | 13 | PASS | Notification endpoints |
| 21 | recommendations.service.spec.ts | 21 | PASS | Scoring + recommendations |
| 22 | recommendations.controller.spec.ts | 10 | PASS | Recommendation endpoints |
| 23 | scans.service.spec.ts | 26 | PASS | Scan lifecycle + S3 + toResponseDto coverage |
| 24 | scans.controller.spec.ts | 9 | PASS | Scan endpoints |
| 25 | email.service.spec.ts | 10 | PASS | Email transport |
| — | s3.service.spec.ts | 18 | PASS | S3 operations + key generators |

### A4. Coverage Report by Module

| Module | Stmts% | Branch% | Funcs% | Lines% |
|--------|--------|---------|--------|--------|
| analytics/controllers | 100 | 83.33 | 100 | 100 |
| analytics/services | 100 | 74.07 | 100 | 100 |
| auth/controllers | 100 | 74.19 | 100 | 100 |
| **auth/guards** | **100** | **90** | **100** | **100** |
| auth/services | 92.45 | 88.75 | 87.5 | 93.87 |
| common/services (S3) | 90.41 | 73.07 | 100 | 89.85 |
| config (email) | 93.1 | 75 | 100 | 92.59 |
| config (aws/db) | 0* | 0* | 0* | 0* |
| measurements/controllers | 100 | 83.33 | 100 | 100 |
| measurements/services | 100 | 71.42 | 100 | 100 |
| notifications/controllers | 100 | 85 | 100 | 100 |
| notifications/services | 100 | 95.45 | 100 | 100 |
| orders/controllers | 98.31 | 75.96 | 100 | 98.18 |
| orders/services | 100 | 73.68 | 100 | 100 |
| orders/utils | 100 | 75 | 100 | 100 |
| recommendations/controllers | 100 | 87.17 | 100 | 100 |
| recommendations/services | 98.9 | 79.48 | 95.65 | 98.79 |
| scans/controllers | 100 | 75 | 100 | 100 |
| **scans/services** | **99** | **96.42** | **100** | **98.94** |
| suits/controllers | 98.57 | 66.66 | 100 | 100 |
| suits/services | 100 | 75 | 100 | 100 |
| users/controllers | 96.06 | 85.83 | 100 | 97.32 |
| users/services | 100 | 34.88 | 100 | 100 |

\* `aws.config.ts` and `database.config.ts` are 3-line config registrations (`registerAs`); testing is unnecessary.

### A5. Changes in v2.1

| Change | Impact |
|--------|--------|
| **admin.guard.spec.ts** — Rewrote to test real `canActivate` implementation by mocking `JwtAuthGuard.prototype.canActivate` instead of the guard instance. Added tests for null user, undefined user, missing role, parent auth failure. | Stmts: 38% → 100%, Branch: 0% → 100% |
| **tailor.guard.spec.ts** — Same rewrite as admin guard. | Stmts: 38% → 100%, Branch: 0% → 100% |
| **auth.controller.spec.ts** — Added `changePassword` tests (success, wrong old password, OAuth user) and `serveResetPassword` test. | Stmts: 96% → 100%, Funcs: 83% → 100% |
| **scans.service.spec.ts** — Added 10 tests for `toResponseDto` (scanQuality, measurements, meshUrl generation, errorMessage, completedAt, minimal fields) and additional `deleteScan`/`updateScanResults` paths. | Branch: 85.71% → 96.42% |

### A6. Known Uncovered Lines

| File | Uncovered Lines | Reason |
|------|----------------|--------|
| auth.service.ts | 172, 223-243 | `verifyAppleToken()` private method makes HTTP calls to Apple's servers; mocked at boundary |
| orders.controller.ts | 158, 297 | `catch` blocks for email-sending errors (console.error only) |
| scans.service.ts | 197 | `catch` block for S3 results deletion failure (non-fatal error path) |
| aws.config.ts | 1-3 | Trivial config registration |
| database.config.ts | 1-3 | Trivial config registration |

### A7. Defect Log

| Defect ID | Description | Severity | Status | Resolution |
|-----------|-------------|----------|--------|------------|
| DEF-001 | Missing `accountStatus` in user mocks caused auth tests to fail | Medium | Resolved | Added `accountStatus: 'active'` to all user mocks |
| DEF-002 | Apple OAuth tests failed without APPLE_CLIENT_ID env var | Medium | Resolved | Added `process.env.APPLE_CLIENT_ID` in `beforeEach` |
| DEF-003 | `register()` test called with 3 args, service expected 4 | Low | Resolved | Added `undefined` as 4th param for role |
| DEF-004 | Orders controller spec used wrong mock format for pagination | Medium | Resolved | Switched to `findAll`/`count` mocks |
| DEF-005 | JWT strategy spec missing ConfigService provider | Medium | Resolved | Added ConfigService mock with JWT_SECRET |
| DEF-006 | Coverage at 0% due to incorrect `collectCoverageFrom` paths | High | Resolved | Changed paths from `./src/**` to `src/**` (relative to rootDir) |
| DEF-007 | Guard specs tested mock instead of real implementation | Medium | Resolved | Mocked `JwtAuthGuard.prototype.canActivate` instead of `guard.canActivate` |
| DEF-008 | Auth controller missing changePassword and serveResetPassword tests | Low | Resolved | Added 4 test cases covering both endpoints |

### A8. E2E / Smoke Automation Status

| Test | Status | Notes |
|------|--------|-------|
| Frontend Playwright smoke test | REMOVED | Removed from baseline to reduce maintenance overhead; replaced by API integration gate TC-08 + manual UX journey checks |
| app.e2e-spec.ts | SKIPPED | Requires live MongoDB Atlas connection; not suitable for CI without DB provisioning |

**Recommendation:** E2E tests should be run in a staging environment with a dedicated test database.

---

## Sign-Off

| Role | Name | Student Number | Date | Signature |
|------|------|----------------|------|-----------|
| Team Member | Ali Alibhai | 251237040 | March 5, 2026 | ✓ |
| Team Member | Ali Khimji | 250237110 | March 5, 2026 | ✓ |
| Team Member | Ashraf Mahdi | 251146581 | March 5, 2026 | ✓ |
| Tester | Naim Badawi | 251239373 | March 5, 2026 | ✓ |
| Tester | Junaid Mohammed | 251241676 | March 5, 2026 | ✓ |
