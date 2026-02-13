# 3Drobe Scanner Documentation (Docker + GPU)

This document is the canonical setup + run guide for the scanner.

## Scope

This guide covers:
- Local Windows setup (PowerShell + Docker)
- AWS/Linux setup (linked runbook)
- ROMP/SMPL model preparation
- Full pipeline run command
- Known errors and fixes
- Measurement calibration plan for clothing effects

## Current Pipeline Status

Working end-to-end:
- SAM2 segmentation on CUDA
- ROMP body fit in Docker
- Mesh normalization to user height
- Mesh + tailor measurement output in JSON

Known accuracy gaps:
- Collar and some linear garment measures can drift
- Clothing type (baggy vs tight) materially changes circumference estimates

## Required Inputs and Assets

### Input frames
- Folder of spin sequence images (example: `data/scans/PersonSpinning`)

### Required models
1. ROMP weights
- Auto-downloaded into `/root/.romp/ROMP.pkl` on first use

2. SMPL files (manual)
- `SMPL_NEUTRAL.pkl`
- `SMPL_MALE.pkl`
- `SMPL_FEMALE.pkl`

Place on host at:
- `.romp/smpl_model_data`

Mounted to container at:
- `/root/.romp/smpl_model_data`

This repo also includes local copies at:
- `data/models/smpl/SMPL_NEUTRAL.pkl`
- `data/models/smpl/SMPL_MALE.pkl`
- `data/models/smpl/SMPL_FEMALE.pkl`

## Local Setup (Windows PowerShell)

Run from:

```powershell
cd "C:\Users\Ali Alibhai\Documents\GitHub\3Drobe\src\prototypes\scanner"
```

### 1) Build image

```powershell
docker compose --progress=plain build
```

### 2) Prepare ROMP/SMPL folder

```powershell
New-Item -ItemType Directory -Path .romp\smpl_model_data -Force | Out-Null
```

### 3) Copy SMPL files

```powershell
Copy-Item data\models\smpl\SMPL_NEUTRAL.pkl .romp\smpl_model_data\SMPL_NEUTRAL.pkl -Force
Copy-Item data\models\smpl\SMPL_MALE.pkl .romp\smpl_model_data\SMPL_MALE.pkl -Force
Copy-Item data\models\smpl\SMPL_FEMALE.pkl .romp\smpl_model_data\SMPL_FEMALE.pkl -Force
```

### 4) Verify files

```powershell
Get-ChildItem .romp\smpl_model_data
docker compose run --rm scanner ls -lah /root/.romp/smpl_model_data
```

### 5) Pack SMPL for ROMP

```powershell
docker compose run --rm scanner romp.prepare_smpl -source_dir /root/.romp/smpl_model_data
```

Expected generated files in `/root/.romp`:
- `SMPL_NEUTRAL.pth`
- `SMPLA_NEUTRAL.pth`

### 6) Run pipeline

```powershell
docker compose run --rm scanner python -m src.main PersonTest data/scans/PersonSpinning aruco 172.7 --seg-backend sam2 --output-dir data/outputs
```

## Output Files

Main outputs:
- `data/outputs/<scan_id>_mesh.obj`
- `data/outputs/<scan_id>_mesh_normalized.obj`
- `data/outputs/<scan_id>_results.json`

Debug outputs:
- `data/outputs/image_debug/`
- `data/outputs/seg_debug_sam2/`
- `data/outputs/views_debug/`
- `data/outputs/scale_debug/`
- `data/outputs/mesh_meas_debug/`
- `data/outputs/tailor_meas_debug/`

## View Mesh

### Render PNG from Docker (no local matplotlib needed)

```powershell
docker compose run --rm scanner python src/scripts/view_mesh.py --mesh data/outputs/PersonTest_mesh_normalized.obj --save data/outputs/mesh_preview.png --no-show
```

## Clothing Calibration Plan (Next Phase)

Goal: reduce measurement bias from clothing.

Plan:
1. Use same sample person and same capture environment.
2. Capture two scan sets:
- `compression/briefs` (baseline reference)
- `clothed` (everyday fit; baggy allowed)
3. Collect ground-truth tape measurements for both sessions (or reuse stable body measurements where applicable).
4. Run pipeline on both sets and compute per-measure error vs ground truth.
5. Compute clothing deltas:
- `delta = clothed_prediction - compression_prediction`
6. Build correction model by clothing mode.

Proposed user option (to implement):
- `--clothing-mode compression`
- `--clothing-mode fitted`
- `--clothing-mode baggy`

Correction strategy:
- Start with per-measure additive offsets per clothing mode.
- Upgrade to scale-aware offsets (function of chest/hip/body size) after enough samples.

Validation criteria:
- Compare MAE per measure before/after correction.
- Keep corrected values physically plausible.
- Log whether correction was applied in output JSON.

## Known Errors and Fixes

### `No module named romp.prepare_smpl`
Use `romp.prepare_smpl` CLI directly.
Do not use `python -m romp.prepare_smpl`.

### `FileNotFoundError ... SMPL_NEUTRAL.pkl`
Missing/wrongly named SMPL file in `.romp/smpl_model_data`.

### `Invalid device string: 'cuda:True'`
Fixed in code by mapping ROMP GPU setting to integer index (`0`/`-1`).

### `No verts/faces found`
Fixed with face-topology fallback from prepared SMPL assets.

### Sparse slice failures
Mitigated with strict-first adaptive slice widening + localized slices for lower body.

## AWS

Use detailed guide:
- `AWS_SETUP.md`
