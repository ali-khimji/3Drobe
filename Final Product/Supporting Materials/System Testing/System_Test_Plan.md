# System Test Plan

## 1. Test Objectives
Our objective is to validate that the system supports the top 6 core user journeys end-to-end without critical defects, and that high/medium defects are resolved before final delivery/demo hand-in.

## 2. Scope

**In scope:**
The following 6 core end-to-end user journeys encompassing the frontend clients, backend API, and Python scanner integration:
1. Customer Onboarding & Authentication
2. 3D Body Scanning & Measurement Extraction
3. Browsing Catalog & Suit Personalization 
4. Order Placement & Measurement Application
5. Tailor Dashboard & Order Fulfillment
6. Admin Governance (Tailor approvals, user status control, and admin order visibility)

**Out of scope:**
- High-volume stress/load testing (due to localized testing environment).
- Full-scale performance benchmarking under production-level traffic.
- Advanced automated UI tests (manual scripts used for scanner and 3D interaction paths).
- Real payment gateway transactions (mocked out for functional testing).
- Full penetration testing and third-party provider reliability testing (OAuth provider outage simulations are limited).

## 3. Test Types & Tools
 - **Functional system tests:** Manual test scripts executed end-to-end verifying UI flow, API processing, and states across our 6 core journeys.
- **Non-functional checks:** 
  - **Usability:** validate loading/status transitions, error recovery, and critical navigation safety (e.g., scan flow while processing).
  - **Basic performance:** verify key operations complete within acceptable demo-time behavior (no blocking, no critical UI stalls).
  - **Basic security:** verify role-based access boundaries (customer/tailor/admin), auth token handling, and forbidden-route checks.
- **Acceptance tests:** Quick pass/fail checks confirming demo readiness for the selected core journeys on iOS, Android, and Web.
- **Frontend↔Backend integration tests:** Automated frontend API integration suite against a real NestJS backend + test MongoDB (`npm run test:integration`), covering auth/session, order placement, scan lifecycle, and role boundaries.
- **Regression tests:** Automated backend unit/integration suites (`npm run test:cov`) and frontend API integration suite (`npm run test:integration`) used as quality gates alongside manual end-to-end system checks.
- **Tools:** React Native (Expo on iOS/Android/Web), NestJS backend APIs, Python scanner service, Postman, Jest + ts-jest + @nestjs/testing, Supertest, MongoDB, Docker Compose CI stack, GitHub Actions workflow, and manual checklists.

## 5. How to Run Tests

### 5.1 Backend Regression Gate
From `src/prototypes/backend`:
- `npm install`
- `npm run test:cov`

### 5.2 Frontend API Integration Suite (local)
1. From repository root:
  - `docker compose -f docker-compose.ci.yml up -d --build`
2. From `src/prototypes/frontend`:
  - `npm install`
  - `API_BASE_URL=http://localhost:3000 TEST_MONGO_URI=mongodb://localhost:27018/3drobe_test TEST_MONGO_DB=3drobe_test npm run test:integration`
3. From repository root (cleanup):
  - `docker compose -f docker-compose.ci.yml down -v`

### 5.3 CI Run
- Trigger `.github/workflows/frontend-integration.yml` (manual dispatch or qualifying push).
- Workflow starts backend + MongoDB test stack, waits for health, runs frontend integration tests, then tears down containers.

## 6. Evidence Sources
- Manual system journey execution and re-runs are recorded in `System_Test_Cases.md` and `Test_Execution_Log.md`.
- Automated backend regression evidence (25 suites, 405 tests, 0 failures, 97%+ statement/function coverage) and frontend API integration evidence are included in the same required docs as test evidence for final quality sign-off.

---

## Appendix A: Backend Detailed Test Strategy (Merged)

### A1. Backend Purpose
This section preserves the detailed backend strategy, scope, resources, and execution approach used for backend system/regression validation.

### A2. Backend Scope Matrix

| In Scope | Out of Scope |
|----------|-------------|
| Unit tests for all services, controllers, guards, utilities | Frontend UI testing (separate UAT) |
| API endpoint validation | Load / performance testing |
| Authentication & authorization flows | Security penetration testing |
| Database operations (mocked) | Third-party API integration testing |
| Error handling & edge cases | Mobile device testing |
| Code coverage analysis (target ≥ 95%) | |

### A3. Backend Testing Levels

| Level | Scope | Framework | Target |
|-------|-------|-----------|--------|
| **Unit** | Individual services, controllers, guards, utilities | Jest 30 + @nestjs/testing | ≥ 95% statement coverage |
| **Integration** | Service-to-service via mocked dependencies | Jest + NestJS Test Module | Critical paths |
| **E2E** | Full request lifecycle (requires live DB) | Supertest + Jest | Smoke tests |

### A4. Backend Test Types

- **Functional:** Verify each endpoint returns correct data for valid/invalid inputs
- **Negative:** Confirm proper error codes (400, 401, 403, 404) for bad requests
- **Authorization:** Ensure role guards (Customer, Tailor, Admin) restrict access
- **Boundary:** Validate pagination limits, ObjectId format checks, empty arrays

### A5. Backend Tools & Environment

| Tool | Version | Purpose |
|------|---------|---------|
| Jest | 30.0.0 | Test runner & assertions |
| @nestjs/testing | 11.0.1 | DI-aware test modules |
| ts-jest | 29.3.4 | TypeScript compilation |
| Supertest | 7.0.0 | HTTP integration tests |
| bcryptjs | (mocked) | Password hashing |
| nodemailer | (mocked) | Email transport |
| AWS SDK | (mocked) | S3 storage |

### A6. Backend Modules Under Test

| Module | Service | Controller | Guards | Utils |
|--------|---------|------------|--------|-------|
| Auth | auth.service.ts | auth.controller.ts | admin.guard, tailor.guard, jwt-auth.guard, optional-jwt-auth.guard, jwt.strategy | — |
| Users | users.service.ts | users.controller.ts | — | — |
| Orders | orders.service.ts | orders.controller.ts | — | email-order.util.ts |
| Suits | suits.service.ts | suits.controller.ts | — | — |
| Measurements | measurements.service.ts | measurements.controller.ts | — | — |
| Analytics | analytics.service.ts | analytics.controller.ts | — | — |
| Notifications | notifications.service.ts | notifications.controller.ts | — | — |
| Recommendations | recommendations.service.ts | recommendations.controller.ts | — | — |
| Scans | scans.service.ts | scans.controller.ts | — | — |
| Config | email.service.ts | — | — | — |
| Common | s3.service.ts | — | — | — |

### A7. Backend Entry & Exit Criteria

**Entry Criteria**
- Source code compiles without errors (`npm run build`)
- All dependencies installed (`npm install`)
- Test database mocks are configured

**Exit Criteria**
- All test suites pass (0 failures)
- Statement coverage ≥ 90%
- Function coverage ≥ 95%
- All critical defects resolved
- Test Execution Log completed

### A8. Backend Commands and Schedule

| Command | Purpose |
|---------|---------|
| `npm test` | Run all unit/integration tests |
| `npm run test:cov` | Run tests with code coverage report |
| `npm run test:e2e` | Run end-to-end tests (requires DB) |

| Phase | Activity | Duration |
|-------|----------|----------|
| 1 | Fix existing test failures | 1 day |
| 2 | Create missing test suites | 2 days |
| 3 | Achieve ≥ 90% coverage | 1 day |
| 4 | Optimize & document | 1 day |

### A9. Backend Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| E2E tests require live MongoDB | High | Medium | Use mocked unit tests as primary validation |
| External API mocking incomplete | Medium | Low | Mock at boundary; test logic only |
| Guard coverage limited by inheritance | Medium | Low | Test via integration; accept known gap |
| Config files (3 lines each) at 0% | Low | Low | Trivial registrations; not worth testing |

---

## Sign-Off

| Role | Name | Student Number | Date | Signature |
|------|------|----------------|------|-----------|
| Team Member | Ali Alibhai | 251237040 | March 5, 2026 | ✓ |
| Team Member | Ali Khimji | 250237110 | March 5, 2026 | ✓ |
| Team Member | Ashraf Mahdi | 251146581 | March 5, 2026 | ✓ |
| Tester | Naim Badawi | 251239373 | March 5, 2026 | ✓ |
| Tester | Junaid Mohammed | 251241676 | March 5, 2026 | ✓ |