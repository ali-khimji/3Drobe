# 3Drobe Scanner Plan (Docker-Aligned)

## Status

Completed:
- Docker + GPU scanner runtime works.
- SAM2 segmentation works.
- ROMP body fitting works in current container.
- Mesh normalization works.
- Expanded measurement output present in JSON.
- Measurement robustness improved with adaptive + localized slices.

Still inaccurate in some measures:
- collar
- jacket length
- shoulder width
- sleeve length

## Immediate Next Track: Clothing-Aware Calibration

Objective:
- Quantify and correct measurement drift caused by clothing.

### Data Collection Plan

Use same sample person with two controlled scans:
1. `compression/briefs` (body-near baseline)
2. `clothed` (normal outfit, optionally baggy)

Capture controls:
- same camera distance/height
- same rotation behavior
- same lighting/background
- same processing config

Ground truth:
- tape measurements in mm for required metrics

### Analysis Plan

For each metric:
- compute error vs ground truth for compression scan
- compute error vs ground truth for clothed scan
- compute clothing delta = clothed_pred - compression_pred

Track by metric:
- MAE
- signed bias
- variance

### Productization Plan

Add CLI/user input:
- `--clothing-mode compression`
- `--clothing-mode fitted`
- `--clothing-mode baggy`

Correction layer:
- start with per-metric additive offsets by clothing mode
- then move to scale-aware correction model if enough data

Output JSON additions:
- selected clothing mode
- correction applied yes/no
- correction values per metric
- pre/post corrected measurement values

## Milestones

- [x] End-to-end scan pipeline in Docker
- [x] ROMP + SMPL setup stabilized
- [x] Expanded measurement fields exported
- [ ] Controlled rescan pair collected (compression vs clothed)
- [ ] Clothing-bias table computed
- [ ] Clothing-mode correction applied in pipeline
- [ ] Accuracy regression report produced
