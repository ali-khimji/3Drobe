# Scanner Docker Quick Start

## Local Windows (PowerShell)

```powershell
cd "C:\Users\Ali Alibhai\Documents\GitHub\3Drobe\src\prototypes\scanner"

docker compose --progress=plain build

New-Item -ItemType Directory -Path .romp\smpl_model_data -Force | Out-Null
Copy-Item data\models\smpl\SMPL_NEUTRAL.pkl .romp\smpl_model_data\SMPL_NEUTRAL.pkl -Force
Copy-Item data\models\smpl\SMPL_MALE.pkl .romp\smpl_model_data\SMPL_MALE.pkl -Force
Copy-Item data\models\smpl\SMPL_FEMALE.pkl .romp\smpl_model_data\SMPL_FEMALE.pkl -Force

docker compose run --rm scanner romp.prepare_smpl -source_dir /root/.romp/smpl_model_data

docker compose run --rm scanner python -m src.main PersonTest data/scans/PersonSpinning aruco 172.7 --seg-backend sam2 --output-dir data/outputs
```

## Render Mesh Preview PNG

```powershell
docker compose run --rm scanner python src/scripts/view_mesh.py --mesh data/outputs/PersonTest_mesh_normalized.obj --save data/outputs/mesh_preview.png --no-show
```

## AWS/Linux

Use:
- `AWS_SETUP.md`

## Clothing Calibration (Planned)

Use two scans for the same person:
- compression/briefs baseline
- clothed/baggy session

Then compare error and calibrate by clothing mode.
See:
- `MEASUREMENT_CALIBRATION_PLAN.md`
