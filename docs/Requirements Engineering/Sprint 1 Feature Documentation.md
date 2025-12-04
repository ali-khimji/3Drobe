# Sprint 1 Feature Documentation (Delivered Functionality)

This document summarizes the actual functionality completed during Sprint 1, mapped to the planned Sprint 1 scope and readiness specification.

---

## Sprint Goal
Deliver the foundation for the 3Drobe product by completing secure onboarding, profile setup, basic scanning capability, and an initial placeholder ordering workflow. The sprint aimed to enable the first usable slice of the authentication → profile → scan → order pipeline.

---

# 1. Delivered Stories and Functionality

Below is a breakdown of what was actually delivered versus what was planned.

---

## UO-01 — Email/Password Sign-Up (2 SP) — **Delivered**

**What was built**
- Full email/password signup flow
- Strong password policy enforcement
- Password hashing with bcrypt
- Duplicate email detection (DB UNIQUE)
- Redirects user to profile setup on success

**Status:** ✔ Delivered  
**Notes:** Transactional email is functional.

---

## UO-02 — OAuth Sign-In/Up (3 SP) — **Partially Delivered**

**What was built**
- Google OAuth login/sign-up works completely
- Auto-creation of new Google accounts
- Secure session issuance

**Not Delivered**
- **Apple Sign-In is not working** (UI exists but backend incomplete)

**Status:** ⚠ Partially Delivered  
**Next Steps:** Fix redirect, configure backend, complete integration.

---

## UO-03 — Profile Setup & Edit (3 SP) — **Delivered**

**What was built**
- Profile screen for editing name, measurements, preferences
- Data successfully persists to backend
- Validation system implemented

**Status:** ✔ Delivered

---

## UO-04 — Login & Session (“Remember Me”) (2 SP) — **Delivered**

**What was built**
- Email/password login
- Google OAuth login
- Refresh token rotation
- Persistent 30-day sessions (“remember me”)

**Status:** ✔ Delivered

---

## UO-05 — Password Reset & Change (2 SP) — **Delivered**

**What was built**
- Reset email with 15-minute TTL
- Password update flow fully functional
- All sessions revoked after password change
- Reset attempts rate-limited (≤3/hour)

**Status:** ✔ Delivered

---

## SC-01 — Guided Scan Capture (8 SP) — **Partially Delivered**

**What was built**
- Full on-device guided capture (front/side/back)
- QC checks:
  - report back scan quality 
  - if unable to accurately mask model request for rescan
- Capture process works smoothly on device
- Chunked upload + retry logic scaffolded

**Not Delivered**
- **Scans are NOT saved to the backend or database yet**  
- No ingestion → storage → queue pipeline

**Status:** ⚠ Partially Delivered  
**Next Steps:** Integrate upload API → object storage → reconstruction queue.

---

## SC-02 — 3D Model Generation & Accuracy (8 SP) — **Not Delivered**

**What was built**
- UI and API stubs only

**Not Delivered**
- No reconstruction orchestrator  
- No GPU worker pipeline  
- No measurement extraction  
- No 3D preview or model generation  

**Status:** ❌ Not Delivered  
**Next Steps:** Implement full reconstruction workflow in Sprint 2.

---

## TA-01 — Place Custom Suit Order (5 SP) — **Partially Delivered**

**What was built**
- Ordering UI (style, fabric, color)
- Placeholder “submit order” action
- Dummy success messages for user flow continuity

**Not Delivered**
- No backend Orders API
- No measurement snapshot system
- No confirmation or notifications

**Status:** ⚠ Partially Delivered  
**Next Steps:** Create POST /orders + snapshot storage.

---

# 2. Delivered vs. Planned Scope Overview

| Story | Planned | Delivered | Notes |
|-------|---------|-----------|--------|
| **UO-01 Signup** | ✔ | ✔ | Fully completed |
| **UO-02 OAuth** | ✔ | ⚠ | Google works; Apple incomplete |
| **UO-03 Profile** | ✔ | ✔ | Fully completed |
| **UO-04 Login/Session** | ✔ | ✔ | Fully completed |
| **UO-05 Reset Password** | ✔ | ✔ | Fully completed |
| **SC-01 Guided Capture** | ✔ | ⚠ | Works on device; not saved yet |
| **SC-02 3D Generation** | ✔ | ❌ | Not started |
| **TA-01 Order Flow** | ✔ | ⚠ | UI only; no backend |

**Sprint Completion:** ~70–75% of planned functional work delivered.

---

# 3. Sprint 1 Architecture Slice (Delivered)

### Included in Sprint 1
- Mobile App UX (authentication, profile, guided capture, order UI placeholder)
- Auth Service (email + Google OAuth)
- Profile Service
- Session Token Management (refresh rotation)
- Guided Scan Capture Module (on-device)
- Upload Pipeline Scaffolding (not connected to backend)

### Not Included Yet
- Apple OAuth backend
- Scan ingestion API
- Object storage integration
- Reconstruction orchestrator + GPU worker
- Measurement extraction
- Order service backend

---

# 4. Risks & Technical Debt

| Area | Risk | Mitigation | Sprint 2 Plan |
|------|------|-------------|----------------|
| OAuth | Apple login not working | Debug OAuth config | Complete integration in S2 |
| Scan pipeline | No backend ingestion | Build Upload API | Implement ingestion + storage |
| Reconstruction | No model generation | Start orchestrator work | Build orchestrator + worker |
| Ordering | Only UI exists | Build minimal Orders API | Implement snapshot + persistence |

---

# 5. Sprint Completion Summary

- Authentication foundations **successfully delivered**  
- Profile system **working end-to-end**  
- Guided scanning **operational** but not persisted  
- 3D reconstruction **not functional**  
- Ordering flow **UI only**  

Sprint 1 successfully establishes the authentication and scanning foundations required to support full end-to-end functionality in subsequent sprints.

