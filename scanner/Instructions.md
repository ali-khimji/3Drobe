# 3Drobe Scanner – Setup & Usage Guide (Updated for SAM2 + ROMP)

This guide explains how to set up your environment, install all dependencies, verify GPU support, and run the full 3Drobe scanning pipeline.

---

## 📂 1. Navigate to the Scanner Directory

Open **CMD** or **PowerShell**, then go to your scanner folder:

```cmd
cd "C:\Users\Ali Alibhai\Documents\GitHub\3Drobe\scanner"
(Adjust the path if your repo is somewhere else.)

🧹 2. (Optional) Remove Any Previous Virtual Environment
cmd
Copy code
rmdir /s /q .venv
🛠️ 3. Create a New Virtual Environment
cmd
Copy code
python -m venv .venv
▶️ 4. Activate the Virtual Environment
Windows CMD
cmd
Copy code
.venv\Scripts\activate.bat
PowerShell
powershell
Copy code
.venv\Scripts\Activate.ps1
You should now see:

scss
Copy code
(.venv) C:\Users\Ali Alibhai\Documents\GitHub\3Drobe\scanner>
📦 5. Install Dependencies (Torch, SAM2, ROMP, etc.)
cmd
Copy code
pip install -r requirements.txt
This installs:

PyTorch (GPU-enabled)

torchvision

OpenCV

SAM2

ROMP

Supporting libraries

🧪 6. Verify GPU Support (REQUIRED)
Run the following:

cmd
Copy code
python -c "import torch; print('CUDA available:', torch.cuda.is_available()); print('GPU:', torch.cuda.get_device_name(0))"
Expected output:

yaml
Copy code
CUDA available: True
GPU: NVIDIA GeForce RTX 2060
If CUDA is False → fix GPU drivers / reinstall PyTorch.

📁 7. Ensure Your Scan Folder Exists
Your input images must be inside:

swift
Copy code
scanner/data/scans/<scan_name>/
Example:

swift
Copy code
scanner/data/scans/PersonSpinning/
    frame_0001.jpg
    frame_0002.jpg
    ...
🚀 8. Run the Full Pipeline (SAM2 + ROMP)
Use this exact command:

cmd
Copy code
python -m src.main PersonTest data/scans/PersonSpinning aruco 175 --seg-backend sam2 --output-dir data/outputs
Meaning of parameters:

Argument	Meaning
PersonTest	scan ID / output prefix
data/scans/PersonSpinning	folder containing your 150+ rotation photos
aruco	scale mode (uses user height + markers)
175	user height in cm
--seg-backend sam2	use SAM2 (high accuracy segmentation)
--output-dir data/outputs	all outputs saved here

📤 9. Output Files Produced
Inside:

bash
Copy code
scanner/data/outputs/
You will get:

<scan_id>_mesh.obj → ROMP body mesh

<scan_id>_results.json → All diagnostics & measurements

image_debug/ → resized input frames

seg_debug_sam2/ → SAM2 masks & overlays

views_debug/ → selected multi-view images

scale_debug/ → ArUco scaling data

🎉 Done!
Your full 3Drobe scanning pipeline is now working with:

✔ GPU acceleration
✔ SAM2 high-accuracy segmentation
✔ View selection
✔ ArUco scale estimation
✔ ROMP body mesh generation

You can now run any scan simply by calling:

cmd
Copy code
python -m src.main <scan_id> <images_dir> aruco <height_cm> --seg-backend sam2 --output-dir data/outputs