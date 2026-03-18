# Sprint 2 Feature Documentation

## Overview
Sprint 2 delivered the deployment-ready product increment for 3Drobe: a full end-to-end custom suit ordering experience with integrated scanning upload flow, expanded backend domain modules, role-based dashboards, and cloud-backed infrastructure.

### Sprint 2 Goal
Complete the core user journey end-to-end:
- Scan capture and upload
- Suit discovery and customization
- Order placement and tracking
- Tailor fulfillment workflow
- Admin governance workflow

### Planned vs Delivered (Sprint 2)
- ✅ **Fully Delivered:** Auth enhancements, suit catalog and customization, full order lifecycle, recommendations, analytics, notifications, role dashboards, S3 upload integration
- ✅ **Fully Delivered:** Deployment/test package (`src/sprint2_product`) with setup instructions, credentials, and execution flow script
- ✅ **Functionally Complete (Standalone):** Python scanner pipeline including model/mesh + measurement output generation in Dockerized scanner workflow
- ⚠️ **Pending Integration:** Final adapter wiring from scanner outputs into backend/mobile response loop
- ❌ **Not Delivered:** Full 3D suit fitting on generated body model (depends on finalized model integration)

---

## 1) Authentication & Authorization

### Delivered
- Email/password registration and login
- JWT access + refresh token flow
- Email verification support
- Password reset via Gmail SMTP
- Change password for authenticated users
- OAuth with Google and Apple Sign In
- Role-based access control for `customer`, `tailor`, `admin`
- Tailor self-registration with `pending` approval state and admin approval/rejection workflow

### User-facing outcomes
- Secure multi-method login and account recovery
- Persistent sessions
- Controlled access to customer/tailor/admin routes

---

## 2) Scanning Flow & Upload Integration

### Delivered
- Pre-scan guidance screen (lighting, background, positioning)
- Height input + configurable image count (1–300)
- Guided camera capture with countdown
- Direct upload of scan images to AWS S3 using pre-signed URLs
- Upload progress tracking and abort support
- Re-scan and scan deletion support
- Scan status lifecycle persisted in backend:
  - `pending_upload` → `uploading` → `uploaded` → `processing` → `completed` / `failed`

### Implementation status
- Frontend-to-backend scan integration is complete
- S3 storage flow is complete
- Python scanner pipeline is functionally complete as a standalone service (segmentation, ROMP body fit, mesh normalization, measurement JSON output)
- Remaining gap is app integration: wiring scanner outputs into backend persistence and mobile-facing endpoints

---

## 3) Measurements

### Delivered
- Measurement schema and CRUD support
- Source tracking (`manual`, `scan`, `estimated`)
- Active/archived status handling
- Measurements view in frontend
- Measurements linked into order workflow for tailor visibility

---

## 4) Suit Catalog & Customization

### Delivered
- Suit browsing with filtering (category, price, tailor)
- Suit details with fabrics, styles, colors
- Price modifiers for selected options
- Customization option groups (lapel, button, pocket, vent, lining)
- Tailor catalog management:
  - Create, edit, activate/deactivate, delete suits

### User-facing outcomes
- Customers can personalize suit orders
- Tailors can maintain dynamic inventory/catalog offerings

---

## 5) Order Management

### Delivered
- Full order creation flow from customized suit selection
- Delivery address support
- Order status lifecycle:
  - `pending` → `confirmed` → `in-progress` → `ready` → `completed` (or `cancelled`)
- Customer order history and cancellation (where applicable)
- Tailor order queue and update workflows
- Status history logging with notes
- Email notifications on order creation/status updates

---

## 6) Recommendations & Analytics

### Delivered
- Occasion-based recommendations
- Popularity-based recommendations
- Best-fit recommendations using user preferences and scoring
- Similar suit suggestions
- Interaction tracking (`view`, `try_on`, `add_to_cart`, `order`)
- Trending data support based on interactions

### User-facing outcomes
- More relevant suit discovery on home/catalog surfaces
- Behavior-informed ranking and personalization

---

## 7) Notifications

### Delivered
- In-app notifications for typed events:
  - `new_order`, `order_update`, `scan_complete`, `reminder`, `system`
- Read/unread tracking
- Mark-as-read and notification management patterns

---

## 8) Dashboards by Role

### Customer Dashboard
- Recommendations, quick actions, scan status, orders, notifications

### Tailor Dashboard
- Order statistics
- Order management with notes/status updates
- Catalog management tools

### Admin Dashboard
- User and tailor statistics
- User moderation (`suspend`, `activate`, `delete`)
- Tailor approval/rejection management

---

## 9) Infrastructure, Deployment & Documentation

### Delivered
- MongoDB Atlas integration
- AWS S3 integration for scan assets
- Swagger API docs
- Dockerized Sprint 2 run package in `src/sprint2_product/`
  - `README.md` with setup/launch instructions and credentials
  - `docker-compose.yml`
  - `test-execution-flow.sh` for TA/professor walkthrough

---

## 10) Scanner Pipeline Status (Sprint 2 Closeout)

### Operational
- Image loading
- ArUco scale detection
- Color correction
- Downscaling
- SAM2 segmentation
- View selection
- Body framing
- ROMP body fit and mesh output generation
- Mesh normalization to user height
- Tailor measurement JSON output generation

### Near-complete / pending integration
- Scanner outputs are generated successfully in scanner runtime, but are not yet fully integrated into NestJS scan completion flow and app-returned results
- Third-party suit model/fitting assets are not integrated yet; this blocks full 3D suit fitting delivery

---

## 11) Not Completed in Sprint 2

- **SC-02 (Integration Portion) – Scanner Outputs into App Backend Loop**
  - Scanner generation works, but backend/mobile adapter integration is not fully closed
  - Planned as finalization work before final handoff

- **SC-05 – 3D Suit Fitting on User Model**
  - Blocked by integration of third-party suit model assets/fitting layer
  - Planned for final project completion workstream

---

## 12) Sprint 2 Summary

Sprint 2 moved 3Drobe beyond prototype stage into a deployment-ready increment with full core business flow and strong cross-layer integration. The scanner is functionally complete as a standalone service and generates model/measurement outputs; the primary remaining gaps are final backend/mobile integration wiring and third-party suit model integration for full 3D fitting.
