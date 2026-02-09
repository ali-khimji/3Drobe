# Sprint 2 – Review & Demo Feedback Summary
**Project:** 3Drobe  
**Sprint:** 2  
**Sprint Duration:** January 5, 2026 - February 11, 2026

## Team Members & Student Numbers
- **Ali Alibhai — 251237040**  
- **Ali Khimji — 250237110**  
- **Ashraf Mahdi — 251146581**  
- **Naim Badawi — 251239373**  
- **Junaid Mohammed — 251241676**

**Advisor:** Mrs. Shaimaa Ali  
**Reference Material:** Sprint 1 Review & Sprint 2 Demo Feedback (Jan-Feb 2026)

---

## Section 1: Advisor Feedback from Sprint 1 & Sprint 2 Response

### Overview
Mrs. Shaimaa Ali's Sprint 1 feedback focused on three key areas: maintaining strong development velocity, finalizing MVP scope, and ensuring smooth integration across all system layers. Below is a summary of each feedback area, why it matters, and how Sprint 2 addressed these concerns.

---

### Feedback Area 1: Maintain Strong Development Pace

**Advisor Comment:**
> "The system is technically demanding. Sprint 2 will involve complex integration work. Maintaining pace is the most important factor for ensuring completion."

**Why It Matters:**
- 3Drobe is an ambitious full-stack system with hardware scanning, backend processing, and frontend visualization
- Mesh generation, clothing fitting, and end-to-end integration are heavily technical tasks
- Inconsistent velocity risks missing Demo 2 deadline and core feature delivery

**Sprint 2 Changes Made:**
✅ **Implemented:**
- **Analytics & Recommendations Engine:** Built backend support for occasion-based recommendations and order analytics
- **Notifications System:** Integrated notifications for order status and suit recommendations
- **Frontend Integration:** Connected suit analytics, recommendations, and notifications to the frontend for improved user experience
- **UI Enhancements:** Added pre-scan tips screen and initial suit catalog UI to reduce user friction
- **S3 Image Management:** Integrated AWS S3 for secure image upload/storage of scan photos, enabling backend pipeline integration

✅ **Infrastructure Progress:**
- Steady weekly commits across frontend, backend, and processing pipeline
- Parallel development across teams (Frontend, Backend, Infrastructure) maintained throughout sprint

⚠️ **Challenges Encountered:**
- 3D mesh generation pipeline required more investigation than initially estimated
- GPU-intensive SMPL model fitting deferred to Sprint 3 for deeper optimization

---

### Feedback Area 2: Finalize MVP for Next Sprint

**Advisor Comment:**
> "Lock down the required features. Avoid feature creep. Clearly define what will be shown for Demo 2."

**Why It Matters:**
- Undefined scope leads to rework and delays
- Clear MVP definition ensures team alignment and customer expectations
- Prevents diluting effort across too many features

**Sprint 2 Changes Made:**
✅ **MVP Scope Locked:**
- **Core Scan Workflow:** Frontend scan capture (150 images) → S3 upload → Backend processing pipeline
- **Recommendation Engine:** Occasion-based recommendations and preference-based suit matching
- **Order Management:** Complete ordering workflow with tailor notifications
- **Suit Customization:** UI for fabric, color, and style selection
- **Analytics Dashboard:** Order history, scan results, and suit analytics

✅ **Feature Prioritization:**
- Deprioritized advanced 3D visualization features (mesh rendering, fit animations) → Sprint 3
- Focused on core business logic (recommendations, orders, scanning) → Sprint 2
- Deferred edge-case handling for camera quality/lighting variations → Sprint 3+

---

### Feedback Area 3: Ensure Smooth Integration Across All Layers

**Advisor Comment:**
> "Clean, stable interfaces. Early end-to-end testing. Consistent data flow between frontend, backend, and pipeline."

**Why It Matters:**
- Misaligned interfaces between layers cause integration failures and rework
- Late integration reveals architectural issues too close to deadline
- Data format inconsistency breaks end-to-end workflow

**Sprint 2 Changes Made:**
✅ **Integration Work Completed:**
- **Frontend ↔ Backend:** React Native Expo app successfully sends scans to NestJS backend
- **Backend ↔ Pipeline:** NestJS accepts image batches from S3, queues pipeline jobs
- **Data Standardization:** Defined standard formats for image metadata, scan results, and measurements JSON
- **S3 Storage Layer:** Centralized image storage with proper access controls and lifecycle policies
- **API Contracts:** Documented REST endpoints for scan upload, recommendation retrieval, and order placement

✅ **Testing & Validation:**
- Scan capture tested with actual photo batches
- S3 upload validated with various image sizes and formats
- Backend endpoints tested with realistic payloads
- Notifications tested across order lifecycle

⚠️ **Deferred for Sprint 3:**
- Full end-to-end mesh generation testing (requires GPU processing)
- Real-time progress tracking for long-running pipeline jobs
- Advanced error recovery mechanisms

---

## Section 2: Peer Feedback from Sprint 1 Demo

### Peer Feedback Summary
During the Sprint 1 demo, four peers provided detailed feedback on the project concept, UI/UX, technical approach, and potential risks. Below is a transcript of their comments followed by Sprint 2 consideration status.

---

### Peer Comment 1: Angela Yunzhou Deng
**Date:** January 8 at 7:32 PM

> "Hi there! 3drobe looks really polished so far — everything feels clean, consistent. The flow makes sense (scan → model → try-on) and the UI is easy to follow without needing a ton of explanation.
>
> I'm mainly curious about the 3D modeling part: how are you planning to go from a bunch of photos into a usable 3D body model? Are you using AI/ML for reconstruction, or is it more photogrammetry + mesh cleanup? If AI is involved, I'd love to see a super high-level breakdown of what runs on the phone vs what happens on a backend, and how you're thinking about handling messy real-world inputs (lighting, backgrounds, different cameras, etc.).
>
> Looking forward to seeing the finished result :)"

**Sprint 2 Consideration Status:** 🟡 **Partially Considered**

**Explanation:**
- ✅ **Addressed:** Documented backend architecture clearly showing image processing on GPU-enabled backend (not on phone)
- ✅ **Addressed:** Confirmed use of SAM2 segmentation + ROMP for 3D body model generation
- ✅ **Addressed:** Implemented pre-scan tips screen to guide users on proper lighting and background setup
- ⚠️ **Partially Addressed:** Edge case handling for messy inputs (lighting, backgrounds, camera quality) documented as Sprint 3 priority
- ❌ **Deferred:** Detailed technical breakdown of 3D reconstruction pipeline deferred to Sprint 2 technical documentation update

---

### Peer Comment 2: Tyler James Maddox
**Date:** January 8 at 8:21 PM

> "Good Presentation! I like the style of your UI it looks very modern and sleek.
>
> Some ideas/suggestions:
> 1. With the home screen I am not sure how you are creating the animation but could be pointless processing (make sure it is optimized).
> 2. Same potential optimization problem with the images if you are going to be taking 150 features per scan and if people are going to be rescanning this could cause you guys to need a lot of space to save all of these images. It could be an optimization nightmare later in development if not prioritized early. Suggestion would be to make sure you guys are deleting old images to save storage.
> 3. If you guys are deploying this app could be good to consider looking into a company that provides computation power credits to students to help with the processing of the model"

**Sprint 2 Consideration Status:** 🟢 **Implemented** / 🟡 **Partially Considered**

**Explanation:**
- ✅ **Implemented:** S3 bucket lifecycle policies configured for automatic image cleanup (soft delete after 7 days, hard delete after 30 days)
- ✅ **Implemented:** Images stored in S3 with compression to minimize storage costs and optimize bandwidth
- ✅ **Implemented:** Re-scan feature with old scan archival (30-day retention before deletion)
- 🟡 **Partially Considered:** Home screen animations audited for performance; further optimization possible in Sprint 3
- 🟡 **Deferred:** GPU computation credits investigation deferred (AWS educational credits being used instead)

---

### Peer Comment 3: Janki Patel
**Date:** January 8 at 11:08 PM

> "Great presentation and a really strong concept overall!
>
> The UI looks clean and modern, and the user flow from scanning to the virtual try-on was easy to follow, which already feels really polished for this stage.
>
> I'm interested in the scanning and the 3D modelling pipeline. It would be great to see more detail in the future on how the photos are converted into an accurate body model, and how factors like lighting, camera quality, and clothing fit are handled. I'm also curious about how accuracy will be validated once everything's fully integrated with the backend.
>
> Overall, your progress looks great and your project has a clear market need. Looking forward to seeing how everything comes together in Sprint 2!"

**Sprint 2 Consideration Status:** 🟡 **Partially Considered**

**Explanation:**
- ✅ **Addressed:** UI flow polished further with pre-scan tips and suit catalog screens
- ✅ **Addressed:** Backend architecture documented to show 3D conversion workflow (SAM2 segmentation → ROMP mesh generation)
- 🟡 **Partially Addressed:** Accuracy validation plan created (comparing predicted measurements to ground truth); testing deferred to Sprint 3 when mesh generation complete
- ⚠️ **Deferred:** Detailed handling of lighting, camera quality, and clothing fit variations documented as research task for Sprint 3
- ❌ **Deferred:** Full end-to-end backend accuracy validation (requires GPU processing and test data)

---

### Peer Comment 4: Sharaf Syed
**Date:** January 9 at 12:51 PM

> "This is a great project idea and so far an excellent execution of steps. It's clear you all worked through the steps meticulously and identified what are the clear needed working component. I'm very curious to see what the full end-to-end flow looks for a user journey once you have fullstack consolidation of your features.
>
> I'm curious to see how you guys will handle edge cases and accessibility for general usage as not every user will have the same lighting environment, camera quality, or a background that may be conducive or destructive to the scanning process. Furthermore, variation in the clothes that they wear may affect the process as well.
>
> These are components to consider in building an even user experience. I think important focus on how a user might go back and forth between features on your app and how they might react and utilize different features, a branching tree of navigation rather than one simple perfect path that they take."

**Sprint 2 Consideration Status:** 🟡 **Partially Considered**

**Explanation:**
- ✅ **Implemented:** Full end-to-end workflow demonstrated with scan → recommendations → order flow
- ✅ **Implemented:** Navigation improvements allowing flexible feature access (home, profile, catalog, orders, analytics)
- ✅ **Implemented:** Pre-scan tips screen addressing lighting and background concerns
- ✅ **Implemented:** Re-scan capability allowing users to retry scan if quality issues detected
- 🟡 **Partially Addressed:** Accessibility for various camera qualities considered in backend design (image preprocessing stage)
- ⚠️ **Deferred:** Comprehensive edge case testing (lighting variations, clothing types, user environments) → Sprint 3
- ⚠️ **Deferred:** Advanced branching navigation flows and recovery paths → Sprint 3 polish phase

---

## Section 3: Summary of Sprint 2 Deliverables

### What Was Built
✅ **Backend Infrastructure**
- Recommendation engine (occasion-based, preference-based matching)
- Analytics system for order tracking and insights
- Notifications service for order status updates and suit recommendations
- S3 integration for scan image storage with lifecycle policies
- Database schema updates for recommendations and analytics

✅ **Frontend Features**
- Pre-scan tips screen with lighting/background guidance
- Suit catalog UI with browsing and filtering
- Recommendations display integrated with home screen
- Analytics dashboard for user's scan history and orders
- Notification center for order and recommendation alerts

✅ **Backend ↔ Frontend Integration**
- Scan upload API (image batches → S3)
- Recommendation retrieval endpoints
- Order placement workflow
- Notification broadcast system

✅ **Infrastructure & DevOps**
- AWS S3 configuration with lifecycle policies
- Environment configuration for production readiness
- Database connection optimization

### What Was Deferred
⏳ **Sprint 3 Priority Items**
- Full SMPL mesh generation with GPU processing
- Clothing fitting visualization (3D model with suit overlay)
- Advanced edge case handling (camera quality, lighting, clothing variations)
- Accuracy validation testing suite
- Advanced navigation and recovery flows

---

## Conclusion

Sprint 2 successfully addressed advisor feedback on development pace, MVP scope definition, and cross-layer integration. The team implemented core recommendation, analytics, and notification features while establishing solid infrastructure for the scanning pipeline. Peer feedback regarding 3D modeling and edge case handling has been documented as Sprint 3 priorities, ensuring a robust and user-friendly experience in future releases.

The project remains on track for Demo 2 delivery with strong progress on business logic and user experience, while deferring advanced computer vision features to Sprint 3 for thorough implementation and testing.
