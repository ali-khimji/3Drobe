# Sprint 2 Readiness (Final)

This document captures the **Sprint 2** scope, refined acceptance criteria, estimates, team assignments, dependencies, risks, and the mapping to business value—building upon Sprint 1's foundation.

> **Sprint Goal:** Integrate the 3D scanning backend, enhance suit customization with visual previews, implement body-based recommendation engine, and deliver enhanced tailor management tools to complete the end-to-end custom suit ordering experience.

---

## 1) Scope & Estimates

- **Sprint window:** January 5, 2026 - February 11, 2026 (5 weeks)
- **Team capacity:** 68 SP (distributed across 5 developers)
- **Stories in scope:** **14** (7 SP carryover + 61 SP new work)
  - **3D Scanning Integration:** 23 SP → SC-01, SC-02, SC-03, SC-04, SC-05 (5+5+3+1+8)
  - **Customization & Avatar:** 9 SP → CU-01, CU-02, CU-03 (3+3+3)
  - **Recommendation Engine:** 8 SP → RE-02, RE-04 (3+5)
  - **Tailor Tools:** 11 SP → TA-02, TA-03, TA-04 (3+3+5)
  - **Infrastructure & Deployment:** 18 SP → IN-01, IN-02, IN-03 (5+8+5)

| Story | Title | SP | Sprint Target | Assigned To |
|---|---|---:|---:|---|
| SC-01 | Scan Backend Integration (carryover) | 5 | 2 | Ali Alibhai |
| SC-02 | 3D Model Generation (carryover) | 5 | 2 | Ali Alibhai |
| SC-03 | Secure Scan Storage & Deletion | 3 | 2 | Ali Alibhai |
| SC-04 | Re-Scan & Replace | 1 | 2 | Ali Alibhai |
| SC-05 | 3D Suit Fitting on User Model | 8 | 2 | Ali Khimji |
| CU-01 | Style Toggle on Avatar | 3 | 2 | Naim |
| CU-02 | Fabric/Material Selection | 3 | 2 | Naim |
| CU-03 | Color & Pattern | 3 | 2 | Naim |
| RE-02 | Occasion-Based Recommendations | 3 | 2 | Junaid |
| RE-04 | Best-Fit with Preferences | 5 | 2 | Junaid |
| TA-02 | Tailor Catalog Management | 3 | 2 | Junaid |
| TA-03 | Measurements Delivery & Notifications | 3 | 2 | Ali Khimji |
| TA-04 | Tailor Order Dashboard Enhancements | 5 | 2 | Junaid |
| IN-01 | AWS Infrastructure & Environment Setup | 5 | 2 | Ashraf |
| IN-02 | React Native to NestJS API Integration | 8 | 2 | Ashraf |
| IN-03 | Application Deployment & Environment Config | 5 | 2 | Ali Khimji + Ashraf |
|  | **Total** | **68** |  |  |

**Team workload:** Ali Alibhai (14 SP), Ashraf (13 SP: IN-01, IN-02, half of IN-03, UO-02/UO-05), Ali Khimji (13.5 SP: SC-05, TA-03, half of IN-03), Junaid (13 SP), Naim (9 SP)

**Note:** Carryover items UO-02 (Apple OAuth, 1 SP) + UO-05 (Email Reset, 1 SP) are stretch goals. RE-03 (Trending Styles) and RE-01 (Body-Based Recommendations) are deprioritized.

---

## 2) Sprint 1 Completion & Carryover

**Sprint 1 delivered 28 SP out of 33 SP planned (about 85% completion)**

| User Story ID | Story Title | Status in Sprint 1 | Action for Sprint 2 | Notes/Reason |
|---|---|---|---|---|
| **UO-01** | Email/Password Sign-Up | ✅ Complete | – | Fully functional with validation |
| **UO-02** | OAuth Sign-In/Up | ⚠️ Partial (2/3 SP) | **Carryover 1 SP** | Google OAuth working; Apple backend incomplete |
| **UO-03** | Profile Setup & Edit | ✅ Complete | – | Full profile management implemented |
| **UO-04** | Login & Session | ✅ Complete | – | JWT with refresh tokens working |
| **UO-05** | Password Reset & Change | ⚠️ Partial (2/2 SP) | **Carryover 1 SP** | Password change works; email flow needs SMTP config |
| **SC-01** | Guided Scan Capture | ⚠️ Partial (6/8 SP) | **Carryover 5 SP** | Frontend captures 150 images; backend integration missing |
| **SC-02** | 3D Model Generation | ⚠️ Partial (5/8 SP) | **Carryover 5 SP** | Python pipeline developed; SMPL fitting + API integration incomplete |
| **TA-01** | Place Custom Suit Order | ✅ Complete | – | Full order workflow functional |

**Carryover total: 7 SP** (UO-02: 1 SP, UO-05: 1 SP, SC-01: 5 SP, SC-02: 5 SP - but only counting 7 SP towards new work)

**New work planned for Sprint 2:**

| User Story ID | Story Title | SP | Priority | Team Assignment |
|---|---|---:|---:|---|
| **SC-03** | Secure Scan Storage & Deletion | 3 | High | Ali Alibhai |
| **SC-04** | Re-Scan & Replace | 1 | High | Ali Alibhai |
| **SC-05** | 3D Suit Fitting on User Model | 8 | High | Ali Khimji |
| **CU-01** | Style Toggle on Avatar | 3 | High | Naim |
| **CU-02** | Fabric/Material Selection | 3 | High | Naim |
| **CU-03** | Color & Pattern | 3 | High | Naim |
| **RE-02** | Occasion-Based Recommendations | 3 | Medium | Junaid |
| **RE-04** | Best-Fit with Preferences | 5 | Medium | Junaid |
| **TA-02** | Tailor Catalog Management | 3 | High | Junaid |
| **TA-03** | Measurements Delivery & Notifications | 3 | High | Ali Khimji |
| **TA-04** | Tailor Order Dashboard Enhancements | 5 | High | Junaid |
| **IN-01** | AWS Infrastructure & Environment Setup | 5 | High | Ashraf |
| **IN-02** | React Native to NestJS API Integration | 8 | High | Ashraf |
| **IN-03** | Application Deployment & Environment Config | 5 | High | Ali Khimji + Ashraf |

**New work total: 61 SP** | **Sprint 2 total: 68 SP (7 carryover + 61 new)**

**Stretch goals (if capacity allows):** UO-02 (Apple OAuth, 1 SP), UO-05 (Email Reset, 1 SP), RE-03 (Trending Styles, 3 SP), RE-01 (Body-Based Recommendations, 5 SP)

---

## 3) Cross-Story Dependencies (Sprint 2)

- **IN-02** (API Integration) depends on backend APIs being available and enables frontend features
- **IN-03** (Deployment) depends on **IN-01** (AWS Infrastructure) and enables production rollout
- **SC-01** (Scan Backend Integration) is prerequisite for **SC-02** (3D Model Generation) and **SC-04** (Re-Scan)
- **SC-02** enables **SC-03** (Secure Storage), **SC-04** (Re-Scan), **SC-05** (3D Suit Fitting), **RE-01** (Body-Based Recommendations), and **CU-01** (Style Toggle on Avatar)
- **SC-05** (3D Suit Fitting) is prerequisite for **CU-01** (Style Toggle) → **CU-02** (Fabric Selection) → **CU-03** (Color & Pattern)
- **RE-01** enables **RE-02** (Occasion-Based), **RE-03** (Trending Styles), and **RE-04** (Best-Fit with Preferences)
- **TA-02** (Tailor Catalog) and **TA-04** (Order Dashboard) are prerequisites for **TA-03** (Measurements Delivery & Notifications)

**Critical path:** IN-01 → SC-01 → SC-02 → SC-05 → CU-01 (infrastructure and scanning unlock all features)

---

## 4) Stories in Scope — Refined Acceptance Criteria

> All criteria use **Given–When–Then** format with numeric targets.

### SC-01 — Scan Backend Integration (Carryover, 5 SP)
**Assigned:** Ali Alibhai

- **Given** user completes scan capture (150 images), **When** frontend sends images to `/api/scans/upload`, **Then** images validated and stored in S3 within 5s
- **Given** images stored, **When** upload completes, **Then** background job queued in Bull to trigger Python pipeline
- **Given** job queued, **When** it executes, **Then** Python scanner invoked with scan ID, user height, S3 image paths
- **Given** backend API called, **When** processing initiated, **Then** job status trackable and user notified of progress

**Dependencies:** AWS S3, Bull queue, Python scanner CLI  
**Risk:** Large uploads may timeout → **Mitigation:** Chunked upload, resumable uploads, progress tracking

---

### SC-02 — 3D Model Generation (Carryover, 5 SP)
**Assigned:** Ali Alibhai

- **Given** Python scanner triggered, **When** processing completes, **Then** mesh OBJ file and measurements JSON generated within 3-5 minutes P95
- **Given** measurements extracted, **When** saved to DB, **Then** include chest, waist, hip, shoulder, inseam with ±2.5cm accuracy
- **Given** generation fails, **When** retries exhausted, **Then** user notified and can re-scan
- **Given** 150+ rotation frames uploaded, **When** pipeline runs, **Then** SAM2 segmentation, view selection, scale estimation (ArUco + user height), and ROMP mesh generation complete successfully

**Dependencies:** SC-01, GPU workers (AWS EC2/Lambda), SAM2 segmentation model, ROMP body model  
**Risk:** Complex computer vision pipeline with multiple stages → **Mitigation:** Pre-trained SAM2 and ROMP models, GPU acceleration, buffer time for processing

---

### SC-03 — Secure Scan Storage & Deletion (3 SP)
**Assigned:** Ali Alibhai

- **Given** scan data uploaded, **When** stored, **Then** uses TLS 1.2+ in transit and AES-256 encryption at rest
- **Given** user requests scan deletion, **When** confirmed, **Then** images and mesh soft-deleted (flagged) and purged after 7 days
- **Given** scan soft-deleted, **When** user accesses it, **Then** sees "Scan deleted" message

**Dependencies:** AWS S3, KMS, IAM policies  
**Risk:** GDPR compliance → **Mitigation:** Document retention policy, audit logs

---

### SC-04 — Re-Scan & Replace (1 SP)
**Assigned:** Ali Alibhai

- **Given** existing scan, **When** I initiate re-scan, **Then** call SC-01 API again and new scan created
- **Given** re-scan completes, **When** new model active, **Then** old model archived for 30 days

**Dependencies:** SC-01, SC-02, SC-03

---

### SC-05 — 3D Suit Fitting on User Model (8 SP)
**Assigned:** Ali Khimji

- **Given** user's 3D body model generated, **When** suit style selected, **Then** suit mesh automatically fitted to user's body dimensions within 2s P95
- **Given** suit fitted to model, **When** rendered, **Then** suit conforms to body shape with realistic draping and no clipping artifacts
- **Given** body measurements change, **When** model updated, **Then** suit refits automatically to new dimensions
- **Given** different suit styles (slim/regular/tux), **When** applied, **Then** each style fits appropriately to body type with style-specific adjustments

**Dependencies:** SC-02 (3D body model), suit mesh assets  
**Risk:** Complex mesh deformation and physics → **Mitigation:** Use parametric fitting algorithms; pre-compute deformation weights; test across body types

---

### CU-01 — Style Toggle on Avatar (3 SP)
**Assigned:** Naim

- **Given** 3D model loaded, **When** I select style, **Then** avatar updates within 300ms P95
- **Given** I switch between styles, **When** rendering, **Then** selection persists in my profile
- **Given** device is low-end, **When** 3D rendering fails, **Then** I see static preview images instead

**Dependencies:** SC-02 (mesh generation), SC-05 (suit fitting), CDN for assets  
**Risk:** Performance on mobile → **Mitigation:** LOD assets, lazy loading, frame budget monitoring

---

### CU-02 — Fabric/Material Selection (3 SP)
**Assigned:** Naim

- **Given** selected style, **When** I choose fabric, **Then** texture updates on avatar (or shows static preview)
- **Given** fabric applied, **When** I save, **Then** selection stored in my profile
- **Given** rendering unsupported, **When** I select fabric, **Then** I see static image preview

**Dependencies:** CU-01, asset pipeline  
**Risk:** Same as CU-01 → **Mitigation:** LOD, static fallback

---

### CU-03 — Color & Pattern (3 SP)
**Assigned:** Naim

- **Given** color palette, **When** I select color/pattern, **Then** preview updates within 300ms P95
- **Given** I tap "Save Look", **When** confirmed, **Then** combination stored in my saved looks
- **Given** saved looks, **When** I view them, **Then** I can apply any saved look to new order

**Dependencies:** CU-02

---

### RE-02 — Occasion-Based Recommendations (3 SP)
**Assigned:** Junaid

- **Given** I select occasion, **When** applied, **Then** ≥3 relevant suits per category shown
- **Given** multiple occasions, **When** I switch, **Then** recommendations update within 500ms

**Dependencies:** Suit catalog taxonomy, API  
**Risk:** Inconsistent tagging → **Mitigation:** Admin validation, controlled vocabulary

---

### RE-04 — Best-Fit with Preferences (5 SP)
**Assigned:** Junaid

- **Given** measurements and preferences (colors, styles), **When** I open Best Fit, **Then** see top 3 suits with explanation badges
- **Given** I update preferences, **When** I return, **Then** best fit recommendations refreshed

**Dependencies:** User preferences, suit catalog API  
**Risk:** Weak explanations → **Mitigation:** Rule-based rationale templates

---

### TA-02 — Tailor Catalog Management (3 SP)
**Assigned:** Junaid

- **Given** I'm a tailor, **When** I upload new suit, **Then** validated and visible after processing within 60s P95
- **Given** I edit suit, **When** I save, **Then** changes propagate within 1 minute
- **Given** I upload image, **When** processing, **Then** scanned for viruses and resized for CDN

**Dependencies:** RBAC, S3, CDN  
**Risk:** Unauthorized access → **Mitigation:** RBAC + MFA, audit logs

---

### TA-03 — Measurements Delivery & Notifications (3 SP)
**Assigned:** Ali Khimji

- **Given** customer places order, **When** created, **Then** tailor dashboard shows structured measurements within 30s
- **Given** order created, **When** processed, **Then** tailor receives email and/or push notification

**Dependencies:** TA-04, email service, notification service  
**Risk:** Notification delays/drops → **Mitigation:** Retries, DLQ, provider failover, idempotence

---

### TA-04 — Tailor Order Dashboard (5 SP)
**Assigned:** Junaid

- **Given** I open tailor dashboard, **When** it loads, **Then** see all orders filtered by status (Pending, In Progress, Completed)
- **Given** I update order status, **When** I save, **Then** change persisted with audit log and visible to customer within 2s
- **Given** I view order details, **When** opened, **Then** see customer info, measurements, customization options, order history

**Dependencies:** RBAC, orders DB, audit logs, WebSocket (optional)  
**Risk:** Unauthorized access → **Mitigation:** RBAC + MFA, least-privilege IAM, audit alerts

---

### IN-01 — AWS Infrastructure & Environment Setup (5 SP)
**Assigned:** Ashraf

- **Given** application requirements, **When** I provision AWS infrastructure, **Then** VPC, subnets, security groups, RDS (PostgreSQL), S3 buckets, and ElastiCache (Redis) configured and operational
- **Given** infrastructure created, **When** I verify connectivity, **Then** backend services connect to RDS and Redis with proper credentials and network access
- **Given** S3 buckets created, **When** I configure permissions, **Then** scan images bucket has private access with signed URLs, and CDN assets bucket has public read access
- **Given** security groups configured, **When** I test access, **Then** only necessary ports exposed and all traffic uses TLS 1.2+

**Dependencies:** AWS account, IAM permissions, domain/DNS  
**Risk:** Misconfiguration → **Mitigation:** Infrastructure checklist, security group review, least-privilege IAM

---

### IN-02 — React Native to NestJS API Integration (8 SP)
**Assigned:** Ashraf

- **Given** backend APIs deployed, **When** frontend makes authenticated requests, **Then** JWT tokens validated and API responses received ≤800ms P95
- **Given** scan upload flow, **When** user captures images, **Then** React Native uploads to `/api/scans/upload` with progress tracking and handles chunked uploads
- **Given** order creation flow, **When** user submits order, **Then** React Native calls `/api/orders` and displays confirmation with order ID
- **Given** recommendations API, **When** user opens recommendations, **Then** React Native fetches from `/api/recommendations` and renders results
- **Given** API errors, **When** requests fail, **Then** React Native displays user-friendly error messages and implements retry logic with exponential backoff
- **Given** offline mode, **When** network unavailable, **Then** React Native queues requests and syncs when connection restored

**Dependencies:** NestJS backend APIs, React Native app, API documentation  
**Risk:** API contract mismatches → **Mitigation:** Shared TypeScript types, integration tests, API versioning

---

### IN-03 — Application Deployment & Environment Config (5 SP)
**Assigned:** Ali Khimji + Ashraf

- **Given** staging environment, **When** I deploy backend, **Then** NestJS app runs on EC2/ECS with auto-scaling and health checks responding within 2s
- **Given** environment variables, **When** app starts, **Then** secrets loaded from AWS Secrets Manager and configs validated at startup
- **Given** database migrations, **When** deployment runs, **Then** TypeORM migrations applied automatically and rollback plan documented
- **Given** React Native builds, **When** I generate builds, **Then** staging and production environment configs separated with proper API endpoints
- **Given** deployment completes, **When** I verify, **Then** smoke tests pass for critical flows (auth, scan upload, order creation)

**Dependencies:** IN-01, Docker/ECS, AWS Secrets Manager, environment configs  
**Risk:** Configuration drift between environments → **Mitigation:** Environment-specific config files, validation scripts, deployment checklist

---

### UO-02 — Apple OAuth Integration (Carryover, 1 SP)
**Assigned:** Ashraf

- **Given** I tap "Sign in with Apple", **When** I authenticate, **Then** account created or I'm logged in
- **Given** Apple returns user info, **When** processed, **Then** stored securely in database

**Dependencies:** Apple Developer account, iOS device for testing  
**Risk:** Apple approval delays → **Mitigation:** Start early, fallback to Google OAuth

---

### UO-05 — Password Reset Email Flow (Carryover, 1 SP)
**Assigned:** Ashraf

- **Given** I request password reset, **When** I submit email, **Then** receive email with link valid for 15 minutes
- **Given** I click link, **When** I set new password, **Then** old sessions revoked

**Dependencies:** Email service (SendGrid/SES)  
**Risk:** Email deliverability → **Mitigation:** Use reputable service, configure SPF/DKIM

---

## 5) Key Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation | Contingency |
|---|---:|---:|---|---|
| Python scanner integration delays | High | High | Allocate 2 devs; start Day 1; daily standups | Use mock data; deliver scanning in Sprint 3 |
| 3D rendering performance on mobile | Medium | Medium | LOD assets; lazy loading; static fallback | Force static mode for low-end devices |
| SMPL model complexity | Medium | High | Use pre-trained model; buffer extra time | Deliver approximate measurements; improve in Sprint 3 |
| Email service deliverability | Low | Medium | Use SendGrid/SES; configure SPF/DKIM | Display notification in-app; retry later |
| Recommendation cold start | Medium | Low | Rule-based defaults; popularity ranking | Editorial picks; manual curation |
| Tailor dashboard unauthorized access | Low | High | RBAC + MFA; audit logs; least-privilege IAM | Kill sessions; rotate keys; incident response |

---

## 6) Mapping to Business Value & Initial OKRs

**Objective O1 — Integrate 3D scanning for accurate measurements**  
- **KR1:** P95 scan capture to model preview ≤ **5 minutes** (SC-01, SC-02) - full pipeline with 150+ frames  
- **KR2:** Measurement accuracy within **±2.5 cm** for ≥ **95%** of scans (SC-02)  
- **KR3:** Scan upload success rate ≥ **98%** (SC-01, SC-03)

**Objective O2 — Enable suit customization and visualization**  
- **KR4:** Avatar style render time ≤ **300ms P95** (CU-01)  
- **KR5:** Customization completion rate ≥ **75%** (CU-01, CU-02, CU-03)

**Objective O3 — Deliver body-based recommendations**  
- **KR6:** Recommendation load time ≤ **800ms P95** (RE-01)  
- **KR7:** Recommendation click-through rate ≥ **20%** (RE-01, RE-02)

**Objective O4 — Enhance tailor tools and workflow**  
- **KR8:** Order status update visible to customer ≤ **2s** (TA-04)  
- **KR9:** Tailor notification delivery success rate ≥ **99%** (TA-03)

---

## 7) Non-Functional Targets (Sprint 2)

- **Availability:** Scanning pipeline **≥ 99.5%**; recommendation API **≥ 99.9%**
- **Performance SLAs:**  
  - Scan upload **≤ 5s** for 150 images (SC-01)  
  - Model generation **≤ 5 minutes P95** (SC-02) - includes SAM2 segmentation, view selection, scale estimation, ROMP mesh generation  
  - Style toggle render **≤ 300ms P95** (CU-01, CU-02, CU-03)  
  - Recommendations load **≤ 800ms P95** (RE-01)  
  - Order status update visible to customer **≤ 2s** (TA-04)
- **Security:**  
  - TLS 1.2+ for all data in transit  
  - AES-256 encryption for scans at rest  
  - RBAC + MFA for tailor and admin dashboards  
  - Audit logging for all catalog and order changes  
  - Soft-delete with 7-day retention for scans

---

## 8) Instrumentation & Reporting

- **Scanning funnel:** Capture start → images uploaded → model generated → measurements saved
- **Latency dashboards:** P50/P95 for scan upload, model generation, recommendations, style rendering
- **Reliability:** Error rate **< 0.5%** for scanning and recommendation APIs
- **Security:** Audit log alerts for unauthorized access attempts; failed auth rate monitoring
- **Recommendation metrics:** Click-through rate; conversion rate; recommendation coverage
- **Tailor metrics:** Time to accept order; order completion rate; notification delivery success

---

## 9) Readiness Checklists

**Definition of Ready (DoR)**  
- User story and acceptance criteria finalized with **Given-When-Then** format
- Story points estimated and agreed upon by team
- Dependencies identified and owners assigned
- Test strategy defined (unit, integration, E2E)
- Design mockups completed (for UI stories)
- Data schema changes documented

**Definition of Done (DoD)**  
- All acceptance criteria passing (automated tests where feasible)
- Code reviewed and merged to main branch
- Unit tests written with **≥ 80%** coverage
- Integration tests passing in staging environment
- Performance SLAs met (verified with load testing)
- Security controls enforced (RBAC, encryption, audit logs)
- Documentation updated (API docs, README, runbooks)
- Deployed to staging and verified by QA
- Rollback plan documented
- Product owner approval obtained

---

## 10) Sprint 2 Backlog Table (Full)

| Backlog ID | Epic/Story Title | Priority | Story Points | Acceptance Criteria Example | Sprint Target | Assigned To | Dependencies | Risks & Mitigation + Contingencies |
|---|---|---:|---:|---|---:|---|---|---|
| **SC-01** | Scan Backend Integration (carryover) | 1 | **5** | **Given** user completes scan capture (150 images), **When** frontend sends images to `/api/scans/upload`, **Then** images validated and stored in S3 within 5s. | 2 | Ali Alibhai | AWS S3, Bull queue, Python scanner CLI | **Risk:** Large uploads timeout → **Mitigation:** Chunked upload, resumable uploads, progress tracking. |
| **SC-02** | 3D Model Generation (carryover) | 1 | **5** | **Given** Python scanner triggered with 150+ frames, **When** processing completes, **Then** mesh OBJ file and measurements JSON generated within 3-5 minutes P95 using SAM2 segmentation, view selection, scale estimation, and ROMP mesh generation. | 2 | Ali Alibhai | SC-01, GPU workers (AWS EC2/Lambda), SAM2 model, ROMP model | **Risk:** Complex multi-stage CV pipeline → **Mitigation:** Pre-trained SAM2 and ROMP models, GPU acceleration, buffer time. **Contingency:** Queue-based processing; notify user of delays. |
| **SC-03** | Secure Scan Storage & Deletion | 1 | **3** | **Given** scan data uploaded, **When** stored, **Then** uses TLS 1.2+ in transit and AES-256 encryption at rest. | 2 | Ali Alibhai | AWS S3, KMS, IAM policies | **Risk:** GDPR compliance → **Mitigation:** Document retention policy, audit logs. |
| **SC-04** | Re-Scan & Replace | 1 | **1** | **Given** existing scan, **When** I initiate re-scan, **Then** call SC-01 API again and new scan created. | 2 | Ali Alibhai | SC-01, SC-02, SC-03 | None significant. |
| **SC-05** | 3D Suit Fitting on User Model | 1 | **8** | **Given** user's 3D body model generated, **When** suit style selected, **Then** suit mesh fitted to body dimensions within 2s P95. | 2 | Ali Khimji | SC-02, suit mesh assets | **Risk:** Complex mesh deformation → **Mitigation:** Parametric fitting algorithms; pre-compute deformation weights. |
| **CU-01** | Style Toggle on Avatar | 1 | **3** | **Given** 3D model loaded, **When** I select style, **Then** avatar updates within 300ms P95. | 2 | Naim | SC-02 (mesh), SC-05 (fitting), CDN for assets | **Risk:** Performance on mobile → **Mitigation:** LOD assets; lazy loading. **Contingency:** Force static mode for low-end devices. |
| **CU-02** | Fabric/Material Selection | 1 | **3** | **Given** selected style, **When** I choose fabric, **Then** texture updates on avatar (or static preview). | 2 | Naim | CU-01, asset pipeline | **Risk:** Same as CU-01 → **Mitigation:** LOD, static fallback. |
| **CU-03** | Color & Pattern | 1 | **3** | **Given** color palette, **When** I select color/pattern, **Then** preview updates within 300ms P95. | 2 | Naim | CU-02 | None significant. |
| **RE-02** | Occasion-Based Recommendations | 2 | **3** | **Given** I select occasion, **When** applied, **Then** ≥3 relevant suits per category shown. | 2 | Junaid | Suit catalog taxonomy, API | **Risk:** Inconsistent tagging → **Mitigation:** Admin validation, controlled vocabulary. |
| **RE-04** | Best-Fit with Preferences | 2 | **5** | **Given** measurements and preferences, **When** I open Best Fit, **Then** see top 3 suits with explanation badges. | 2 | Junaid | User preferences, suit catalog API | **Risk:** Weak explanations → **Mitigation:** Rule-based rationale templates. |
| **TA-02** | Tailor Catalog Management | 1 | **3** | **Given** I'm a tailor, **When** I upload new suit, **Then** validated and visible after processing within 60s P95. | 2 | Junaid | RBAC, S3, CDN | **Risk:** Unauthorized access → **Mitigation:** RBAC + MFA, audit logs. |
| **TA-03** | Measurements Delivery & Notifications | 1 | **3** | **Given** customer places order, **When** created, **Then** tailor dashboard shows structured measurements within 30s. | 2 | Ali Khimji | TA-04, email service, notification service | **Risk:** Notification delays/drops → **Mitigation:** Retries, DLQ, provider failover. |
| **TA-04** | Tailor Order Dashboard Enhancements | 1 | **5** | **Given** I open tailor dashboard, **When** it loads, **Then** see all orders filtered by status (Pending, In Progress, Completed). | 2 | Junaid | RBAC, orders DB, audit logs, WebSocket (opt) | **Risk:** Unauthorized access → **Mitigation:** RBAC + MFA, least-privilege IAM, audit alerts. **Contingency:** Kill sessions; rotate keys. |
| **IN-01** | AWS Infrastructure & Environment Setup | 1 | **5** | **Given** application requirements, **When** I provision AWS infrastructure, **Then** VPC, RDS, S3, ElastiCache configured and operational. | 2 | Ashraf | AWS account, IAM permissions, domain/DNS | **Risk:** Misconfiguration → **Mitigation:** Infrastructure checklist, security group review, least-privilege IAM. |
| **IN-02** | React Native to NestJS API Integration | 1 | **8** | **Given** backend APIs deployed, **When** frontend makes requests, **Then** JWT validated and responses received ≤800ms P95. | 2 | Ashraf | NestJS backend APIs, React Native app, API docs | **Risk:** API contract mismatches → **Mitigation:** Shared TypeScript types, integration tests, API versioning. |
| **IN-03** | Application Deployment & Environment Config | 1 | **5** | **Given** staging environment, **When** I deploy backend, **Then** NestJS runs on EC2/ECS with auto-scaling and health checks. | 2 | Ali Khimji + Ashraf | IN-01, Docker/ECS, AWS Secrets Manager | **Risk:** Configuration drift → **Mitigation:** Environment-specific configs, validation scripts, deployment checklist. |
| **UO-02** | Apple OAuth Integration (carryover) | 2 | **1** | **Given** I tap "Sign in with Apple", **When** I authenticate, **Then** account created or I'm logged in. | 2 | Ashraf | Apple Developer account, iOS device | **Risk:** Apple approval delays → **Mitigation:** Start early, fallback to Google OAuth. |
| **UO-05** | Password Reset Email Flow (carryover) | 2 | **1** | **Given** I request password reset, **When** I submit email, **Then** receive email with link valid for 15 minutes. | 2 | Ashraf | Email service (SendGrid/SES) | **Risk:** Email deliverability → **Mitigation:** Use reputable service, configure SPF/DKIM. **Contingency:** Display in-app notification; retry later. |

---

## Conclusion

Sprint 2 focuses on completing the 3D scanning integration deferred from Sprint 1, including the critical 3D suit fitting capability, while delivering customization, recommendations, tailor management features, and establishing production infrastructure with AWS and full-stack integration. With **68 SP** of planned work distributed across the team—Ali Alibhai (14 SP), Ashraf (13 SP: IN-01, IN-02, half of IN-03, UO-02/UO-05), Ali Khimji (13.5 SP: SC-05, TA-03, half of IN-03), Junaid (13 SP), Naim (9 SP)—and clear Given-When-Then acceptance criteria with proactive risk management, the team is positioned to achieve the sprint goals within the **January 5 - February 11, 2026** timeline.

Ashraf leads infrastructure and integration efforts (13 SP: IN-01, IN-02, plus half of IN-03, UO-02/UO-05 carryover), establishing AWS infrastructure, React Native to NestJS API integration, and deployment pipelines. Ali Alibhai focuses on scanning backend (14 SP: SC-01, SC-02, SC-03, SC-04). Ali Khimji owns 3D suit fitting and measurements delivery (13.5 SP: SC-05, TA-03, plus half of IN-03), working on suit fitting on user models, measurements delivery & notifications, and deployment configuration. Junaid manages tailor tools and recommendations (13 SP: TA-02, TA-04, RE-02, RE-04). Naim delivers customization UI features (9 SP: CU-01, CU-02, CU-03).

Carryover items from Sprint 1 (7 SP) are prioritized early to clear technical debt. The critical path (IN-01 → SC-01 → SC-02 → SC-05 → CU-01) ensures infrastructure is ready before deploying scanning and customization features. Sprint 2 will deliver an end-to-end custom suit ordering experience with accurate measurements, realistic suit fitting on 3D avatars, visual customization, intelligent recommendations, and production-ready AWS infrastructure with seamless React Native to backend integration.