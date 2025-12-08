# ✅ 3Drobe Scanner — Development Plan and Progress Roadmap

This document outlines the complete plan for developing the 3Drobe scanning pipeline, from the initial dummy pipeline to a full production ready body measurement and mesh generation system.

---

# ✅ Progress Summary

## ✅ Environment and Setup

- Created `scanner/` folder architecture  
- Added `src/`, `pipeline/`, and `data/` directories  
- Fixed Python import paths to work with `scanner/src`  
- Created and activated Python virtual environment  
- Installed all dependencies  
- Ensured correct Python version (3.10)  
- Resolved OpenCV and NumPy ABI issues  
- Finalized OpenCV version:
  - `opencv-contrib-python==4.8.1.78`  
- All scanner imports now work cleanly

## ✅ Dummy Pipeline

- Implemented `dummy_pipeline.py`  
- Test command runs successfully  
- Dummy pipeline generates:
  - `test_scan_001_mesh.obj`
  - `test_scan_001_measurements.json`
- Setup README finished  
- CLI arguments working correctly  

## ✅ Real Pipeline: First Modules

### Image loading

- Implemented `image_loader.py`  
- Loads images from disk  
- Resizes with a max side of 1200 pixels  
- Stores normalized RGB image arrays  
- Integrated into the main pipeline

### Scale detection with ArUco

- Implemented robust ArUco based scale detection  
- Fixed dictionary mismatch bug
  - Now using the correct `DICT_5X5_1000` dictionary  
- Multi frame analysis:
  - Detects marker across all frames
  - Chooses best frame for final `pixels_per_mm`
  - Computes mean and standard deviation of scale
  - Counts total frames with successful detections  
- Final scale JSON fields:
  - `pixels_per_mm` (best frame)
  - `mean_pixels_per_mm`
  - `std_pixels_per_mm`
  - `count_detections`
  - `marker_id`
  - `image_index` (of the best frame)
  - `corners`  
- Optional debug overlays (can be disabled to avoid huge debug folders)

### Person segmentation (current version)

- Implemented `segmentation.py` with GrabCut based segmentation  
- Uses central rectangle prior around person  
- Converts GrabCut labels to a clean binary mask  
- Extracts the largest connected component and bounding box  
- Returns a `SegmentedImage` structure containing:
  - `image`
  - `mask`
  - `bbox`  
- Observed behavior on sample photos:
  - Person is segmented reasonably well  
  - Some background and ArUco markers leak into foreground  
- Integrated into pipeline:
  - Runs segmentation for all frames
  - Counts number of valid person masks
  - Stores first bounding box and segmentation stats in output JSON

### Updated dummy output

The current pipeline now:

1. Loads all images for a scan  
2. Estimates scale using multi frame ArUco  
3. Segments the person in all frames  
4. Saves:
   - Dummy mesh OBJ
   - Measurements JSON containing:
     - Scale statistics
     - Number of marker detections
     - Number of valid person masks
     - First bounding box
     - Internal notes for debugging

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

### Mesh

- 3D model (OBJ or GLB)  
- Cleaned, watertight, smoothed  

### Measurements

- Chest circumference  
- Waist  
- Hips  
- Shoulders  
- Sleeve length  
- Neck  
- Inseam  
- Height estimation  
- Any other tailor required values  

## 🎯 3. Output structured JSON

The backend receives:

- Measurement JSON  
- File path for mesh  
- Metadata  
- Error or warning states  

---

# 🧩 Remaining Work (Detailed Breakdown)

Below is the complete list of modules to be implemented or upgraded.

---

# 🔷 Phase 1 — Real Pipeline Architecture

You already have first versions of image loading, scale detection, and segmentation. The next steps are to improve segmentation, add mask cleaning, and start reconstruction and measurements.

### ✅ `image_loader.py`

- Load images from disk  
- Validate formats  
- Normalize resolution  
- Convert to NumPy arrays  

(Current implementation is good enough for now.)

### ✅ `scale_detection.py` (ArUco branch)

- Detect ArUco marker using OpenCV `cv2.aruco`  
- Multi frame detection and statistics  
- Compute pixel to millimeter scale factor  
- Output scale statistics in JSON  

(Current implementation is good for ArUco based scaling.)

### ⬜ Additional scale modes

To be implemented later:

- Credit card reference  
- Ruler or measuring tape reference  

### ✅ `segmentation.py` (v1 GrabCut)

- Person background removal with GrabCut  
- Silhouette extraction and bounding box  
- Returns `SegmentedImage` for each frame  

This is a placeholder and will be upgraded.

### ⬜ `segmentation.py` (v2 deep model)

Replace GrabCut with a better model such as:

- MediaPipe Selfie Segmentation  
- MODNet  
- Another lightweight portrait segmentation model  

Add post processing:

- Keep largest connected component only  
- Morphological closing to fill small holes  
- Remove bottom band of the image to drop floor or carpet  
- Explicitly remove ArUco markers from the mask when detected

### ⬜ `mask_quality.py`

Scan quality and mask quality checks:

- Reject scans if:
  - Person bounding box is too small  
  - Mask touches image borders too much  
  - ArUco markers appear inside the mask  
  - Too many frames have low foreground area or broken masks  
- Assign a simple score per frame and overall scan quality label:
  - `good`
  - `borderline`
  - `bad`

### ⬜ `reconstruction.py`

Multi view reconstruction:

- Use segmented images and known scale factor  
- Generate sparse point cloud  
- Options:
  - OpenCV structure from motion  
  - External pipeline such as COLMAP with a scripted interface  
- Produce initial mesh:
  - Triangulation  
  - Basic smoothing  

### ⬜ `postprocess.py`

Mesh cleanup:

- Hole filling  
- Smoothing  
- Mesh decimation  
- Convert to `.obj`  

### ⬜ `measurement_engine.py`

Body measurements from mesh and masks:

- Detect key landmarks  
  - Shoulders, neck, waist, hips, knees, ankles  
- Estimate:
  - Height  
  - Chest  
  - Waist  
  - Hips  
  - Inseam  
  - Sleeve length  
- Output structured JSON with:
  - Values in centimeters  
  - Confidence scores where possible  
  - Any warnings about questionable measurements  

---

# 🔷 Phase 2 — Scaling and Test Routine

### ⬜ Automated test suite

- Script to run pipeline on a folder of test scans  
- Compare measurement output against ground truth when available  

### ⬜ Synthetic image datasets

- Use simple 3D models or dummy silhouettes to validate reconstruction  
- Vary lighting and backgrounds to test robustness  

### ⬜ Accuracy validation

- Target accuracy:
  - Measurement error within one to two centimeters for key values  

### ⬜ Logging and visualization

- Save per stage debug artifacts when debug mode is enabled  
- Small HTML or notebook style viewer to inspect:
  - Input frames  
  - Segmentation masks  
  - Point clouds  
  - Meshes  

---

# 🔷 Phase 3 — Integration With Backend

### ⬜ Final API contract

- JSON schema for scanner outputs  
- Mesh file format and path conventions  
- Standard error codes  

### ⬜ Backend integration

- Backend initiates a scan job and polls or receives callback on completion  
- Store final results in database  

---

# 🔷 Phase 4 — Production Readiness

### ⬜ Performance

- Optional GPU acceleration  
- Reduce mesh size for fast download  

### ⬜ Robustness and UX

- Graceful error handling  
- Clear messages when scan quality is bad  
- Privacy safe cleanup of temporary image data  

---

# 🧱 High Level Architecture Diagram

User Photos  
↓  
Image Loader  
↓  
Scale Detector  
↓  
Person Segmentation  
↓  
Mask Cleaning and Quality Check  
↓  
3D Reconstruction  
↓  
Mesh Cleanup  
↓  
Measurement Engine  
↓  
Outputs (OBJ and JSON)  

---

# 🟩 Milestone Based Checklist

## Milestone 1 — Core Pipeline

- ✅ Dummy pipeline  
- ✅ Real image loader and scale detection  
- ✅ First segmentation version integrated  
- ⬜ End to end run with a real person scan and saved masks  

## Milestone 2 — First Real Reconstruction

- ⬜ Improved segmentation model  
- ⬜ Mask cleaning and quality checks  
- ⬜ Point cloud generation  
- ⬜ First reconstructed mesh output  

## Milestone 3 — First Measurement Outputs

- ⬜ Landmark detection on mesh or masks  
- ⬜ Measurement calculations  
- ⬜ JSON validated against at least one ground truth body  

## Milestone 4 — MVP

- ⬜ Accepts actual phone images  
- ⬜ Generates a reasonably accurate mesh  
- ⬜ Produces core measurements for sizing  

## Milestone 5 — Production

- ⬜ Accuracy validated across diverse users  
- ⬜ Handles a variety of devices and backgrounds  
- ⬜ Fully connected to backend and frontend  
