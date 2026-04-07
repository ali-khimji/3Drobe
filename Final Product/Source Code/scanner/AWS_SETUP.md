# AWS Scanner Setup (Ubuntu + NVIDIA GPU)

This guide installs and runs the scanner on an AWS GPU instance using Docker.

## 1) Launch AWS Instance

Recommended:
- Ubuntu 22.04/24.04
- NVIDIA GPU instance (for example `g5.xlarge` or better)
- Enough disk for model/data downloads

## 2) Install NVIDIA Driver + Docker + NVIDIA Container Toolkit

Run on the instance:

```bash
sudo apt-get update
sudo apt-get install -y ca-certificates curl gnupg lsb-release

# Docker
curl -fsSL https://download.docker.com/linux/ubuntu/gpg | sudo gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | sudo tee /etc/apt/sources.list.d/docker.list > /dev/null
sudo apt-get update
sudo apt-get install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin
sudo usermod -aG docker $USER
```

Re-login after group change.

Install NVIDIA driver/runtime using AWS recommended path for your AMI, then verify:

```bash
nvidia-smi
docker run --rm --gpus all nvidia/cuda:12.2.0-base-ubuntu22.04 nvidia-smi
```

## 3) Clone Repo and Enter Scanner

```bash
git clone <your-repo-url>
cd 3Drobe/src/prototypes/scanner
```

## 4) Prepare ROMP + SMPL Model Folder

```bash
mkdir -p .romp/smpl_model_data
```

### Option A: Copy SMPL files from repo (if present)

```bash
cp data/models/smpl/SMPL_NEUTRAL.pkl .romp/smpl_model_data/SMPL_NEUTRAL.pkl
cp data/models/smpl/SMPL_MALE.pkl .romp/smpl_model_data/SMPL_MALE.pkl
cp data/models/smpl/SMPL_FEMALE.pkl .romp/smpl_model_data/SMPL_FEMALE.pkl
```

### Option B: Download SMPL files manually

Download from:
- https://smpl.is.tue.mpg.de/

Place files with exact names:
- `SMPL_NEUTRAL.pkl`
- `SMPL_MALE.pkl`
- `SMPL_FEMALE.pkl`

into:
- `.romp/smpl_model_data`

Verify:

```bash
ls -lah .romp/smpl_model_data
```

## 5) Build Scanner Image

```bash
docker compose -f docker-compose.aws.yml --progress=plain build
```

## 6) Verify Container Sees SMPL Files

```bash
docker compose -f docker-compose.aws.yml run --rm scanner ls -lah /root/.romp/smpl_model_data
```

## 7) Prepare SMPL For ROMP

```bash
docker compose -f docker-compose.aws.yml run --rm scanner romp.prepare_smpl -source_dir /root/.romp/smpl_model_data
```

This generates packed model files (for example `SMPL_NEUTRAL.pth`, `SMPLA_NEUTRAL.pth`) under `/root/.romp` (host `.romp`).

## 8) Run Pipeline

```bash
docker compose -f docker-compose.aws.yml run --rm scanner python -m src.main PersonTest data/scans/PersonSpinning aruco 172.7 --seg-backend sam2 --output-dir data/outputs
```

## 9) Expected Outputs

- `data/outputs/PersonTest_mesh.obj`
- `data/outputs/PersonTest_mesh_normalized.obj`
- `data/outputs/PersonTest_results.json`

## Troubleshooting

### `No module named romp.prepare_smpl`
Use CLI command `romp.prepare_smpl ...`, not `python -m romp.prepare_smpl`.

### `FileNotFoundError ... SMPL_NEUTRAL.pkl`
Your `.romp/smpl_model_data` folder is missing files or names are incorrect.

### `Invalid device string: 'cuda:True'`
Use latest code in this repo (`body_model_fitting.py` now maps ROMP GPU setting to int id).

### `No verts/faces found`
Use latest code in this repo (fallback faces now loaded from prepared SMPL assets).


## 10) Clothing Calibration Next Step
After base setup is complete, run the controlled rescan plan in MEASUREMENT_CALIBRATION_PLAN.md (compression/briefs vs clothed/baggy) and compute correction deltas by clothing mode.

