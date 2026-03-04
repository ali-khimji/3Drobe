# System Test Plan — 3Drobe Backend
**Project:** 3Drobe – Custom Suit Ordering Platform  
**Version:** 2.0  
**Date:** March 4, 2026  
**Team:** Naim Badawi & Junaid

---

## 1. Introduction

### 1.1 Purpose
This System Test Plan defines the strategy, scope, resources, and schedule for testing the 3Drobe backend system. It ensures all backend modules meet functional requirements with high code coverage.

### 1.2 Scope

| In Scope | Out of Scope |
|----------|-------------|
| Unit tests for all services, controllers, guards, utilities | Frontend UI testing (separate UAT) |
| API endpoint validation | Load / performance testing |
| Authentication & authorization flows | Security penetration testing |
| Database operations (mocked) | Third-party API integration testing |
| Error handling & edge cases | Mobile device testing |
| Code coverage analysis (target ≥ 95%) | |

---

## 2. Test Strategy

### 2.1 Testing Levels

| Level | Scope | Framework | Target |
|-------|-------|-----------|--------|
| **Unit** | Individual services, controllers, guards, utilities | Jest 30 + @nestjs/testing | ≥ 95% statement coverage |
| **Integration** | Service-to-service via mocked dependencies | Jest + NestJS Test Module | Critical paths |
| **E2E** | Full request lifecycle (requires live DB) | Supertest + Jest | Smoke tests |

### 2.2 Test Types

- **Functional:** Verify each endpoint returns correct data for valid/invalid inputs  
- **Negative:** Confirm proper error codes (400, 401, 403, 404) for bad requests  
- **Authorization:** Ensure role guards (Customer, Tailor, Admin) restrict access  
- **Boundary:** Validate pagination limits, ObjectId format checks, empty arrays  

### 2.3 Tools & Environment

| Tool | Version | Purpose |
|------|---------|---------|
| Jest | 30.0.0 | Test runner & assertions |
| @nestjs/testing | 11.0.1 | DI-aware test modules |
| ts-jest | 29.3.4 | TypeScript compilation |
| Supertest | 7.0.0 | HTTP integration tests |
| bcryptjs | (mocked) | Password hashing |
| nodemailer | (mocked) | Email transport |
| AWS SDK | (mocked) | S3 storage |

---

## 3. Modules Under Test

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

---

## 4. Entry & Exit Criteria

### 4.1 Entry Criteria
- Source code compiles without errors (`npm run build`)
- All dependencies installed (`npm install`)
- Test database mocks are configured

### 4.2 Exit Criteria
- All test suites pass (0 failures)
- Statement coverage ≥ 90%
- Function coverage ≥ 95%
- All critical defects resolved
- Test Execution Log completed

---

## 5. Test Execution

| Command | Purpose |
|---------|---------|
| `npm test` | Run all unit/integration tests |
| `npm run test:cov` | Run tests with code coverage report |
| `npm run test:e2e` | Run end-to-end tests (requires DB) |

### 5.1 Schedule

| Phase | Activity | Duration |
|-------|----------|----------|
| 1 | Fix existing test failures | 1 day |
| 2 | Create missing test suites | 2 days |
| 3 | Achieve ≥ 90% coverage | 1 day |
| 4 | Optimize & document | 1 day |

---

## 6. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| E2E tests require live MongoDB | High | Medium | Use mocked unit tests as primary validation |
| External API mocking incomplete | Medium | Low | Mock at boundary; test logic only |
| Guard coverage limited by inheritance | Medium | Low | Test via integration; accept known gap |
| Config files (3 lines each) at 0% | Low | Low | Trivial registrations; not worth testing |

---

## 7. Approvals

| Role | Name | Date |
|------|------|------|
| Developer / Tester | Naim Badawi | March 4, 2026 |
| Developer / Reviewer | Junaid | March 4, 2026 |
