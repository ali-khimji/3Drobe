# Sprint 2 – Retrospective  
**Project:** 3Drobe  
**Sprint:** 2  
**Sprint Duration:** January 5, 2026 - February 11, 2026

## Team Members & Student Numbers
- **Ali Alibhai — 251237040**  
- **Ali Khimji — 250237110**  
- **Ashraf Mahdi — 251146581**  
- **Naim Badawi — 251239373**  
- **Junaid Mohammed — 251241676**

---

## 1. What Went Well in Sprint 2

### **A. Strong Business Logic Implementation**
Sprint 2 focused on delivering user-facing features and business logic:

#### **Recommendation Engine**
- Implemented occasion-based recommendations (RE-02) with API endpoints  
- Built preference-based suit matching (RE-04) with user preference system  
- Successfully integrated recommendations into frontend home screen
- Users can now discover suits based on occasions and personal preferences

#### **Notifications & Analytics**
- Built complete notifications system for order status updates  
- Integrated push/email notifications for suit recommendations  
- Implemented analytics dashboard to track order history and scan results  
- Connected analytics to frontend with real-time data visualization

#### **Infrastructure & Integration**
- AWS S3 successfully integrated for scan image storage  
- Implemented S3 lifecycle policies for automatic image cleanup (7-30 day retention)  
- NestJS backend APIs tested and working with React Native frontend  
- Environment configurations properly separated (staging/production)

### **B. Frontend UI/UX Improvements**
- **Pre-scan tips screen** implemented to guide users on proper lighting and background setup  
- **Suit catalog UI** created with browsing and filtering capabilities  
- **Notifications center** built to display alerts and recommendations  
- **Analytics dashboard** polished with clean, intuitive design  
- Overall user flow remained smooth and consistent with Sprint 1 quality

### **C. Effective Team Coordination**
- Parallel development maintained across frontend, backend, and infrastructure teams  
- Regular integration points prevented blocking and misalignment  
- Code reviews and merge processes improved from Sprint 1  
- Clear ownership of features by assigned team members  
- Weekly syncs ensured dependencies were tracked and resolved

### **D. Addressing Peer Feedback**
- Successfully incorporated peer suggestions into delivered features:
  - S3 image cleanup addresses storage optimization concerns (Tyler's feedback)  
  - Pre-scan tips screen handles lighting/background concerns (multiple peers)  
  - Re-scan capability addresses user recovery flows (Sharaf's feedback)  
  - API documentation improved for frontend-backend integration clarity

### **E. Managed Technical Complexity**
- Navigated integration of multiple AWS services (S3, IAM, KMS) without major incidents  
- Successfully tested image upload pipelines at scale (150+ image batches)  
- Backend endpoint performance targets met (≤800ms P95 for API responses)  
- Database schema updates applied smoothly with proper migrations

---

## 2. What Could Be Improved

### **A. Mesh Generation Pipeline Complexity**
**Friction Point:** 3D mesh generation (SC-02) proved more technically challenging than initially estimated. The ROMP body model and SMPL fitting required significant investigation and testing.

**Impact:** 
- Detailed mesh generation testing deferred to Sprint 3  
- GPU resource allocation and optimization incomplete  
- End-to-end pipeline testing (photos → mesh) not fully validated

**Recommendation:** 
- Allocate more buffer time for GPU-intensive computer vision tasks in future sprints  
- Consider hiring or consulting with 3D vision specialist earlier if complexity continues  
- Break down large CV tasks into smaller, more estimable subtasks

---

### **B. Frontend 3D Rendering Readiness**
**Friction Point:** While suit customization UI (CU-01, CU-02, CU-03) was planned for Sprint 2, actual 3D mesh rendering was deferred due to dependencies on SC-02 completion.

**Impact:**
- Style toggle, fabric selection, and color/pattern features implemented with static preview fallbacks  
- Dynamic 3D rendering on mobile not yet tested  
- Performance concerns for low-end devices remain unvalidated

**Recommendation:**
- Earlier validation of 3D rendering performance on target devices (iPhone 12+, Android flagship)  
- Consider LOD (Level of Detail) assets and lazy loading sooner in development cycle  
- Test static fallback experience thoroughly to ensure acceptable UX when 3D unavailable

---

### **C. Tailor Catalog & Dashboard Polish**
**Friction Point:** While TA-02 and TA-04 were marked complete, some advanced features were simplified or deferred:
- Tailor bulk upload capability not fully implemented  
- Order dashboard sorting/filtering could be more granular  
- Audit logging for tailor actions incomplete

**Impact:**
- Tailor experience feels less polished than customer experience  
- Missing features create friction for high-volume tailors

**Recommendation:**
- Allocate dedicated time for tailor feature polish in Sprint 3  
- Conduct tailor user testing to prioritize pain points  
- Consider separating "basic" vs "advanced" tailor features to reduce scope per sprint

---

### **D. Cross-Team Communication Timing**
**Friction Point:** Some late-sprint misalignment occurred between API contracts and frontend consumption:
- Image metadata format expectations differed between backend and pipeline  
- Recommendation API response structure went through multiple iterations  
- S3 path conventions not finalized early enough

**Impact:**
- Backend-frontend integration required rework in final days of sprint  
- Some features tested late, increasing risk of delivery issues  

**Recommendation:**
- Finalize and lock API contracts at sprint start, not mid-sprint  
- Use shared TypeScript types in monorepo (or shared package) to catch mismatches earlier  
- Schedule cross-team sync on Day 1 of sprint for interface alignment

---

### **E. Testing Coverage**
**Friction Point:** While integration testing improved from Sprint 1, some areas lacked coverage:
- Notification delivery reliability not fully tested (edge cases like network delays)  
- Analytics data accuracy validation incomplete  
- Re-scan edge cases (rapid consecutive rescans, storage limits) not fully exercised

**Impact:**
- Late-sprint bug fixes for notification delivery in production environments  
- Potential data accuracy issues in analytics that users may discover  

**Recommendation:**
- Implement automated integration tests for critical flows before merge to main  
- Add E2E test coverage for notification and analytics paths  
- Schedule dedicated testing day mid-sprint to catch issues early

---

## 3. Not Done Items & Plan

### **Completed in Sprint 2** ✅

| Story ID | Title | SP | Status | Notes |
|---|---|---:|---|---|
| **RE-02** | Occasion-Based Recommendations | 3 | ✅ Done | Fully functional; recommendations serve on occasion selection |
| **RE-04** | Best-Fit with Preferences | 5 | ✅ Done | Integrated with user preference system; rules-based matching |
| **TA-02** | Tailor Catalog Management | 3 | ✅ Done | Tailor can upload/edit suits; basic validation in place |
| **TA-03** | Measurements Delivery & Notifications | 3 | ✅ Done | Structured measurements visible to tailor; email notifications sent |
| **TA-04** | Tailor Order Dashboard Enhancements | 5 | ✅ Done | Dashboard shows orders by status; audit logging basic |
| **IN-01** | AWS Infrastructure & Environment Setup | 5 | ✅ Done | VPC, RDS, S3, Redis, security groups all configured |
| **IN-02** | React Native to NestJS API Integration | 8 | ✅ Done | APIs tested; chunked upload working; error handling in place |
| **IN-03** | Application Deployment & Environment Config | 5 | ✅ Done | Staging & production environments separated; smoke tests passing |
| **CU-01** | Style Toggle on Avatar | 3 | ✅ Done | Static preview fallback implemented; dynamic 3D deferred |
| **CU-02** | Fabric/Material Selection | 3 | ✅ Done | Fabric selection UI complete; static preview rendering |
| **CU-03** | Color & Pattern | 3 | ✅ Done | Color/pattern picker implemented; saved looks feature working |

### **Partially Done in Sprint 2** ⚠️

| Story ID | Title | SP | Status | Completion % | Reason Not Complete | Plan |
|---|---|---|---|---|---|---|
| **SC-01** | Scan Backend Integration | 5 | ⚠️ Partial | 80% | Image upload to S3 working; background queue job setup incomplete | **Finish before pre-design day** — Complete Bull queue integration and job status tracking in Sprint 3 Week 1 |
| **SC-02** | 3D Model Generation | 5 | ⚠️ Partial | 60% | Python pipeline structure ready; ROMP fitting and accuracy validation incomplete | **Finish before pre-design day** — Allocate dedicated GPU time; complete mesh generation testing and measurement accuracy validation in Sprint 3 Week 1-2 |
| **SC-03** | Secure Scan Storage & Deletion | 3 | ⚠️ Partial | 70% | S3 storage working; soft-delete logic implemented; hard-delete cleanup job incomplete | **Finish before pre-design day** — Implement scheduled cleanup job for soft-deleted scans in Sprint 3 Week 1 |
| **SC-04** | Re-Scan & Replace | 1 | ⚠️ Partial | 90% | Re-scan API endpoint created; archival of old scans missing deep testing | **Finish before pre-design day** — Add test coverage for archive/delete scenarios in Sprint 3 Week 1 |
| **SC-05** | 3D Suit Fitting on User Model | 8 | ⚠️ Partial | 40% | Architecture planned; suit asset mesh integration not started; fitting algorithm deferred | **Defer to Sprint 3** — Requires SC-02 completion first; estimated 3-4 weeks additional work |

### **Deferred to Sprint 3** ❌

| Story ID | Title | Reason Deferred | Priority | Plan |
|---|---|---|---|---|
| **SC-05** (Full) | 3D Suit Fitting on User Model (Complete) | Depends on SC-02 mesh generation; complex mesh deformation algorithm requires research | High | Sprint 3, Weeks 2-4 — Allocate Ali Khimji full-time; consider external library (e.g., PyOpenWorm, Blender API) |
| **UO-02** | Apple OAuth Sign-In | Lower priority stretch goal; Google OAuth covers most use cases | Medium | Sprint 3 or later |
| **UO-05** | Email Password Reset SMTP Config | Requires infrastructure setup; password change workaround available | Medium | Sprint 3 or later |
| **RE-01** | Body-Based Recommendations | Depends on SC-02 mesh completion (body shape analysis) | High | Sprint 3, post SC-05 |
| **RE-03** | Trending Styles Recommendations | Lower priority; occasion + preference recommendations sufficient for MVP | Low | Sprint 4 or later |

---

## Summary & Reflection

### Sprint 2 Achievements

Sprint 2 successfully delivered strong business logic and user experience features:
- **Recommendation engine** giving personalized suit suggestions  
- **Notifications system** keeping users engaged with order updates  
- **Analytics dashboard** providing insights into user behavior  
- **Infrastructure foundation** ready to scale  
- **Frontend polish** with intuitive UI and pre-scan guidance  

The team maintained good velocity despite increased complexity, and peer feedback was effectively incorporated into deliverables.

### Challenges & Learning

The main challenge was underestimating the complexity of 3D mesh generation (SC-02). This is a research-heavy computer vision task that will require dedicated focus and possibly external expertise in Sprint 3. The team learned that:

1. GPU-intensive CV pipelines need more buffer time and earlier prototyping  
2. Cross-team API contracts should be locked earlier to avoid rework  
3. Static preview fallbacks are valuable for graceful degradation on constrained devices  

### Sprint 3 Priorities

1. **Finish partially done items** before pre-design day (SC-01, SC-03, SC-04 final testing)  
2. **Complete 3D mesh generation** (SC-02) with rigorous accuracy validation  
3. **Implement suit fitting** (SC-05) with proper mesh deformation  
4. **Tailor experience polish** (TA-02, TA-04 enhancements)  
5. **3D rendering validation** on mobile devices (CU-01/02/03 dynamic rendering)  

With focused effort on the partially done items and complex CV work, Sprint 3 should deliver a fully functional end-to-end pipeline ready for production validation.

