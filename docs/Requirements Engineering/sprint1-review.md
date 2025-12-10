# Sprint 1 – Advisor Review Summary  
**Project:** 3Drobe  
**Sprint:** 1  

## Team Members & Student Numbers
- **Ali Alibhai — 251237040**  
- **Ali Khimji — 250237110**  
- **Ashraf Mahdi — 251146581**  
- **Naim Badawi — 251239373**  
- **Junaid Mohammed — 251241676**

**Advisor:** Mrs. Shaimaa Ali  
**Reference Material:** Sprint 1 Demo Slides (Dec 2025)

---

## Important Note
We **did not receive the written marking rubric yet**, so this review summary is based entirely on the **verbal feedback** our advisor provided during the Sprint 1 demo session.

---

## Activities Completed in Sprint 1
Sprint 1 delivered a strong foundation for the entire 3Drobe system. Work completed includes:

### **Frontend (Expo)**
- Implemented full onboarding flow (Sign Up, Sign In, Profile Setup).  
- Added password reset and login retrieval UI.  
- Built role-based dashboards for Customer, Tailor, and Admin.  
- Implemented guided scan UI:  
  - Voice + on-screen instructions  
  - 150-photo rotation workflow  
- Designed placeholder screens for measurements and suit browsing.

### **Backend (TypeScript + MongoDB)**
- Set up backend with user, role, and order schemas.  
- Added secure password hashing and email verification.  
- Implemented login/signup endpoints and authentication checks.  
- Added endpoints for storing dummy orders and placeholder measurements.

### **Python Scan Processing Pipeline**
- Created new modular pipeline structure using clear stages:  
  1. Load original photos  
  2. ArUco scale detection  
  3. RGB color correction + downscaling  
  4. **SAM2 segmentation (GPU-based)**  
  5. Body framing and automatic cropping  
- Fully replaced old prototype files with structured modules.
- Validated segmentation accuracy and scale detection on sample 150-image datasets.

### **Architecture & Project Setup**
- Defined full 3-layer system architecture:  
  **Expo frontend → TS backend → Python GPU pipeline**  
- Created Sprint 1 Demo presentation and workflow diagrams.  
- Held weekly team syncs and documented Sprint 1 burndown chart.  
- Coordinated iOS + Android compatibility and fixed early platform-specific bugs.

---

## Advisor’s Overall Evaluation
Mrs. Shaimaa Ali expressed **strong approval** of the project idea, the clarity of the problem, and the quality of the architecture.

### Highlights from her feedback:
- She **really liked the idea** and how relevant it is for modern online shopping.  
- She felt our **architecture is well-structured**, especially separating heavy GPU tasks into a dedicated Python backend.  
- She noted that our design makes it **easy to expand to more clothing types** beyond suits.  
- She acknowledged that this is a **very challenging and ambitious** capstone, but progress so far is excellent.

---

## Key Feedback (Verbal)

### **1. Maintain Strong Development Pace**
The advisor emphasized that:
- The system is technically demanding  
- Sprint 2 will involve complex integration work  
- Maintaining pace is the most important factor for ensuring completion

### **2. Finalize MVP for Next Sprint**
She recommended:
- Locking down the required features  
- Avoiding feature creep  
- Clearly defining what will be shown for Demo 2

### **3. Ensure Smooth Integration Across All Layers**
She stressed the importance of:
- Clean, stable interfaces  
- Early end-to-end testing  
- Consistent data flow between the frontend, backend, and pipeline

---

## Advisor’s Suggestions for Improvement
Mrs. Shaimaa Ali’s main improvement point:
### **Maintain consistent weekly velocity**
- Sprint 2 will contain heavy tasks (mesh generation, clothing fit, ordering features)
- Ensuring steady weekly progress is critical

*(No additional improvement categories were given verbally.)*

---

## Action Items for Sprint 2

### **1. Complete Mesh + 3D Model Generation**
- Use segmented + scaled images to generate a **SMPL-like body mesh**  
- Validate height accuracy using ArUco scale results

### **2. Implement Clothing Fitting on the Generated Model**
- Place suit assets on the mesh  
- Produce at least one rendered fitted view  
- Prepare pipeline outputs for frontend use

### **3. Integrate the Full End-to-End Workflow**
- **Frontend:** Finish guided scan → upload process  
- **Backend:** Accept image batches → return model + fitted result  
- **Pipeline:** Complete full process (images → masks → mesh → suit fit → output)

### **4. Finish & Polish Frontend Features**
- Complete ordering workflow  
- Finalize measurement display UI  
- Stabilize dashboards and navigation  
- Add UI for viewing fitted models/mesh results

### **5. Freeze MVP Requirements**
- Define exactly what must be delivered for Demo 2  
- Document acceptance criteria for:  
  - Scan workflow  
  - Mesh generation  
  - Clothing fit  
  - Ordering flow

---

## Advisor’s Closing Remarks
Mrs. Shaimaa Ali shared that she is **very pleased** with the team's progress and technical depth.  
She reiterated that:

- The concept is excellent  
- The architecture is scalable and well-designed  
- Sprint 1 showed strong execution  
- The biggest priority going forward is maintaining a strong development pace

With consistent progress, the team is well-positioned for a successful Sprint 2.

