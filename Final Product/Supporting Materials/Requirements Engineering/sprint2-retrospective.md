# Sprint 2 – Retrospective
**Project:** 3Drobe
**Sprint:** 2
**Sprint Duration:** January 5, 2026 – February 11, 2026

## Team Members & Student Numbers
- **Ali Alibhai — 251237040**
- **Ali Khimji — 250237110**
- **Ashraf Mahdi — 251146581**
- **Naim Badawi — 251239373**
- **Junaid Mohammed — 251241676**

---

## 1. What Went Well in Sprint 2

### A. Full Business Logic Delivery

Sprint 2 delivered a complete end-to-end custom suit ordering experience. The entire journey — from scanning to browsing suits, customizing, placing an order, and tailor management — is now functional across the frontend and backend.

- **Suit Catalog & Customization:** Customers can browse suits with filtering by category, price range, and tailor. Each suit offers fabric, color, and style selection with price modifiers.
- **Order Management:** The full order lifecycle is operational — customers place orders, tailors receive them with email notifications, update status (confirmed → in-progress → ready → completed), and customers receive status update emails.
- **Recommendations Engine:** Occasion-based, popularity-based, and personalized best-fit recommendations are live, with scoring and reasoning returned to the frontend.
- **Notifications & Analytics:** In-app notifications track order updates, scan completions, and system alerts. Analytics track suit interactions (views, try-ons, cart additions) to power trending suit features.

### B. Scanning & S3 Integration

The scanning flow was significantly enhanced in Sprint 2:
- Users receive pre-scan tips on lighting, background, and body positioning before starting
- Height input and configurable image count (up to 300) are set before scanning
- Camera captures rotation images with a countdown timer
- Images upload directly to AWS S3 using pre-signed URLs with real-time progress tracking
- Users can abort uploads, delete previous scans, and re-scan as needed
- The backend tracks scan status through the full lifecycle (pending_upload → uploading → uploaded → processing → completed)
- Python processing is aligned to pull uploaded scan images from S3; scanner runtime now generates mesh/model + measurement outputs in standalone execution

### C. Authentication & Authorization Enhancements

Sprint 2 completed several authentication features that were stretch goals from Sprint 1:
- **Apple Sign In** fully implemented with JWT verification via Apple's JWKS endpoint
- **Password reset via email** working with Gmail SMTP integration
- **Change password** functionality for authenticated users
- **Tailor self-registration** with admin approval/rejection workflow (tailors register with `pending` account status, admins approve or reject)
- **Refresh token** support for persistent sessions

### D. Role-Based Dashboards & Admin Tools

All three user roles have fully functional dashboards:
- **Customer:** Home screen with recommendations, quick actions (scan, browse suits, orders, notifications), scan status indicator
- **Tailor:** Dashboard with active/completed order stats, order management with filtering, catalog management (create/edit/toggle/delete suits)
- **Admin:** Dashboard with user/tailor counts, user management (suspend/activate/delete), tailor management (approve/reject pending tailors)

### E. Team Coordination

- Parallel development across frontend, backend, and pipeline teams worked well
- Weekly syncs kept dependencies visible and resolved
- Code reviews and merge processes helped maintain code quality
- Clear feature ownership by team members avoided conflicts

---

## 2. What Could Be Improved

### A. Earlier API Contract Finalization

Some API response structures went through iterations during the sprint, which caused minor frontend rework. Finalizing API contracts at sprint start rather than mid-sprint would reduce this friction.

### B. Scanning Pipeline Integration Timing

The scanner pipeline is essentially complete in standalone operation (including model/measurement output generation), but full API/app integration wiring was not fully closed by sprint end. Starting adapter integration earlier would have allowed more end-to-end test time.

---

## 3. Not Done Items & Plan

### Completed Stories

- **RE-02** (Occasion-Based Recommendations, 3 SP) — Fully functional with occasion filtering and popularity sorting
- **RE-04** (Best-Fit with Preferences, 5 SP) — Integrated with user preferences; returns scored recommendations with reasoning
- **TA-02** (Tailor Catalog Management, 3 SP) — Tailors can create, edit, toggle, and delete suits
- **TA-03** (Measurements Delivery & Notifications, 3 SP) — Measurements visible to tailors; email notifications sent on order creation and status changes
- **TA-04** (Tailor Order Dashboard Enhancements, 5 SP) — Dashboard shows orders by status with filtering, notes, and delivery estimates
- **IN-01** (AWS Infrastructure & Environment Setup, 5 SP) — S3 configured with pre-signed URLs, MongoDB Atlas connected
- **IN-02** (React Native to NestJS API Integration, 8 SP) — All frontend screens connected to backend APIs with error handling
- **IN-03** (Application Deployment & Environment Config, 5 SP) — Docker Compose deployment working, Swagger documentation live
- **CU-01** (Style Toggle on Avatar, 3 SP) — Style selection UI complete on suit detail screen
- **CU-02** (Fabric/Material Selection, 3 SP) — Fabric selection with price modifiers working
- **CU-03** (Color & Pattern, 3 SP) — Color picker implemented and integrated with order flow
- **SC-01** (Scan Backend Integration, 5 SP) — Image upload to S3 with pre-signed URLs fully working
- **SC-03** (Secure Scan Storage & Deletion, 3 SP) — Scan deletion removes both MongoDB record and S3 objects
- **SC-04** (Re-Scan & Replace, 1 SP) — Users can delete old scans and create new ones
- **UO-02** (Apple OAuth, 1 SP — stretch goal) — Apple Sign In fully implemented
- **UO-05** (Email Password Reset, 1 SP — stretch goal) — Password reset via Gmail SMTP working

### Very Close to Done

- **SC-02 (Integration Portion)** (3D Model Generation, 5 SP) — Scanner generation is functionally complete in standalone execution; remaining work is integration adapters between Python outputs, backend persistence, and app-facing consumption. **Plan:** Finalize this integration as part of final project completion.

### Not Yet Complete

- **SC-05** (3D Suit Fitting on User Model, 8 SP) — Depends on SC-02 integration completion and third-party suit model asset integration. Suit fitting on the generated 3D body model is not yet complete.

---

## 4. Summary & Reflection

Sprint 2 delivered a significant amount of functionality. The entire custom suit ordering platform is now operational — customers can scan, browse, customize, and order suits, while tailors manage their catalogs and orders with full status tracking and notifications. Admin tools for user and tailor management are also complete.

The team exceeded the original Sprint 2 scope by completing two stretch goals (Apple OAuth and email password reset) while delivering all planned business logic features. The scanning pipeline is essentially complete in standalone execution: S3-backed scan ingestion flow is complete and scanner output generation is working. The remaining gap is final integration wiring of generated model/measurement outputs into backend and mobile delivery. The 3D suit fitting feature (SC-05) is not yet complete and depends on this finalization plus third-party suit model integration. Overall, the project is in a strong position with the core platform fully operational.
