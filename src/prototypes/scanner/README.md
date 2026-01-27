# 3Drobe Scanner – Setup & Usage Guide (GPU + SAM2 + ROMP)

This guide explains how to fully set up the 3Drobe scanning backend using:

- Python **3.10**
- CUDA-enabled PyTorch
- SAM2 segmentation
- ROMP body mesh model

It includes environment creation, dependency installation, GPU validation, and pipeline execution.

---

## 1. Navigate to the Scanner Directory

Open CMD and go to the scanner folder:

```cmd
cd "path to project\src\prototypes\scanner"
```

---

## 2. Remove Previous Virtual Environment

If an old virtual environment exists, remove it:

```cmd
deactivate
rmdir /s /q .venv
pip cache purge
```

---

## 3. Create a Fresh Virtual Environment (Python 3.10)

Create a new virtual environment using Python 3.10:

```cmd
py -3.10 -m venv .venv
```

---

## 4. Activate the Virtual Environment

Activate the venv in CMD:

```cmd
.venv\Scripts\activate
```

You should now see something like:

```text
(.venv) C:\...\src\prototypes\scanner>
```

Verify that the environment is using Python 3.10:

```cmd
python --version
```

Expected:

```text
Python 3.10.x
```

---

## 5. Install Dependencies

Use the existing `requirements.txt` file from the repository:

```cmd
pip install -r requirements.txt
```

This installs PyTorch (GPU build), SAM2, and all other necessary libraries.

---

## 6. Verify GPU Support (Required)

Check that PyTorch can see your GPU:

```cmd
python -c "import torch; print('CUDA available:', torch.cuda.is_available()); print('GPU:', torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'None')"
```

Expected output on an RTX 2060 machine:

```text
CUDA available: True
GPU: NVIDIA GeForce RTX 2060
```

If `CUDA available` is `False`, fix the Python/venv setup or reinstall the GPU-enabled PyTorch build.

---

## 7. Prepare Your Scan Input Folder

Place your input images here:

```text
"path to project"\src\prototypes\data\scans\<scan_name>\
```

Example directory layout:

```text
data/scans/PersonSpinning/
    frame_0001.jpg
    frame_0002.jpg
    frame_0003.jpg
    ...
```

You should have **150+ rotation frames** of the person spinning.

---

## 8. Run the Full 3Drobe Pipeline (SAM2 + ROMP)

Use the following command:

```cmd
python -m src.main PersonTest data/scans/PersonSpinning aruco 175 --seg-backend sam2 --output-dir data/outputs
```

### Parameters

- `PersonTest` – Scan ID / output prefix  
- `data/scans/PersonSpinning` – Folder containing the rotation images  
- `aruco` – Scale mode using user height + ArUco markers  
- `175` – User height in centimeters  
- `--seg-backend sam2` – Use SAM2 for segmentation (GPU accelerated)  
- `--output-dir data/outputs` – Directory where outputs are saved  

---

## 9. Output Files Generated

Outputs are written under:

```text
data/outputs/
```

You will see:

### Main Outputs

- `<scan_id>_mesh.obj` – ROMP body mesh  
- `<scan_id>_results.json` – Metadata and diagnostics  

### Debug Folders

- `image_debug/` – Processed/resized input images  
- `seg_debug_sam2/` – SAM2 segmentation masks  
- `views_debug/` – Selected multi-view images  
- `scale_debug/` – ArUco scale visualizations  

---

## 10. General Scan Command Template

To run any scan:

```cmd
python -m src.main <scan_id> <images_dir> aruco <height_cm> --seg-backend sam2 --output-dir data/outputs
```

Where:

- `<scan_id>` – Name to identify this scan (used in output filenames)  
- `<images_dir>` – Folder containing the captured rotation frames  
- `<height_cm>` – User height in centimeters  

This completes the setup and usage guide for the 3Drobe scanner with GPU, SAM2 segmentation, and ROMP.
