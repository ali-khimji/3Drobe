# Sprint 1 Readiness (Final)

This packet captures the **Sprint 1** scope, refined acceptance criteria, estimates, dependencies, risks, and the mapping to business value and initial KPIs/OKRs—aligned to the **33 SP burndown**.

> **Sprint Goal:** Deliver a reliable foundation for the product by enabling users to **sign up, authenticate, manage a basic profile**, and **complete first scans** with **initial ordering** to a tailor.

---

## 1) Scope & Estimates

- **Sprint window:** 2 weeks  
- **Velocity target:** 33 SP (per burndown)  
- **Stories in scope:** **8**  
  - **Onboarding:** 12 SP → UO-01..05 (2,3,3,2,2)
  - **3D Scan (foundations):** 16 SP → SC-01 (8), SC-02 (8)
  - **Ordering:** 5 SP → TA-01 (5)

| Story | Title | SP | Sprint Target |
|---|---|---:|---:|
| UO-01 | Email/Password Sign-Up | 2 | 1 |
| UO-02 | OAuth Sign-In/Up | 3 | 1 |
| UO-03 | Profile Setup & Edit | 3 | 1 |
| UO-04 | Login & Session (“Remember me”) | 2 | 1 |
| UO-05 | Password Reset & Change | 2 | 1 |
| SC-01 | Guided Scan Capture | 8 | 1 |
| SC-02 | 3D Model Generation & Accuracy | 8 | 1 |
| TA-01 | Place Custom Suit Order | 5 | 1 |
|  | **Total** | **33** |  |

---

## 2) Stories in Scope — Refined Acceptance Criteria

> All criteria use **Given–When–Then** and include numeric targets. Non-functional targets appear in §6.

### UO-01 — Email/Password Sign-Up (2 SP)
- **Given** a unique valid email and a compliant password (≥12 chars, 1 upper, 1 lower, 1 digit, 1 symbol), **When** I submit the form, **Then** the account is created, the password is **bcrypt/argon2-hashed**, and I am redirected to profile setup in **≤ 1.0s P95**.  
- **Given** an email already registered, **When** I submit, **Then** I see “Email already registered” and no account is created.

**Dependencies:** Auth service, relational DB, transactional email, bcrypt/argon2  
**Primary risk:** duplicate emails → **Mitigation:** DB `UNIQUE(email)` + normalized emails; transactional create. **Contingency:** merge tooling & remediation runbook.

---

### UO-02 — OAuth Sign-In/Up (3 SP)
- **Given** I tap “Continue with Google/Apple,” **When** the provider completes successfully, **Then** a new account is created or the existing one is logged in and a session is issued **≤ 1.2s P95**.  
- **Given** provider denial/failure, **When** I return, **Then** I see an actionable error and remain signed out.

**Dependencies:** Google OAuth, Apple Sign In, redirect URIs, Auth service  
**Primary risk:** provider outage → **Mitigation:** email login fallback; circuit breakers; backoff; cache profile claims **15 min**.  
**Contingency:** switch CTA to email/password; temporarily extend session TTL (policy-gated).

---

### UO-03 — Profile Setup & Edit (3 SP)
- **Given** I’m signed in, **When** I save profile fields (name, style prefs), **Then** data persists and response completes **≤ 800ms P95**.  
- **Given** required fields missing, **When** I save, **Then** I see field-level errors; record not updated.

**Dependencies:** DB schema (User, Preferences), API gateway, session  
**Risk:** validation gaps → **Mitigation:** shared validation + DB constraints.

---

### UO-04 — Login & Session (“Remember me”) (2 SP)
- **Given** valid credentials or OAuth, **When** I log in, **Then** my profile loads **≤ 1.2s P95**.  
- **Given** “Remember me,” **When** I return within **30 days**, **Then** I remain signed in (refresh token rotation; server-side revocation honored).

**Dependencies:** Auth service, token store/Redis, device secure storage  
**Risk:** OAuth outage → **Mitigation:** email fallback; backoff; cache claims. **Contingency:** swap CTA; short-term TTL extension (policy-gated).

---

### UO-05 — Password Reset & Change (2 SP)
- **Given** I request a reset, **When** I submit my email, **Then** a one-time link valid **15 min** is sent and requests are rate-limited **≤ 3/hour/account** (IP throttled).  
- **Given** a valid link, **When** I set a compliant password, **Then** it is hashed and **all existing sessions are revoked**.

**Dependencies:** Email service, rate limiter/WAF, Auth service  
**Risk:** reset abuse → **Mitigation:** rate limits; CAPTCHA after 2 fails; no account enumeration. **Contingency:** tighten limits; block IPs; notify T&S.

---

### SC-01 — Guided Scan Capture (8 SP)
- **Given** camera permission, **When** I follow prompts (front/side/back), **Then** required frames are captured with **on-device QC** (blur/pose/lighting).  
- **Given** QC fails for any segment, **When** I proceed, **Then** I’m prompted to rescan that segment with feedback.  
- **Given** network drop during upload, **When** retries run, **Then** upload resumes (chunked) or is queued for later.

**Dependencies:** Camera/ARKit/ARCore, device permissions, QC heuristics, local cache  
**Risk:** poor capture quality → **Mitigation:** real-time QC prompts, device matrix. **Contingency:** manual measure entry; rescan flow; support flag.

---

### SC-02 — 3D Model Generation & Accuracy (8 SP)
- **Given** my provided height & weight, **When** model generation completes, **Then** key measurements (chest/waist/hip/shoulder/inseam) are within **±2.5 cm** of expected; outliers flagged.  
- **Given** a generated model, **When** I open preview, **Then** I can rotate/zoom; generation time **≤ 45s P95** from submit.

**Dependencies:** Reconstruction service (GPU workers + queue), object storage (S3/GCS), metadata DB  
**Risk:** slow/failing reconstruction → **Mitigation:** autoscale GPU workers; retry ≤3; timeouts; DLQ; async progress. **Contingency:** degrade to approximate rules; inform user; keep job queued.

---

### TA-01 — Place Custom Suit Order (5 SP)
- **Given** a selected style/fabric/color and active measurements, **When** I checkout, **Then** an order is created with **immutable measurement snapshot** and confirmation returns **≤ 2s P95**.  
- **Given** invalid/missing data, **When** I submit, **Then** I see field-level errors and no order is created.

**Dependencies:** Orders API, payments (if used), email/push notifications, snapshot store  
**Risk:** snapshot drift post-checkout → **Mitigation:** write-once snapshot & versioning. **Contingency:** recalc + user confirmation; notify tailor.

---

## 3) Cross-Story Dependencies (Sprint 1)

- **Auth foundation** (UO-01/02/04) precedes protected flows and order creation.  
- **Email provider & rate limiting** needed for **UO-01** & **UO-05**.  
- **SC-01** (capture) is a prerequisite for **SC-02** (generation).  
- **TA-01** depends on **auth**, **profile**, and **measurement snapshot** readiness.

---

## 4) Key Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation | Contingency |
|---|---:|---:|---|---|
| OAuth provider outage | Medium | High | Email login fallback; circuit breakers; backoff; cache claims | Switch CTA to email/password; extend session TTL (policy-gated) |
| Password reset abuse / brute force | Medium | Medium | Rate limits; CAPTCHA; no account enumeration | Tighten limits; block IPs; notify T&S |
| Email duplication / race conditions | Low | High | DB `UNIQUE(email)`; normalized emails; transactional create | Merge tooling; remediation runbook |
| Poor scan capture quality | Medium | Medium | On-device QC; real-time prompts; device matrix | Manual measure entry; rescan flow |
| 3D reconstruction latency/failures | Medium | High | Autoscale GPU; retries; timeouts; DLQ; async progress | Degraded approximate measurements; queue + notify |
| Snapshot drift for orders | Low | High | Immutable snapshot at order time | Recalculate & confirm; notify tailor |

---

## 5) Mapping to Business Value & Initial OKRs

**Objective O1 — Frictionless, secure onboarding**  
- **KR1:** Sign-up completion rate ≥ **65%** (UO-01, UO-02)  
- **KR2:** P95 time to first authenticated screen ≤ **1.5s** (UO-02, UO-04)  
- **KR3:** Password reset success rate ≥ **90%**; abuse FP ≤ **1%** (UO-05)

**Objective O2 — Foundational scanning & first order**  
- **KR4:** P95 scan capture to model preview ≤ **45s** (SC-01, SC-02)  
- **KR5:** First-order success rate ≥ **85%** for authenticated users (TA-01)

---

## 6) Non-Functional Targets (Sprint 1)

- **Availability:** Auth path **≥ 99.95%**; ordering checkout **≥ 99.9%**  
- **Performance SLAs:**  
  - Sign-up redirect **≤ 1.0s P95** (UO-01)  
  - OAuth session issuance **≤ 1.2s P95** (UO-02)  
  - Login to profile load **≤ 1.2s P95** (UO-04)  
  - Profile save **≤ 800ms P95** (UO-03)  
  - Model generation end-to-end **≤ 45s P95** (SC-02)  
  - Order creation **≤ 2.0s P95** (TA-01)
- **Security:** strong password policy; bcrypt/argon2 hashing; httpOnly/SameSite cookies; refresh token rotation **≤ 24h**; reset rate-limit **≤ 3/hour/account**; TLS 1.2+; data at rest AES-256.

---

## 7) Instrumentation & Reporting

- **Auth funnel:** impressions → provider click → provider success → session issued  
- **Latency dashboards:** P50/P95 for sign-up, OAuth callback, login, profile save, order create, model generation  
- **Reliability:** error rate < **0.5%** for auth and ordering APIs  
- **Security:** reset attempts per account/IP; CAPTCHA trigger rate; session revocation success  
- **Scan metrics:** QC fail rate; model generation success/latency; retry counts

---

## 8) Readiness Checklists

**Definition of Ready (DoR)**  
- Persona/value stated; **GWT** acceptance criteria finalized  
- Data fields & error states defined; metrics to instrument listed  
- Dependencies & feature flags identified; test approach noted

**Definition of Done (DoD)**  
- All GWT scenarios pass (automated where feasible)  
- SLAs met in staging; logs/metrics/traces in place  
- Security controls enforced (policy, hashing, rate limits)  
- Rollback plan & docs (API/runbooks) updated

---

## 9) Sprint 1 Backlog Table (Full)

| Backlog ID | Epic/Story Title | User Story (if applicable) | Priority | Story Points | Acceptance Criteria Example | Sprint Target | Dependencies | Risks & Mitigation + Contingencies |
|---|---|---|---:|---:|---|---:|---|---|
| **UO-01** | Email/Password Sign-Up | As a new user, I want to create an account with email & password so I can save my profile. | 1 | **2** | **Given** unique valid email + compliant password, **When** I submit, **Then** account created, password hashed, redirect **≤1.0s P95**. | 1 | Auth svc, DB, Email, bcrypt/argon2 | **Risk:** duplicates → **Mitigation:** `UNIQUE(email)`; normalization; transactional create. **Contingency:** merge tooling. |
| **UO-02** | OAuth Sign-In/Up | As a user, I want Google/Apple OAuth so onboarding is fast. | 1 | **3** | **Given** I tap provider, **When** flow succeeds, **Then** account created or login; session **≤1.2s P95**. | 1 | Google/Apple, redirects, Auth svc | **Risk:** provider outage → **Mitigation:** email fallback; circuit breakers; backoff; cached claims. **Contingency:** swap CTA; extend TTL (policy-gated). |
| **UO-03** | Profile Setup & Edit | As a user, I want to set up/edit my profile so recs are personalized. | 2 | **3** | **Given** signed in, **When** I save, **Then** persist **≤800ms P95**; **Given** required missing, **Then** errors. | 1 | DB schema, API gw, session | **Risk:** validation gaps → **Mitigation:** shared validation + DB constraints. |
| **UO-04** | Login & Session (“Remember me”) | As a returning user, I want fast login and long-lived sessions. | 1 | **2** | **Given** valid creds, **When** login, **Then** profile **≤1.2s P95**; **Given** “Remember me,” **When** ≤30 days, **Then** still signed in. | 1 | Auth svc, token store/Redis, secure device storage | **Risk:** OAuth outage → **Mitigation:** email fallback; backoff. **Contingency:** swap CTA; temporary TTL extension. |
| **UO-05** | Password Reset & Change | As a user, I want to reset or change my password. | 2 | **2** | **Given** reset request, **When** I submit email, **Then** link valid **15 min** (rate-limited **≤3/hour/account**); **Given** valid link, **When** set new password, **Then** old sessions revoked. | 1 | Email svc, rate limiter/WAF, Auth svc | **Risk:** brute force → **Mitigation:** rate-limits + CAPTCHA; no account enumeration. **Contingency:** tighten; block IPs; notify T&S. |
| **SC-01** | Guided Scan Capture | As a user, I want guided front/side/back scanning. | 1 | **8** | **Given** camera permission, **When** I follow prompts, **Then** required frames captured; **Given** QC fails, **Then** rescan that segment. | 1 | Camera/ARKit/ARCore, device perms, QC, cache | **Risk:** poor capture quality → **Mitigation:** QC prompts; device matrix. **Contingency:** manual entry; rescan flow. |
| **SC-02** | 3D Model Generation & Accuracy | As a user, I want a model that reflects my dimensions. | 1 | **8** | **Given** H/W inputs, **When** generation completes, **Then** measures within **±2.5 cm**; preview **≤45s P95**. | 1 | Reconstruction svc (GPU+queue), storage, DB | **Risk:** slow/failing reconstruction → **Mitigation:** autoscale; retries; timeouts; DLQ. **Contingency:** degraded approximate rules; notify + queue. |
| **TA-01** | Place Custom Suit Order | As a user, I want to submit an order to a tailor. | 1 | **5** | **Given** selected style/fabric/color and measurements, **When** I checkout, **Then** order snapshot created; confirmation **≤2s P95**. | 1 | Orders API, payments (opt), notifications, snapshot store | **Risk:** snapshot drift → **Mitigation:** write-once snapshot & versioning. **Contingency:** recalc & confirm; notify tailor. |

