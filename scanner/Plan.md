# ✅ 3Drobe Scanner — Development Plan & Progress Roadmap

This document outlines the complete plan for developing the 3Drobe scanning pipeline — from the initial dummy pipeline (completed) to a full production-ready body measurement and mesh-generation system.

---

# ✅ Progress Summary (Completed Work)

- ✔️ Created `scanner/` folder architecture  
- ✔️ Added `src/`, `pipeline/`, and `data/` directories  
- ✔️ Implemented `dummy_pipeline.py`  
- ✔️ Fixed Python import paths  
- ✔️ Created + activated Python virtual environment  
- ✔️ Installed all dependencies  
- ✔️ Ensured correct Python version (3.10+)  
- ✔️ Test command runs successfully  
- ✔️ Dummy pipeline now generates:
  - `test_scan_001_mesh.obj`
  - `test_scan_001_measurements.json`
- ✔️ Setup README finished  
- ✔️ CLI arguments working correctly  

---

# 🚀 Goal of the 3Drobe Scanner System

The final system should:

## 🎯 1. Accept raw user photos  
Users upload multiple images taken around their body.  

Supported scale references:
- ArUco marker  
- Credit card  
- Ruler  

## 🎯 2. Produce outputs automatically
### Mesh:
- 3D model (OBJ/GLB)  
- Cleaned, watertight, smoothed  

### Measurements:
- Chest circumference  
- Waist  
- Hips  
- Shoulders  
- Sleeve length  
- Neck  
- Inseam  
- Height estimation  
- Any other tailor-required values  

## 🎯 3. Output structured JSON  
The backend receives:
- Measurement JSON  
- Filepath for mesh  
- Metadata  
- Error/warning states  

---

# 🧩 Remaining Work (Detailed Breakdown)

Below is the complete list of modules to be implemented.

---

# 🔷 Phase 1 — Real Pipeline Architecture

### Replace Dummy Pipeline With Real Modules:

### ⬜ `image_loader.py`
- Load images from disk  
- Validate formats  
- Normalize resolution  
- Convert to NumPy arrays  

### ⬜ `scale_detection.py`
Detect scale reference:
- ArUco marker (OpenCV `cv2.aruco`)  
- Credit card (known dimensions)  
- Ruler (long-edge detection)  

Compute pixel → centimeter scale factor.

### ⬜ `segmentation.py`
- Person background removal  
- Extract silhouette  
- Options:
  - Mediapipe Selfie Segmentation  
  - MODNet  
  - SAM (Segment Anything)  
  - Custom OpenCV thresholds  

### ⬜ `reconstruction.py`
Multi-view environment:
- Point cloud generation (MVS / COLMAP / OpenCV SFM)  
- Mesh triangulation  
- Normal estimation  

### ⬜ `postprocess.py`
- Hole filling  
- Smoothing  
- Mesh decimation  
- Convert to `.obj`  

### ⬜ `measurement_engine.py`
- Landmark detection  
- Circumference calculations (waist, chest, hips)  
- Sleeve length estimation  
- Height & inseam  
- Output structured JSON  

---

# 🔷 Phase 2 — Scaling & Test Routine

### ⬜ Automated test suite
### ⬜ Synthetic image datasets  
### ⬜ Accuracy validation (±1–2 cm)  
### ⬜ Logging + visualization for debugging  

---

# 🔷 Phase 3 — Integration With Backend

### ⬜ Define final API contract
- JSON schema  
- OBJ delivery  
- Error codes  

### ⬜ Backend requests a completed scan  
### ⬜ Store results in database  

---

# 🔷 Phase 4 — Production Readiness

### ⬜ GPU acceleration  
### ⬜ Mesh size reduction  
### ⬜ Graceful error handling  
### ⬜ Data + privacy safe cleanup  

---

# 🧱 High-Level Architecture Diagram

User Photos  
↓  
Image Loader  
↓  
Scale Detector  
↓  
Person Segmentation  
↓  
3D Reconstruction  
↓  
Mesh Cleanup  
↓  
Measurement Engine  
↓  
Outputs (OBJ + JSON)  

---

# 🟩 Milestone-Based Checklist

## **Milestone 1 — Core Pipeline**
- ✔️ Dummy pipeline  
- ⬜ Real modules created  
- ⬜ End-to-end run with synthetic images  

## **Milestone 2 — First Real Reconstruction**
- ⬜ Segmentation working  
- ⬜ Point cloud generation  
- ⬜ First mesh output  

## **Milestone 3 — First Measurement Outputs**
- ⬜ Landmark detection  
- ⬜ Measurement calculations  
- ⬜ JSON validated  

## **Milestone 4 — MVP (Minimum Viable Product)**
- ⬜ Accepts actual phone images  
- ⬜ Generates semi-accurate mesh  
- ⬜ Produces essential measurements  

## **Milestone 5 — Production**
- ⬜ Accuracy validated across diverse users  
- ⬜ Handles all devices  
- ⬜ Fully connected to backend + frontend  

---
