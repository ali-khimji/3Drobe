# Measurement Calibration Plan (Compression vs Clothing)

This plan defines how to calibrate scanner measurements for clothing effects.

## Goal

Reduce measurement error on clothed scans while preserving baseline accuracy.

## Required Metrics

- jacket length
- shoulder
- sleeve length
- chest
- stomach
- waist
- hips
- collar
- trouser length
- inseam length
- fork
- thigh
- knee
- trouser bottom
- height

## Experiment Design

For the same person:

Session A (baseline):
- compression top + briefs

Session B (clothed):
- normal outfit (record fit category: fitted or baggy)

For both sessions:
- same camera setup
- same environment
- same scan protocol
- same processing settings

Collect manual ground truth in mm.

## Evaluation Table

For each metric and session:
- predicted_mm
- actual_mm
- error_mm
- error_pct

Then compute clothing delta:
- clothed_pred_mm - compression_pred_mm

## Correction Strategy

Phase 1:
- fixed additive offsets per metric per clothing mode

Phase 2:
- offsets scaled by body size proxies (chest/hip/height)

## Pipeline Integration (Planned)

Add parameter:
- `--clothing-mode` with values: `compression`, `fitted`, `baggy`

At runtime:
- run raw measurement
- apply mode-specific correction if enabled
- persist raw + corrected values to JSON

## Acceptance Criteria

- MAE improvement on clothed scans vs current baseline
- no degradation beyond tolerance on compression scans
- plausibility checks pass for all corrected outputs
