# Sprint 1 – Retrospective  
**Project:** 3Drobe  
**Sprint:** 1  

## Team Members & Student Numbers
- **Ali Alibhai — 251237040**  
- **Ali Khimji — 250237110**  
- **Ashraf Mahdi — 251146581**  
- **Naim Badawi — 251239373**  
- **Junaid Mohammed — 251241676**

---

## 1. What Went Well in Sprint 1

### **A. Strong Architectural Foundation**
Our system architecture (Expo → TypeScript Backend → Python GPU Pipeline) proved to be effective, modular, and scalable.  
Mrs. Shaimaa Ali highlighted that this architecture will allow easy future expansion into other clothing types beyond suits.

### **B. Major Technical Achievements**
We completed several core components during Sprint 1:

#### **Frontend**
- Implemented full authentication flow (signup, login, password reset).  
- Built role-based dashboards for Customer, Tailor, and Admin.  
- Developed the guided scanning UI for capturing ~150 rotation photos.  
- Added basic measurement and ordering placeholder screens.

#### **Backend**
- Completed user management, authentication, email verification, and secure data handling.  
- Added endpoints for basic orders and data retrieval.

#### **Scan Processing Pipeline**
- Created the entire first version of the scanning pipeline:  
  1. Image loading  
  2. ArUco marker scale detection  
  3. RGB correction + standardization  
  4. **SAM2 segmentation (GPU)**  
  5. Automatic body framing + cropping  
- Reorganized pipeline structure and removed legacy prototype files.

### **C. Successful Sprint 1 Demo**
- Demonstrated a clear problem → solution workflow.  
- Showed working pipeline stages end-to-end (photos → masks → crops).  
- Received very positive feedback on idea, feasibility, and architecture.  
- Advisor specifically praised how the system is designed to scale to more clothing types.

### **D. Team Coordination & Progress Pace**
- Weekly syncs helped us refine responsibilities.  
- Everyone contributed in parallel without major blocking.  
- Completed the majority of Sprint 1 stories (21 SP completed).

---

## 2. What Could Be Improved

### **A. Maintain Consistent Development Pace**
Our advisor emphasized that this project is ambitious and technically challenging.  
To finish mesh generation + suit fitting + ordering integration, we must keep steady weekly progress.

### **B. Reduce Requirement Drift**
Some components (scan length, clothing try-on workflow, pipeline sequencing) evolved during Sprint 1.  
This caused rework and slowed progress in some areas.

### **C. Earlier Integration Testing**
Most Sprint 1 work was completed in separate modules.  
We did not begin connecting the pieces until late in the sprint.  
Earlier integration would have revealed issues sooner.

### **D. Improve Communication Between Subteams**
While coordination was good overall, some mismatches occurred between:  
- Image sizes expected by the backend  
- File formats used in pipeline tests  
- Platform-specific differences in the Expo scanning workflow  
Earlier alignment could reduce confusion.

---

## 3. Planned Improvements for Sprint 2

### **A. Complete Body Mesh + Model Generation**
Sprint 2’s top priority is taking the segmented images and generating a **3D SMPL-like mesh** of the user’s body.  
This includes:
- Using ArUco scale detection for accurate real-world sizing  
- Building the mesh pipeline so it can be used by the suit-fitting module

### **B. Implement Clothing Fit on the Model**
After the mesh is ready:
- Fit suit assets onto the generated mesh  
- Produce fitted model renders or preview frames  
- Prepare outputs for the frontend try-on feature

This will create the first fully functional end-to-end body-fit workflow.

### **C. End-to-End Integration (Critical)**
By the end of Sprint 2, we aim to connect the entire flow:

**Frontend → Backend → Pipeline → Backend → Frontend**

This includes:
- Capturing and uploading photos  
- Running pipeline end-to-end  
- Returning mesh + fitted clothing previews  
- Displaying results in the app  

### **D. Complete Frontend Ordering & Measurement Features**
- Finish ordering workflow  
- Add model/mesh preview UI  
- Add proper measurement display page  
- Finalize dashboard behavior

### **E. Freeze MVP Requirements Early**
To avoid Sprint 1-style requirement drift:
- Define the exact Demo 2 deliverables  
- Finalize acceptance criteria for scanning, mesh, fitting, and ordering  
- Hold quick mid-sprint check-ins to ensure feature alignment

### **F. Improve Integration Planning**
- Finalize API contracts between Expo, TS backend, and Python pipeline  
- Document input/output formats for images, masks, meshes, and fitted models  
- Test integration in small increments instead of one big merge

---

## 4. Summary & Reflection

Sprint 1 provided a strong foundation for 3Drobe.  
We successfully built:
- The onboarding and scanning frontend  
- The main backend structure  
- The SAM2-based scanning pipeline  
- The full architectural backbone of the project  

Feedback from our advisor was very positive, especially regarding the concept and scalability of the architecture.

For Sprint 2, the team is focused on:
- Completing mesh + model generation  
- Implementing suit fitting  
- Achieving full end-to-end integration  
- Finishing ordering and frontend UI polish  
- Maintaining strong and steady development pace  

By continuing with this momentum, we are confident that we can deliver a functional and compelling Demo 2.

