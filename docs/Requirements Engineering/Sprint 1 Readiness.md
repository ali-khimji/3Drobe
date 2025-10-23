# Sprint 1 Readiness (v1)

This packet summarizes the **Sprint 1** plan: scope, refined acceptance criteria, estimates, dependencies, risks, and a mapping from stories to business value and initial KPIs/OKRs.

> **Sprint Goal:** Enable users to **create accounts, authenticate, and manage basic profiles** with secure password policies and recovery—foundations for all protected flows.

---

## Scope & Estimates (Sprint 1 only)

- **Sprint window:** 2 weeks  
- **Stories in scope:** UO-01 … UO-05  
- **Story points (updated):** **12 SP** total  
  - UO-01 = 2, UO-02 = 3, UO-03 = 3, UO-04 = 2, UO-05 = 2

| Story | Title | SP | Sprint Target |
|---|---|---:|---:|
| **UO-01** | Email/Password Sign-Up | **2** | 1 |
| **UO-02** | OAuth Sign-In/Up (Google, Apple) | **3** | 1 |
| **UO-03** | Profile Setup & Edit | **3** | 1 |
| **UO-04** | Login & Session (“Remember me”) | **2** | 1 |
| **UO-05** | Password Reset & Change | **2** | 1 |
|  | **Total** | **12** |  |

---

## Stories in Scope — Details (refined acceptance criteria)

### UO-01 — Email/Password Sign-Up (2 SP)
**User story:** As a new user, I want to create an account with email & password so I can save my profile.  
**Acceptance Criteria (Given–When–Then)**
- **Given** a unique, valid email and a compliant password (≥12 chars, 1 upper, 1 lower, 1 digit, 1 symbol), **When** I submit the form, **Then** an account is created, the password is **bcrypt/argon2-hashed**, and I’m redirected to profile setup in **≤ 1.0s P95**.
- **Given** an email already registered, **When** I submit, **Then** I see “Email already registered” and no account is created.

**Dependencies:** Auth service, relational DB, email/txn mail service, password hashing library  
**Primary Risk & Mitigation:** Email duplication race → **UNIQUE(email)** + normalized/lowercased emails; transactional create.  
**Contingency:** Merge tooling for duplicates; remediation runbook.

---

### UO-02 — OAuth Sign-In/Up (3 SP)
**User story:** As a user, I want to sign up/log in with Google or Apple so onboarding is fast.  
**Acceptance Criteria (GWT)**
- **Given** I tap “Continue with Google/Apple,” **When** the provider completes successfully, **Then** a new account is created (or an existing one is linked) and a session is issued in **≤ 1.2s P95**.
- **Given** the provider denies or fails, **When** I return to the app, **Then** I see an actionable error and remain signed out.

**Dependencies:** Google OAuth, Apple Sign In, redirect URI config, Auth service  
**Primary Risk & Mitigation:** Provider outage → email login fallback, circuit breakers, exponential backoff, cache profile claims **15 min**.  
**Contingency:** Switch CTA to email/password; temporarily extend session TTL (policy-gated).

---

### UO-03 — Profile Setup & Edit (3 SP)
**User story:** As a user, I want to set up/edit my profile (name, style preferences) so recommendations are personalized.  
**Acceptance Criteria (GWT)**
- **Given** I’m signed in, **When** I save profile fields, **Then** the data persists and the response completes **≤ 800ms P95**.
- **Given** required fields are missing, **When** I save, **Then** I see field-level validation errors.

**Dependencies:** DB schema (User, Preferences), API gateway, active session  
**Risk:** Data validation gaps → server + client validation; schema constraints.

---

### UO-04 — Login & Session (“Remember me”) (2 SP)
**User story:** As a returning user, I want fast login and long-lived sessions.  
**Acceptance Criteria (GWT)**
- **Given** valid credentials (or OAuth), **When** I log in, **Then** my profile loads **≤ 1.2s P95**.
- **Given** I select “Remember me,” **When** I return within **30 days**, **Then** I remain signed in (refresh token rotation; revocation respected).

**Dependencies:** Auth service, token store/Redis, device secure storage (Keystore/Secure Enclave)  
**Risk:** OAuth outage → same mitigations as UO-02; **Contingency:** swap CTA, extend TTL short-term (policy-gated).

---

### UO-05 — Password Reset & Change (2 SP)
**User story:** As a user, I want to reset or change my password.  
**Acceptance Criteria (GWT)**
- **Given** I request a reset, **When** I submit my email, **Then** I receive a one-time link valid **15 min** (rate-limited ≤ **3/hour/account**, IP throttled).
- **Given** I open a valid link, **When** I set a compliant password, **Then** the new password is hashed and all existing sessions are revoked.

**Dependencies:** Email service, rate limiter/WAF, auth service  
**Primary Risk & Mitigation:** Reset abuse/brute force → strict rate limits, CAPTCHA after 2 fails, no account enumeration.  
**Contingency:** Tighten limits; block abusive IPs; notify Trust & Safety.

---

## Cross-Story Dependencies (Sprint 1)

- **Auth foundation** (UO-01, UO-02, UO-04) must land before any protected profile operations.  
- **Email provider & rate limiting** are required for **UO-01** (verification/notifications) and **UO-05** (password reset).  
- **Token store/Redis + device secure storage** are required for “Remember me” (UO-04).

---

## Key Risks This Sprint

| Risk | Likelihood | Impact | Mitigation | Contingency |
|---|---:|---:|---|---|
| OAuth provider outage | Medium | High | Email login fallback; circuit breakers; backoff; cache claims | Switch CTA to email/password; extend session TTL (policy-gated) |
| Password reset abuse / brute force | Medium | Medium | Rate limits; CAPTCHA; no account enumeration | Tighten limits; block IPs; notify Trust & Safety |
| Email duplication / race conditions | Low | High | DB `UNIQUE(email)`; normalization; transactional create | Merge tooling; remediation runbook |

---

## Mapping to Business Value & OKRs

**Objective O1:** Enable frictionless and secure onboarding.

- **KR1:** Sign-up completion rate ≥ **65%** for first-time visitors.  
  _Stories:_ UO-01, UO-02
- **KR2:** P95 time to first authenticated screen ≤ **1.5s**.  
  _Stories:_ UO-02, UO-04
- **KR3:** Password reset success rate ≥ **90%**; abuse false-positive rate ≤ **1%**.  
  _Story:_ UO-05

**Objective O2:** Establish reliable session & profile foundation.

- **KR4:** “Remember me” 30-day retention session validity ≥ **98%**.  
  _Story:_ UO-04  
- **KR5:** Profile save success (P95 ≤ **800ms**) ≥ **99%**.  
  _Story:_ UO-03

---

## Initial KPIs to Instrument in Sprint 1

- **Auth funnel:** impressions → provider click → provider success → session issued  
- **Latency SLAs:** P50/P95 for sign-up, OAuth callback, login, profile save  
- **Reliability:** error rate < **0.5%** across auth endpoints  
- **Security:** reset requests per account/IP; CAPTCHA trigger rate; session revocation success  
- **UX signals:** time-to-first-authenticated-screen; profile save success rate

---

## Non-Functional Targets (Sprint 1)

- **Availability:** Auth path **≥ 99.95%** this sprint  
- **Performance:**  
  - Sign-up redirect to profile **≤ 1.0s P95** (UO-01)  
  - OAuth session issuance **≤ 1.2s P95** (UO-02)  
  - Login to profile load **≤ 1.2s P95** (UO-04)  
  - Profile save **≤ 800ms P95** (UO-03)  
- **Security:**  
  - Strong password policy; bcrypt/argon2 hashing  
  - Reset rate limit **≤ 3/hour/account**; IP throttling + CAPTCHA  
  - httpOnly/SameSite cookies; refresh token rotation **≤ 24h**

---

## Definition of Ready (DoR)

- User story, business value, and **Given–When–Then** criteria complete  
- Error states and validation rules defined  
- Dependencies identified (services, creds, environments)  
- Test approach identified (unit/integration/e2e), metrics to capture

## Definition of Done (DoD)

- All GWT acceptance tests pass (automated where feasible)  
- Security controls (password policy, token rotation, rate limits) enforced  
- Logging/metrics/traces added (P50/P95, error rate, key events)  
- Docs updated (API, runbooks); feature flags & rollback plan in place

---

## Out of Scope (explicitly not in Sprint 1)

- 3D scanning and model generation/storage (SC-01..04)  
- Customization and recommendations (CU-*, RE-*)  
- Tailor flows and dashboards (TA-*)

---

## Appendix A — Sprint 1 Backlog Table (subset)

| Backlog ID | Epic/Story Title | User Story (if applicable) | Priority | Story Points | Acceptance Criteria Example | Sprint Target | Dependencies | Risks & Mitigation + Contingencies |
|---|---|---|---:|---:|---|---:|---|---|
| **UO-01** | Email/Password Sign-Up | As a new user, I want to create an account with email & password so I can save my profile. | 1 | **2** | **Given** unique valid email + compliant password, **When** I submit, **Then** account is created, password hashed, redirect to profile in **≤1.0s P95**. | 1 | Auth svc, DB, Email svc, bcrypt/argon2 | **Risk:** duplicate emails → **Mitigation:** `UNIQUE(email)`, normalization; **Contingency:** merge tooling. |
| **UO-02** | OAuth Sign-In/Up | As a user, I want Google/Apple OAuth so onboarding is fast. | 1 | **3** | **Given** I tap provider, **When** flow succeeds, **Then** account created or login, session issued **≤1.2s P95**. | 1 | Google/Apple, redirects, Auth svc | **Risk:** provider outage → **Mitigation:** email fallback, circuit breakers; **Contingency:** swap CTA, extend TTL (policy-gated). |
| **UO-03** | Profile Setup & Edit | As a user, I want to set up/edit my profile so recs are personalized. | 2 | **3** | **Given** signed in, **When** I save profile, **Then** persist **≤800ms P95**; **Given** required missing, **Then** errors. | 1 | DB schema, API gw, session | **Risk:** validation gaps → **Mitigation:** server + client validation. |
| **UO-04** | Login & Session (“Remember me”) | As a returning user, I want fast login and long-lived sessions. | 1 | **2** | **Given** valid creds, **When** login, **Then** profile loads **≤1.2s P95**; **Given** “Remember me,” **When** ≤30 days, **Then** still signed in. | 1 | Auth svc