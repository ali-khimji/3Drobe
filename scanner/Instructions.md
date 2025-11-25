# 3Drobe Scanner – Setup & Usage Guide

This guide explains how to set up the Python virtual environment, install dependencies, and run the dummy pipeline test.

---

## 📂 1. Navigate to the Scanner Directory

Open CMD or PowerShell, then move into the `scanner` folder inside the 3Drobe repository:

```cmd
cd "path/to/project/3Drobe/scanner"
```

Replace `"path/to/project"` with the actual root of your cloned GitHub project.

---

## 🧹 2. (Optional) Remove Any Existing Virtual Environment

If a previous `.venv` folder exists, delete it to avoid conflicts:

```cmd
rmdir /s /q .venv
```

---

## 🛠️ 3. Create a New Virtual Environment

```cmd
python -m venv .venv
```

---

## ▶️ 4. Activate the Virtual Environment

### **Windows CMD**
```cmd
.venv\Scripts\activate.bat
```

### **PowerShell**
```powershell
.venv\Scripts\Activate.ps1
```

When activated, your terminal should show:

```
(.venv) C:\path\to\project\3Drobe\scanner>
```

---

## 📦 5. Install Dependencies

```cmd
pip install -r requirements.txt
```

---

## 🧪 6. Create the Test Input Folder (If Not Already Created)

```cmd
mkdir data\scans\test_scan
```

Place at least **one test image** inside:

```
data/scans/test_scan/
    example.jpg
```

---

## 🚀 7. Run the Dummy Pipeline Test

```cmd
python -m src.main --scan-id test_scan_001 --images-dir data/scans/test_scan --scale-type aruco --output-dir data/outputs
```

If everything is working, you will see:

```
[main] Starting scanner main()...
[main] Parsed args: ...
[main] Running dummy pipeline...
[dummy_pipeline] Processing scan_id = test_scan_001
[dummy_pipeline] Saving mesh to: data/outputs/test_scan_001_mesh.obj
[dummy_pipeline] Saving measurements to: data/outputs/test_scan_001_measurements.json
```

Output files will appear in:

```
data/outputs/
    test_scan_001_mesh.obj
    test_scan_001_measurements.json
```

---

## 🎉 Done!

The environment is ready and the scanner pipeline is confirmed working.
