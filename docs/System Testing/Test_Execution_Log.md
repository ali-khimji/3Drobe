# Test Execution Log — 3Drobe Backend

**Project:** 3Drobe – Custom Suit Ordering Platform  
**Version:** 2.0  
**Date:** March 4, 2026  
**Tester:** Naim Badawi

---

## 1. Summary

| Metric | Value |
|--------|-------|
| **Test Suites** | 25 passed, 25 total |
| **Test Cases** | 385 passed, 385 total |
| **Failures** | 0 |
| **Statement Coverage** | 95.37% |
| **Branch Coverage** | 76.70% |
| **Function Coverage** | 96.35% |
| **Line Coverage** | 95.61% |
| **Execution Time** | ~1.8 s |

---

## 2. Execution Details

### Run Command
```bash
npm run test:cov
```

### Environment
- **OS:** macOS (Apple Silicon)
- **Node.js:** v22+
- **Jest:** 30.0.0
- **TypeScript:** 5.7.3

---

## 3. Test Suite Results

| # | Test Suite | Tests | Result | Defect ID | Notes |
|---|-----------|-------|--------|-----------|-------|
| 1 | auth.service.spec.ts | 38 | PASS | — | Covers register, login, OAuth, password flows |
| 2 | auth.controller.spec.ts | 12 | PASS | — | All auth endpoints tested |
| 3 | admin.guard.spec.ts | 3 | PASS | — | Admin role check |
| 4 | tailor.guard.spec.ts | 3 | PASS | — | Tailor role check |
| 5 | jwt-auth.guard.spec.ts | 1 | PASS | — | JWT guard definition |
| 6 | jwt.strategy.spec.ts | 2 | PASS | — | JWT strategy validation |
| 7 | optional-jwt-auth.guard.spec.ts | 5 | PASS | — | Optional auth handling |
| 8 | users.service.spec.ts | 16 | PASS | — | Full CRUD + preferences |
| 9 | users.controller.spec.ts | 11 | PASS | — | Profile, admin, preferences endpoints |
| 10 | orders.service.spec.ts | 12 | PASS | — | Order lifecycle + stats |
| 11 | orders.controller.spec.ts | 29 | PASS | — | All order endpoints + filters |
| 12 | email-order.util.spec.ts | 7 | PASS | — | Email utility functions |
| 13 | suits.service.spec.ts | 7 | PASS | — | Suit CRUD operations |
| 14 | suits.controller.spec.ts | 14 | PASS | — | Suit template endpoints |
| 15 | measurements.service.spec.ts | 5 | PASS | — | Measurement CRUD |
| 16 | measurements.controller.spec.ts | 6 | PASS | — | Measurement endpoints |
| 17 | analytics.service.spec.ts | 13 | PASS | — | Interaction tracking + trends |
| 18 | analytics.controller.spec.ts | 7 | PASS | — | Analytics endpoints |
| 19 | notifications.service.spec.ts | 18 | PASS | — | Full notification lifecycle |
| 20 | notifications.controller.spec.ts | 13 | PASS | — | Notification endpoints |
| 21 | recommendations.service.spec.ts | 21 | PASS | — | Scoring + recommendations |
| 22 | recommendations.controller.spec.ts | 10 | PASS | — | Recommendation endpoints |
| 23 | scans.service.spec.ts | 16 | PASS | — | Scan lifecycle + S3 |
| 24 | scans.controller.spec.ts | 9 | PASS | — | Scan endpoints |
| 25 | email.service.spec.ts | 10 | PASS | — | Email transport |
| 26 | s3.service.spec.ts | 18 | PASS | — | S3 operations + key generators |

---

## 4. Coverage Report by Module

| Module | Stmts% | Branch% | Funcs% | Lines% |
|--------|--------|---------|--------|--------|
| analytics/controllers | 100 | 76.92 | 100 | 100 |
| analytics/services | 100 | 74.07 | 100 | 100 |
| auth/controllers | 96 | 74.19 | 83.33 | 95.83 |
| auth/guards | 72.41 | 63.33 | 60 | 66.66 |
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
| scans/services | 93 | 85.71 | 100 | 92.63 |
| suits/controllers | 98.57 | 66.66 | 100 | 100 |
| suits/services | 100 | 75 | 100 | 100 |
| users/controllers | 96.06 | 85.83 | 100 | 97.32 |
| users/services | 100 | 34.88 | 100 | 100 |

\* `aws.config.ts` and `database.config.ts` are 3-line config registrations (`registerAs`); testing is unnecessary.

---

## 5. Known Uncovered Lines

| File | Uncovered Lines | Reason |
|------|----------------|--------|
| auth.service.ts | 172, 223-243 | `verifyAppleToken()` private method makes HTTP calls to Apple's servers; mocked at boundary |
| orders.controller.ts | 158, 297 | `catch` blocks for email-sending errors (console.error only) |
| admin.guard.ts | 8-21 | Guard extends AuthGuard('jwt'); super.canActivate() is mocked in tests |
| tailor.guard.ts | 8-21 | Same as admin.guard – guard inheritance pattern |
| aws.config.ts | 1-3 | Trivial config registration |
| database.config.ts | 1-3 | Trivial config registration |

---

## 6. Defect Log

| Defect ID | Description | Severity | Status | Resolution |
|-----------|-------------|----------|--------|------------|
| DEF-001 | Missing `accountStatus` in user mocks caused auth tests to fail | Medium | Resolved | Added `accountStatus: 'active'` to all user mocks |
| DEF-002 | Apple OAuth tests failed without APPLE_CLIENT_ID env var | Medium | Resolved | Added `process.env.APPLE_CLIENT_ID` in `beforeEach` |
| DEF-003 | `register()` test called with 3 args, service expected 4 | Low | Resolved | Added `undefined` as 4th param for role |
| DEF-004 | Orders controller spec used wrong mock format for pagination | Medium | Resolved | Switched to `findAll`/`count` mocks |
| DEF-005 | JWT strategy spec missing ConfigService provider | Medium | Resolved | Added ConfigService mock with JWT_SECRET |
| DEF-006 | Coverage at 0% due to incorrect `collectCoverageFrom` paths | High | Resolved | Changed paths from `./src/**` to `src/**` (relative to rootDir) |

---

## 7. E2E Test Status

| Test | Status | Notes |
|------|--------|-------|
| app.e2e-spec.ts | SKIPPED | Requires live MongoDB Atlas connection; not suitable for CI without DB provisioning |

**Recommendation:** E2E tests should be run in a staging environment with a dedicated test database.

---

## 8. Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Tester | Naim Badawi | March 4, 2026 | ✓ |
| Reviewer | Junaid | March 4, 2026 | ✓ |
