# Product Backlog — Sprint 1 & Sprint 2 Plan

This doc lists **all stories** and splits them into **Sprint 1** and **Sprint 2**.  
Sprint 1 is aligned to your burndown and estimation:

- **Sprint 1 total:** **33 SP**
  - Onboarding = **12 SP** (UO-01..05)
  - 3D Scan (foundations) = **16 SP** (SC-01, SC-02)
  - Ordering = **5 SP** (TA-01)
- **Sprint 2 total:** **51 SP** (everything else)
- **Grand total:** **84 SP**

> All acceptance criteria use **Given–When–Then** and include numeric targets where relevant.

---

## Backlog Table — **Sprint 1** (33 SP)

| Backlog ID | Epic/Story Title | User Story (if applicable) | Priority | Story Points | Acceptance Criteria Example | Sprint Target | Dependencies | Risks & Mitigation + Contingencies |
|---|---|---|---:|---:|---|---:|---|---|
| **UO-01** | Email/Password Sign-Up | As a new user, I want to create an account with email & password so I can save my profile. | 1 | **2** | **Given** a unique valid email and compliant password (≥12 chars, 1 upper, 1 lower, 1 digit, 1 symbol), **When** I submit, **Then** account is created, password is bcrypt/argon2-hashed, and I’m redirected to profile setup **≤1.0s P95**. | **1** | Auth service, Relational DB, Email (transactional), bcrypt/argon2 | **Risk:** duplicate emails → **Mitigation:** DB `UNIQUE(email)`, normalization; transactional create. **Contingency:** merge tooling & remediation runbook. |
| **UO-02** | OAuth Sign-In/Up | As a user, I want Google/Apple OAuth so onboarding is fast. | 1 | **3** | **Given** I tap “Continue with Google/Apple,” **When** provider flow succeeds, **Then** new account is created or existing one logged in; session issued **≤1.2s P95**. | **1** | Google OAuth, Apple Sign In, Redirect URIs, Auth service | **Risk:** provider outage → **Mitigation:** email login fallback; circuit breakers; backoff; cache claims 15 min. **Contingency:** switch CTA to email/password; temporarily extend session TTL (policy-gated). |
| **UO-03** | Profile Setup & Edit | As a user, I want to set up/edit my profile so recommendations are personalized. | 2 | **3** | **Given** I’m signed in, **When** I save profile fields, **Then** data persists and response completes **≤800ms P95**; **Given** required fields missing, **When** I save, **Then** I see errors. | **1** | DB schema (User, Preferences), API gateway, Session | **Risk:** validation gaps → **Mitigation:** server + client validation; schema constraints. |
| **UO-04** | Login & Session (“Remember me”) | As a returning user, I want fast login and long-lived sessions. | 1 | **2** | **Given** valid creds/OAuth, **When** I log in, **Then** profile loads **≤1.2s P95**; **Given** “Remember me,” **When** I return within **30 days**, **Then** I’m still signed in (refresh token rotation). | **1** | Auth service, Token store/Redis, Device secure storage | **Risk:** OAuth outage → **Mitigation:** email fallback, backoff, cache claims. **Contingency:** swap CTA; short-term TTL extension (policy-gated). |
| **UO-05** | Password Reset & Change | As a user, I want to reset or change my password. | 2 | **2** | **Given** I request a reset, **When** I submit my email, **Then** a link valid **15 min** is sent (rate-limited **≤3/hour/account**); **Given** a valid link, **When** I set a compliant password, **Then** old sessions are revoked. | **1** | Email service, Rate limiter/WAF, Auth service | **Risk:** reset abuse/brute force → **Mitigation:** rate limits, CAPTCHA after 2 fails, no account enumeration. **Contingency:** tighten limits; block IPs; notify T&S. |
| **SC-01** | Guided Scan Capture | As a user, I want guided front/side/back scanning. | 1 | **8** | **Given** camera permission, **When** I follow prompts, **Then** required frames are captured; **Given** poor lighting/pose, **When** QC fails, **Then** I’m prompted to rescan that segment. | **1** | Camera/ARKit/ARCore, Device permissions, QC heuristics, Local cache | **Risk:** poor capture quality → **Mitigation:** on-device QC (blur/pose), real-time feedback, device matrix. **Contingency:** manual measure entry; rescan flow; support flag. |
| **SC-02** | 3D Model Generation & Accuracy | As a user, I want a model that reflects my dimensions. | 1 | **8** | **Given** my height/weight, **When** generation completes, **Then** key measures are within **±2.5 cm**; preview loads **≤45s P95** from submit. | **1** | Reconstruction service (GPU workers/queue), Object storage (S3/GCS), Metadata DB | **Risk:** slow/failing reconstruction → **Mitigation:** async jobs, autoscale, retry ≤3, timeouts, DLQ. **Contingency:** degraded approximate rules; inform user; queue. |
| **TA-01** | Place Custom Suit Order | As a user, I want to submit an order to a tailor. | 1 | **5** | **Given** selected style/fabric/color and measurements, **When** I checkout, **Then** an order with an immutable measurement snapshot is created and confirmation returns **≤2s P95**. | **1** | Orders API, Payments (if used), Email/Push, Snapshot store | **Risk:** snapshot drift → **Mitigation:** write-once snapshot & versioning. **Contingency:** recalc + user confirm; notify tailor. |

**Sprint 1 total = 33 SP**

---

## Backlog Table — **Sprint 2** (51 SP)

> Remaining backlog grouped to complete scanning, customization, recommendations, and tailor tools.

| Backlog ID | Epic/Story Title | User Story (if applicable) | Priority | Story Points | Acceptance Criteria Example | Sprint Target | Dependencies | Risks & Mitigation + Contingencies |
|---|---|---|---:|---:|---|---:|---|---|
| **SC-03** | Secure Scan Storage & Deletion | As a user, I want scans stored securely and deletable. | 1 | **3** | **Given** upload completes, **When** stored, **Then** data is TLS 1.2+ in transit & AES-256 at rest; **Given** I confirm delete, **When** processed, **Then** files & derivatives are purged (soft-delete **7 days**). | **2** | Object storage, KMS, IAM, Privacy workflows | **Risk:** storage misconfig → **Mitigation:** private buckets; deny public ACLs; policy tests; audits. **Contingency:** rotate keys; revoke tokens; incident response & user notice. |
| **SC-04** | Re-Scan & Replace | As a user, I want to re-scan and replace older models. | 2 | **3** | **Given** an active model, **When** I finish a re-scan, **Then** new model becomes active and old model is archived **30 days**; preferences preserved. | **2** | Storage versioning, DB flags, Background cleanup | — |
| **CU-01** | Style Toggle on Avatar | As a user, I want to try suit styles (slim/regular/tux). | 2 | **5** | **Given** my model is loaded, **When** I select a style, **Then** avatar updates **≤300ms P95** and selection persists. | **2** | Render pipeline (Unity/WebGL/Metal/Vulkan), Asset CDN, Cache | **Risk:** low-end device FPS issues → **Mitigation:** LOD assets; lazy load; fallback static previews. **Contingency:** force static mode; reduce texture sizes. |
| **CU-02** | Fabric/Material Selection | As a user, I want to change fabrics. | 3 | **5** | **Given** an active style, **When** I choose wool/silk/cotton, **Then** texture updates (or static preview if unsupported) and is saved. | **2** | Asset pipeline/processor, CDN invalidation, Admin catalog data | **Risk:** render perf → **Mitigation:** LOD; lazy load; frame-budget monitor. **Contingency:** static mode; smaller textures. |
| **CU-03** | Color & Pattern | As a user, I want to tailor colors/patterns and save looks. | 3 | **3** | **Given** a palette, **When** I switch color/pattern, **Then** preview updates **≤300ms P95**; **When** I tap “Save look,” **Then** combo is stored. | **2** | UI state + render pipeline, DB (SavedLooks), CDN | **Risk:** same as CU-01 → **Mitigation/Contingency:** same controls. |
| **RE-01** | Body-Based Recommendations | As a user, I want recs based on body type. | 1 | **5** | **Given** an active model, **When** I open Recommendations, **Then** ≥**6** items return **≤800ms P95** ranked by fit rules; **When** model changes, **Then** list re-ranks. | **2** | Feature store (measurements), Recs rules/engine, Inference (opt.) | **Risk:** cold start → **Mitigation:** rule-based defaults; popularity; background feature calc. **Contingency:** editorial picks; widen filters; cache warmers. |
| **RE-02** | Occasion-Based Recommendations | As a user, I want recs by occasion. | 2 | **3** | **Given** I select Wedding/Business/Casual, **When** applied, **Then** ≥**3** relevant items per category are shown. | **2** | Taxonomy, Tagging pipeline, Recs service | **Risk:** taxonomy inconsistency → **Mitigation:** controlled vocab; admin validation; QA. **Contingency:** batch retag; hide low-quality items; editor overrides. |
| **RE-03** | Trending Styles (Low priority) | As a user, I want to see trending styles. | 3 | **5** | **Given** I open Home/Recommendations, **When** the module loads, **Then** trending items are shown (updated **daily**) and load **≤600ms P95**. | **2** | Recs service, Analytics/telemetry, Cache | **Risk:** trend spikes/aliasing → **Mitigation:** smoothing windows; bot filtering. **Contingency:** editorial curation; freeze list. |
| **RE-04** | Best-Fit with Preferences | As a user, I want “best fit” considering my preferences. | 2 | **5** | **Given** preferences + measurements, **When** I open Best Fit, **Then** I see the top **3** with explanation badges and can save them. | **2** | Recs service, Feature store | **Risk:** weak explanations → **Mitigation:** rule-based rationale templates; A/B tests. **Contingency:** hide badges temporarily. |
| **TA-02** | Tailor Catalog Management | As a tailor, I want to upload/update my catalog. | 2 | **3** | **Given** tailor role, **When** I upload items, **Then** they’re validated and visible after processing **≤60s P95**; edits propagate **≤1 min**. | **2** | Tailor RBAC, Admin UI, Image processor/AV scan, CDN | **Risk:** taxonomy inconsistency; unauthorized access → **Mitigation:** controlled vocabulary + admin validation; RBAC + MFA; audit logs. **Contingency:** batch retag; kill sessions; rotate keys; incident response. |
| **TA-03** | Measurements Delivery & Notifications | As a tailor, I want structured measurements and alerts. | 2 | **3** | **Given** a new order, **When** created, **Then** tailor dashboard shows structured measures and a notification is sent **≤30s**. | **2** | Notifications svc (email/push), Queue/DLQ, Tailor dashboard | **Risk:** notification delays/drops → **Mitigation:** retries; DLQ; provider failover; idempotence. **Contingency:** manual resend; status banner; switch channel. |
| **TA-04** | Tailor Order Dashboard | As a tailor, I want to view/manage orders & status. | 2 | **8** | **Given** I open Orders, **When** I update status (In Progress/Completed/Shipped), **Then** change is persisted with audit log and visible to customer **≤2s**. | **2** | Admin UI, RBAC/MFA, Orders DB, Audit logging | **Risk:** unauthorized access → **Mitigation:** RBAC + MFA; least-privilege IAM; audit alerts. **Contingency:** kill sessions; rotate keys; incident response. |

**Sprint 2 total = 51 SP**

---

## Roll-Up Summary

- **Sprint 1 (Foundations):** Auth + Profile + Initial Scan + Ordering checkout (33 SP)
- **Sprint 2 (Depth & UX):** Scan mgmt, Customization, Recommendations, Tailor tools (51 SP)

> This split preserves feasibility for your burndown and keeps high-risk dependencies (auth & scan generation) front-loaded.

---

