# Sprint 1 Readiness

This packet summarizes the **Sprint 1** plan: scope, refined acceptance criteria, estimates, dependencies, risks, and the mapping from stories to business value and initial KPIs/OKRs.

> **Sprint Goal:** Enable users to reliably **create accounts, authenticate, and manage basic profiles** with secure password policies and recovery, establishing the foundation for all protected flows.

---

## Summary

- **Sprint window:** 1st Semester  
- **Stories in scope:** 5 (UO-01 … UO-05)  
- **Total story points:** **19 SP**  
- **Themes:** Authentication (email/password + OAuth), session management, profile CRUD, password reset

---

## Stories in Scope (Sprint Target = 1)

### UO-01 — Email/Password Sign-Up (5 SP)
**User story:** As a new user, I want to create an account with email & password so I can save my profile.  
**Acceptance Criteria (GWT):**
- **Given** a unique valid email and compliant password (≥12 chars, 1 upper, 1 lower, 1 digit, 1 symbol), **When** I submit, **Then** the account is created, the password is **bcrypt/argon2-hashed**, and I’m redirected to profile setup in **≤ 1s P95**.

**Dependencies:** Auth service, Relational DB, Email service (transactional), Password hashing (bcrypt/argon2)  
**Risks & Mitigation:**
- *Weak email uniqueness enforcement* → **Mitigation:** DB `UNIQUE(email)`; lowercase/normalize; transactional create.  
  **Contingency:** Merge tooling for duplicates; remediation runbook.

---

### UO-02 — OAuth Sign-In/Up (5 SP)
**User story:** As a user, I want Google/Apple OAuth so onboarding is fast.  
**Acceptance Criteria (GWT):**
- **Given** I tap “Continue with Google/Apple,” **When** the provider flow succeeds, **Then** a new account is created or an existing one is logged in, and a session is issued in **≤ 1.2s P95**.

**Dependencies:** Google OAuth, Apple Sign In, Redirect URI config, Auth service  
**Risks & Mitigation:**
- *OAuth provider outage (Google/Apple)* → **Mitigation:** Support email login; circuit breakers; exponential backoff; cache profile claims for 15 min.  
  **Contingency:** Switch login CTA to email/password; temporarily extend session TTL (policy-gated).
- *Weak email uniqueness* → **Mitigation:** DB `UNIQUE(email)`; normalize.  
  **Contingency:** Merge tooling; remediation runbook.

---

### UO-03 — Profile Setup & Edit (3 SP)
**User story:** As a user, I want to set up/edit my profile so recommendations are personalized.  
**Acceptance Criteria (GWT):**
- **Given** I’m signed in, **When** I save name and style preferences, **Then** the data persists and the response completes **≤ 800ms P95**.  
- **Given** required fields are missing, **When** I save, **Then** I see field-level errors.

**Dependencies:** DB schema (User, Preferences), API gateway, Auth session  
**Risks & Mitigation:** N/A (covered by platform auth/data risks)

---

### UO-04 — Login & Session (“Remember me”) (3 SP)
**User story:** As a returning user, I want fast login and long-lived sessions.  
**Acceptance Criteria (GWT):**
- **Given** valid credentials or OAuth, **When** I log in, **Then** my profile loads **≤ 1.2s P95**.  
- **Given** “Remember me,” **When** I reopen within **30 days**, **Then** I am still signed in (refresh token rotation).

**Dependencies:** Auth service, Token store/Redis, Device Keystore/Secure Enclave  
**Risks & Mitigation:**
- *OAuth provider outage* → **Mitigation:** Email login fallback; circuit breakers; backoff; cache claims.  
  **Contingency:** Switch CTA to email/password; temporarily extend session TTL (policy-gated).

---

### UO-05 — Password Reset & Change (3 SP)
**User story:** As a user, I want to reset or change my password.  
**Acceptance Criteria (GWT):**
- **Given** I request a reset, **When** I submit my email, **Then** a one-time link valid **15 min** is sent.  
- **Given** I open a valid link, **When** I set a compliant password, **Then** old sessions are revoked.

**Dependencies:** Email service, Rate limiter/WAF, Auth service  
**Risks & Mitigation:**
- *Password reset abuse / brute force* → **Mitigation:** Rate limit (≤ 3/hour/account, IP-based), CAPTCHA after 2 fails, no account enumeration.  
  **Contingency:** Tighten limits; block offending IPs; notify Trust & Safety.

---

## Estimates & Capacity

| Story | Points |
|---|---:|
| UO-01 | 5 |
| UO-02 | 5 |
| UO-03 | 3 |
| UO-04 | 3 |
| UO-05 | 3 |
| **Total** | **19** |

> Team can calibrate capacity at sprint planning; current aggregate is suitable for a 2-week sprint with 2–3 devs plus QA.

---

## Cross-Story Dependencies (Sprint 1)

- **Auth foundation (UO-01, UO-02, UO-04)** precedes any protected profile operations.  
- **Email provider & rate limiting** are required for **UO-01** (verification) and **UO-05** (reset).  
- **Token store/Redis + secure device storage** required for **“Remember me”** sessions (UO-04).

---

## Key Risks This Sprint

| Risk | Likelihood | Impact | Mitigation | Contingency |
|---|---:|---:|---|---|
| OAuth provider outage | Medium | High | Email login fallback; circuit breakers; backoff; cache claims | Switch CTA to email/password; extend session TTL (policy-gated) |
| Password reset abuse / brute force | Medium | Medium | Rate limits; CAPTCHA; no account enumeration | Tighten limits; block IPs; notify Trust & Safety |
| Email duplication / race conditions | Low | High | DB `UNIQUE(email)`; normalizing; transactional create | Merge tooling; remediation runbook |

---

## Mapping to Business Value & OKRs

**Objective O1:** Enable frictionless and secure onboarding.

- **KR1:** Sign-up completion rate ≥ **65%** for first-time visitors.  
  *Stories:* UO-01, UO-02  
- **KR2:** P95 time to first authenticated screen ≤ **1.5s**.  
  *Stories:* UO-02, UO-04  
- **KR3:** Password reset success rate ≥ **90%**; abuse false-positive rate ≤ **1%**.  
  *Stories:* UO-05

**Objective O2:** Establish reliable session & profile foundation.

- **KR4:** “Remember me” 30-day retention session validity ≥ **98%**.  
  *Stories:* UO-04  
- **KR5:** Profile save success (P95 latency ≤ **800ms**) ≥ **99%**.  
  *Stories:* UO-03

---

## Initial KPIs to Instrument in Sprint 1

- **Auth funnel:** impressions → provider click → provider success → session issued  
- **Latency SLAs:** P50/P95 for sign-up, OAuth callback, login, profile save  
- **Reliability:** error rate < **0.5%** across auth endpoints  
- **Security:** reset requests per account/IP; CAPTCHA trigger rate; session revocation success  
- **UX signals:** time-to-first-authenticated-screen; profile save success rate

---

## Definition of Ready (DoR)

- User story, value, **Given-When-Then** acceptance criteria complete  
- Error states and validation rules defined  
- Dependencies identified (services, creds, environments)  
- Test approach identified (unit/integration/e2e), metrics to capture

## Definition of Done (DoD)

- All GWT acceptance tests pass (automated where feasible)  
- Security controls (password policy, token rotation, rate limits) enforced  
- Logging/metrics/traces added (P50/P95, error rate, key events)  
- Docs updated (API, runbooks) and feature flags/rollback plan in place

---

## Out of Scope (Sprint 1)

- 3D scanning, model generation, secure scan storage (SC-01..04)  
- Customization and recommendations (CU-*, RE-*)  
- Tailor flows and dashboards (TA-*)

---

## Appendix: Non-Functional Targets (relevant to Sprint 1)

- **Availability:** Auth path ≥ **99.95%** this sprint  
- **Performance:**  
  - Sign-up redirect to profile ≤ **1.0s P95** (UO-01)  
  - OAuth session issuance ≤ **1.2s P95** (UO-02)  
  - Login to profile load ≤ **1.2s P95** (UO-04)  
  - Profile save ≤ **800ms P95** (UO-03)  
- **Security:**  
  - Strong password policy; hashed with bcrypt/argon2  
  - Rate limits: reset ≤ **3/hour/account**, IP throttling + CAPTCHA  
  - httpOnly/SameSite cookies; refresh token rotation ≤ **24h**

---