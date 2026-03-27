from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Literal
import json

from .body_model_fitting import fit_body_model_romp, RompConfig
from .mesh_normalization import normalize_mesh_to_height, MeshNormalizationResult
from .mesh_measurements import (
    measure_body_circumferences_from_mesh,
    MeshMeasurementsResult,
)
from .smpl_landmark_measurements import (
    compute_tailor_measurements_from_mesh_and_joints,
    TailorMeasurementsResult,
)
from .validators import validate_mesh_outputs, ValidationResult

from .image_loader import load_images_from_dir
from .segmentation import segment_persons
from .scan_quality import evaluate_scan_quality, ScanQualityMetrics
from .scale_detection import (
    estimate_scale_with_markers_and_user_height,
    ScaleEstimationResult,
)
from .view_selection import select_views, ViewSelectionResult

# Optional SAM2 backend
try:
    from .segmentation_sam2 import segment_persons_sam2, Sam2Config  # type: ignore
    _HAS_SAM2 = True
except ImportError:
    _HAS_SAM2 = False


ScaleType = Literal["aruco"]
SegBackend = Literal["grabcut", "sam2"]


@dataclass
class ScanConfig:
    scan_id: str
    images_dir: Path
    scale_type: ScaleType
    output_dir: Path
    user_height_cm: float
    seg_backend: SegBackend = "grabcut"  # "grabcut" or "sam2"


@dataclass
class ScanResult:
    scan_id: str
    status: str
    mesh_path: Path
    measurements_path: Path
    message: str


def _validation_rank(status: str) -> int:
    return {"pass": 0, "warn": 1, "fail": 2}.get(status, 3)



def _view_selection_params(quality: ScanQualityMetrics) -> tuple[int, float]:
    if quality.grade == "good":
        return 16, 1.25
    if quality.grade == "warn":
        return 12, 1.5
    return 8, 1.75


def run_full_pipeline(config: ScanConfig) -> ScanResult:
    print(f"[pipeline] Starting full pipeline for scan {config.scan_id}")
    print(f"[pipeline] Images dir: {config.images_dir}")
    print(f"[pipeline] Scale type: {config.scale_type}")
    print(f"[pipeline] User height (cm): {config.user_height_cm}")
    print(f"[pipeline] Segmentation backend: {config.seg_backend}")

    # 1) Load images (RGB, resized)
    images = load_images_from_dir(
        config.images_dir,
        max_side=800,
        debug_dir=config.output_dir / "image_debug",
        debug_stride=20,
    )
    print(f"[pipeline] Loaded {len(images)} images")

    # 2) Segmentation (choose backend)
    if config.seg_backend == "sam2":
        if not _HAS_SAM2:
            print("[pipeline] SAM2 backend requested but not available; falling back to GrabCut")
            seg_results = segment_persons(
                images,
                debug_dir=config.output_dir / "seg_debug",
                debug_stride=10,
            )
        else:
            print("[pipeline] Using SAM2 segmentation backend")
            seg_results = segment_persons_sam2(
                images,
                debug_dir=config.output_dir / "seg_debug_sam2",
                debug_stride=10,
                sam2_config=Sam2Config(model_id="facebook/sam2-hiera-small", use_gpu=True),
            )
    else:
        print("[pipeline] Using GrabCut segmentation backend")
        seg_results = segment_persons(
            images,
            debug_dir=config.output_dir / "seg_debug",
            debug_stride=10,
        )

    print(f"[pipeline] Segmentation complete for {len(seg_results)} frames")

    num_with_bbox = sum(1 for s in seg_results if s.bbox is not None)
    masks = [s.mask for s in seg_results]

    # 3) Scan quality
    quality: ScanQualityMetrics = evaluate_scan_quality(seg_results)
    print(f"[pipeline] Scan quality grade: {quality.grade}")
    for note in quality.notes:
        print(f"[pipeline]   - {note}")

    # 4) View selection (choose subset for body model fitting)
    target_num_views, min_view_score = _view_selection_params(quality)
    print(
        "[pipeline] View selection target: "
        f"{target_num_views} frames (min_score={min_view_score:.2f})"
    )
    view_sel: ViewSelectionResult = select_views(
        seg_results,
        num_views=target_num_views,
        min_score=min_view_score,
        debug_dir=config.output_dir / "views_debug",
    )
    print(
        f"[pipeline] Selected {len(view_sel.selected_indices)} views "
        f"out of {len(seg_results)} frames"
    )
    print(f"[pipeline] Selected frame indices: {view_sel.selected_indices}")

    # 5) Scale estimation
    scale_est: ScaleEstimationResult | None = None
    if config.scale_type == "aruco" and config.user_height_cm > 0:
        try:
            scale_est = estimate_scale_with_markers_and_user_height(
                images=images,
                masks=masks,
                marker_size_mm=100.0,
                user_height_cm=config.user_height_cm,
                debug_dir=config.output_dir / "scale_debug",
            )
            print(
                "[pipeline] Scale estimation:"
                f" user_height_mm={scale_est.user_height_mm:.1f},"
                f" marker_height_mm_mean={scale_est.marker_height_mm_mean:.1f},"
                f" marker_height_mm_std={scale_est.marker_height_mm_std:.1f},"
                f" mm_per_pixel_floor_mean={scale_est.mm_per_pixel_floor_mean:.5f},"
                f" used_frames={scale_est.used_frames}"
            )
        except Exception as e:
            print(f"[pipeline] WARNING: scale estimation failed: {e}")
    else:
        print("[pipeline] Scale estimation skipped (no user height or unsupported scale type)")

    # 6) Prepare output directory
    output_dir = Path(config.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    mesh_path = output_dir / f"{config.scan_id}_mesh.obj"
    normalized_mesh_path = output_dir / f"{config.scan_id}_mesh_normalized.obj"
    measurement_mesh_path = output_dir / f"{config.scan_id}_measurement_mesh_apose.obj"
    measurement_mesh_normalized_path = (
        output_dir / f"{config.scan_id}_measurement_mesh_apose_normalized.obj"
    )
    measurements_path = output_dir / f"{config.scan_id}_results.json"

    # 6.5) Body model fitting (ROMP)
    selected_images = [images[i] for i in view_sel.selected_indices]
    fit_result = fit_body_model_romp(
        images=selected_images,
        output_mesh_path=mesh_path,
        measurement_mesh_path=measurement_mesh_path,
        config=RompConfig(use_gpu=True),

    )

    if fit_result.status != "success" or fit_result.mesh_path is None:
        mesh_path.write_text("# placeholder mesh; body model fitting failed\n")
        print("[pipeline] WARNING: body model fitting failed")
        for w in fit_result.warnings:
            print(f"[pipeline]   - {w}")
    else:
        print(f"[pipeline] Wrote ROMP mesh to: {fit_result.mesh_path}")

    # 6.6) Mesh normalization to user height (mm)
    #       Use marker-based scale when available, otherwise fall back
    #       to the user-reported height so measurements are still produced.
    mesh_norm_result: MeshNormalizationResult | None = None
    measurement_mesh_norm_result: MeshNormalizationResult | None = None
    target_height_mm: float | None = None
    if scale_est is not None:
        target_height_mm = scale_est.user_height_mm
    elif config.user_height_cm > 0:
        target_height_mm = config.user_height_cm * 10.0
        print(
            f"[pipeline] Using user-reported height for normalization: "
            f"{target_height_mm:.1f} mm (ArUco markers not detected)"
        )

    if (
        fit_result.status == "success"
        and fit_result.mesh_path is not None
        and target_height_mm is not None
        and mesh_path.exists()
    ):
        mesh_norm_result = normalize_mesh_to_height(
            input_obj_path=mesh_path,
            output_obj_path=normalized_mesh_path,
            target_height_mm=target_height_mm,
        )

        if mesh_norm_result.status == "success" and mesh_norm_result.normalized_mesh_path is not None:
            print(f"[pipeline] Wrote normalized mesh to: {normalized_mesh_path}")
        else:
            print("[pipeline] WARNING: mesh normalization failed")
            for w in (mesh_norm_result.warnings if mesh_norm_result else []):
                print(f"[pipeline]   - {w}")
    else:
        print("[pipeline] Mesh normalization skipped (fit or scale missing)")

    measurement_mesh_fit_path = fit_result.extra.get("measurement_mesh_path")
    if (
        isinstance(measurement_mesh_fit_path, str)
        and target_height_mm is not None
        and Path(measurement_mesh_fit_path).exists()
    ):
        measurement_mesh_norm_result = normalize_mesh_to_height(
            input_obj_path=Path(measurement_mesh_fit_path),
            output_obj_path=measurement_mesh_normalized_path,
            target_height_mm=target_height_mm,
        )
        if (
            measurement_mesh_norm_result.status == "success"
            and measurement_mesh_norm_result.normalized_mesh_path is not None
        ):
            print(
                "[pipeline] Wrote canonical measurement mesh to: "
                f"{measurement_mesh_normalized_path}"
            )
        else:
            print("[pipeline] WARNING: canonical measurement mesh normalization failed")
            for w in (measurement_mesh_norm_result.warnings if measurement_mesh_norm_result else []):
                print(f"[pipeline]   - {w}")

    final_mesh_path = (
        normalized_mesh_path
        if (mesh_norm_result is not None and mesh_norm_result.status == "success")
        else mesh_path
    )

    # 6.7) Mesh measurements (only if we have a normalized mesh)
    mesh_meas_result: MeshMeasurementsResult | None = None
    mesh_pose = fit_result.extra.get("mesh_pose")
    if (
        final_mesh_path.exists()
        and final_mesh_path == normalized_mesh_path
        and mesh_pose != "romp"
    ):
        mesh_meas_result = measure_body_circumferences_from_mesh(
            obj_path=final_mesh_path,
            debug_dir=output_dir / "mesh_meas_debug",
        )

        if mesh_meas_result.status != "success":
            print("[pipeline] WARNING: mesh measurements failed")
            for w in mesh_meas_result.warnings:
                print(f"[pipeline]   - {w}")
        else:
            mm = mesh_meas_result.measurements_mm or {}
            print(
                "[pipeline] Mesh measurements (mm): "
                f"chest={mm.get('chest_circumference_mm')}, "
                f"waist={mm.get('waist_circumference_mm')}, "
                f"hips={mm.get('hips_circumference_mm')}"
            )
    elif mesh_pose == "romp":
        print(
            "[pipeline] Mesh measurements skipped for ROMP pose "
            "(whole-mesh torso slices are unreliable on a posed body)"
        )
    else:
        print("[pipeline] Mesh measurements skipped (no normalized mesh available)")

    # 6.75) Tailor measurements (expanded set)
    tailor_meas_result: TailorMeasurementsResult | None = None
    tailor_measurement_candidates = []
    selected_tailor_source: str | None = None
    selected_validation_norm_extra = None

    def add_tailor_candidate(
        source: str,
        mesh_candidate_path: Path,
        joints_xyz: object,
        scale_factor: object,
        norm_extra: object,
        debug_dir: Path,
    ) -> None:
        if not mesh_candidate_path.exists():
            return

        try:
            candidate_result = compute_tailor_measurements_from_mesh_and_joints(
                normalized_obj_path=mesh_candidate_path,
                romp_joints_xyz=joints_xyz,
                scale_factor_mesh_units_to_mm=scale_factor,
                debug_dir=debug_dir,
            )
        except Exception as e:
            candidate_result = TailorMeasurementsResult(
                status="failed",
                warnings=[f"{source} measurement failed: {e}"],
                extra={"measurement_source": source},
                measurements_mm=None,
            )

        candidate_result.extra["measurement_source"] = source

        if (
            candidate_result.status == "success"
            and candidate_result.measurements_mm is not None
            and target_height_mm is not None
        ):
            candidate_validation = validate_mesh_outputs(
                user_height_mm=target_height_mm,
                mesh_normalization_extra=(
                    norm_extra if isinstance(norm_extra, dict) else None
                ),
                mesh_measurements_mm=None,
                tailor_measurements_mm=candidate_result.measurements_mm,
            )
        else:
            candidate_validation = ValidationResult(
                status="fail",
                warnings=list(candidate_result.warnings) or [
                    f"{source} candidate did not produce measurements"
                ],
                extra={"measurement_source": source},
            )

        tailor_measurement_candidates.append(
            {
                "source": source,
                "result": candidate_result,
                "validation": candidate_validation,
                "norm_extra": norm_extra,
                "mesh_path": str(mesh_candidate_path),
            }
        )

    if final_mesh_path.exists() and final_mesh_path == normalized_mesh_path:
        scale_factor = None if mesh_norm_result is None else mesh_norm_result.extra.get("scale_factor")
        add_tailor_candidate(
            "romp_pose",
            final_mesh_path,
            fit_result.extra.get("romp_joints_xyz"),
            scale_factor,
            None if mesh_norm_result is None else mesh_norm_result.extra,
            output_dir / "tailor_meas_debug_romp",
        )

    if (
        measurement_mesh_norm_result is not None
        and measurement_mesh_norm_result.status == "success"
        and measurement_mesh_normalized_path.exists()
    ):
        add_tailor_candidate(
            "canonical_apose",
            measurement_mesh_normalized_path,
            fit_result.extra.get("measurement_joints_xyz"),
            measurement_mesh_norm_result.extra.get("scale_factor"),
            measurement_mesh_norm_result.extra,
            output_dir / "tailor_meas_debug_canonical",
        )

    if tailor_measurement_candidates:
        def _candidate_rank(candidate: dict[str, object]) -> tuple[int, int, int, int]:
            result = candidate["result"]
            candidate_validation = candidate["validation"]
            source = candidate["source"]

            result_status = getattr(result, "status", "failed")
            validation_status = getattr(candidate_validation, "status", "fail")
            validation_warnings = getattr(candidate_validation, "warnings", [])

            # Industry-standard measurement flow is: fit pose from the scan,
            # but measure on a canonical body. Use ROMP pose only as fallback
            # when the canonical candidate is not usable.
            canonical_preferred = (
                source == "canonical_apose"
                and result_status == "success"
                and validation_status != "fail"
            )

            return (
                0 if result_status == "success" else 1,
                0 if canonical_preferred else 1,
                _validation_rank(validation_status),
                len(validation_warnings),
            )

        chosen_candidate = min(
            tailor_measurement_candidates,
            key=_candidate_rank,
        )

        tailor_meas_result = chosen_candidate["result"]  # type: ignore[assignment]
        selected_tailor_source = str(chosen_candidate["source"])
        selected_validation_norm_extra = chosen_candidate["norm_extra"]
        tailor_meas_result.extra["measurement_source"] = selected_tailor_source
        tailor_meas_result.extra["measurement_selection_policy"] = (
            "prefer_canonical_apose_when_usable"
        )

        print(
            "[pipeline] Selected tailor measurement candidate: "
            f"{selected_tailor_source}"
        )
        for candidate in tailor_measurement_candidates:
            source = candidate["source"]
            result = candidate["result"]
            candidate_validation = candidate["validation"]
            print(
                "[pipeline]   candidate="
                f"{source} result={result.status} validation={candidate_validation.status}"
            )

        if tailor_meas_result.status != "success":
            print("[pipeline] WARNING: tailor measurements failed")
            for w in tailor_meas_result.warnings:
                print(f"[pipeline]   - {w}")
        else:
            tmm = tailor_meas_result.measurements_mm or {}
            print(
                "[pipeline] Tailor measurements (mm): "
                f"shoulder={tmm.get('shoulder_width_mm')}, "
                f"sleeve={tmm.get('sleeve_length_mm')}, "
                f"chest={tmm.get('chest_circumference_mm')}, "
                f"waist={tmm.get('waist_circumference_mm')}, "
                f"hips={tmm.get('hips_circumference_mm')}"
            )
    else:
        print("[pipeline] Tailor measurements skipped (no normalized mesh available)")

    # 6.8) Validation (scale + measurement sanity)
    validation: ValidationResult | None = None
    if target_height_mm is not None:
        validation_norm_extra = (
            selected_validation_norm_extra
            if isinstance(selected_validation_norm_extra, dict)
            else (None if mesh_norm_result is None else mesh_norm_result.extra)
        )
        validation = validate_mesh_outputs(
            user_height_mm=target_height_mm,
            mesh_normalization_extra=validation_norm_extra,
            mesh_measurements_mm=(None if mesh_meas_result is None else mesh_meas_result.measurements_mm),
            tailor_measurements_mm=(
                None if tailor_meas_result is None else tailor_meas_result.measurements_mm
            ),
        )
        print(f"[pipeline] Validation status: {validation.status}")
        for w in validation.warnings:
            print(f"[pipeline]   - {w}")

    # 7) Diagnostics JSON
    if scale_est is not None:
        scale_dict = {
            "user_height_mm": scale_est.user_height_mm,
            "marker_height_mm_mean": scale_est.marker_height_mm_mean,
            "marker_height_mm_std": scale_est.marker_height_mm_std,
            "mm_per_pixel_floor_mean": scale_est.mm_per_pixel_floor_mean,
            "used_frames": scale_est.used_frames,
        }
    else:
        scale_dict = None

    result_status = "success" if quality.is_acceptable() else "warn_quality"
    result_message = (
        "Pipeline completed; scan looks usable"
        if quality.is_acceptable()
        else "Pipeline completed; scan quality issues detected"
    )

    mesh_meas_block = None
    if mesh_meas_result is not None:
        mm = mesh_meas_result.measurements_mm
        cm = None if mm is None else {k.replace("_mm", "_cm"): (v / 10.0) for k, v in mm.items()}
        mesh_meas_block = {
            "status": mesh_meas_result.status,
            "warnings": mesh_meas_result.warnings,
            "extra": mesh_meas_result.extra,
            "measurements_mm": mm,
            "measurements_cm": cm,
        }

    measurement_mesh_norm_block = None
    if measurement_mesh_norm_result is not None:
        measurement_mesh_norm_block = {
            "status": measurement_mesh_norm_result.status,
            "warnings": measurement_mesh_norm_result.warnings,
            "extra": measurement_mesh_norm_result.extra,
            "normalized_mesh_path": str(measurement_mesh_normalized_path),
        }

    tailor_candidate_blocks = []
    for candidate in tailor_measurement_candidates:
        result = candidate["result"]
        validation_candidate = candidate["validation"]
        mm = result.measurements_mm
        cm = None if mm is None else {k.replace("_mm", "_cm"): (v / 10.0) for k, v in mm.items()}
        tailor_candidate_blocks.append(
            {
                "source": candidate["source"],
                "mesh_path": candidate["mesh_path"],
                "status": result.status,
                "warnings": result.warnings,
                "extra": result.extra,
                "measurements_mm": mm,
                "measurements_cm": cm,
                "validation": {
                    "status": validation_candidate.status,
                    "warnings": validation_candidate.warnings,
                    "extra": validation_candidate.extra,
                },
            }
        )

    validation_block = None
    if validation is not None:
        validation_block = {
            "status": validation.status,
            "warnings": validation.warnings,
            "extra": validation.extra,
        }

    tailor_meas_block = None
    if tailor_meas_result is not None:
        tmm = tailor_meas_result.measurements_mm
        tcm = None if tmm is None else {k.replace("_mm", "_cm"): (v / 10.0) for k, v in tmm.items()}
        tailor_meas_block = {
            "status": tailor_meas_result.status,
            "warnings": tailor_meas_result.warnings,
            "extra": tailor_meas_result.extra,
            "measurements_mm": tmm,
            "measurements_cm": tcm,
        }

    requested_meas = None
    if tailor_meas_result is not None and tailor_meas_result.measurements_mm is not None:
        t = tailor_meas_result.measurements_mm
        requested_meas = {
            "height_mm": t.get("height_mm"),
            "jacket_length_mm": t.get("jacket_length_mm"),
            "sleeve_length_mm": t.get("sleeve_length_mm"),
            "arm_length_mm": t.get("arm_length_mm"),
            "shoulder_mm": t.get("shoulder_width_mm"),
            "collar_mm": t.get("collar_circumference_mm"),
            "chest_mm": t.get("chest_circumference_mm"),
            "stomach_mm": t.get("stomach_circumference_mm"),
            "waist_mm": t.get("waist_circumference_mm"),
            "hips_mm": t.get("hips_circumference_mm"),
            "trouser_length_mm": t.get("trouser_length_mm"),
            "inseam_length_mm": t.get("inseam_length_mm"),
            "fork_mm": t.get("fork_mm"),
            "thigh_mm": t.get("thigh_circumference_mm"),
            "knee_mm": t.get("knee_circumference_mm"),
            "trouser_bottom_mm": t.get("trouser_bottom_circumference_mm"),
        }

    result_json = {
        "scan_id": config.scan_id,
        "status": result_status,
        "scale_type": config.scale_type,
        "user_height_cm": config.user_height_cm,
        "seg_backend": config.seg_backend,
        "num_frames": len(images),
        "segmented_frames": len(seg_results),
        "frames_with_bbox": num_with_bbox,
        "scan_quality": {
            "grade": quality.grade,
            "notes": quality.notes,
            "num_frames": quality.num_frames,
            "num_with_bbox": quality.num_with_bbox,
            "frac_with_bbox": quality.frac_with_bbox,
            "mean_mask_coverage": quality.mean_mask_coverage,
            "std_mask_coverage": quality.std_mask_coverage,
            "mean_bbox_area_frac": quality.mean_bbox_area_frac,
            "min_bbox_area_frac": quality.min_bbox_area_frac,
            "max_bbox_area_frac": quality.max_bbox_area_frac,
            "num_masks_touching_edges": quality.num_masks_touching_edges,
            "frac_masks_touching_edges": quality.frac_masks_touching_edges,
        },
        "scale_estimation": scale_dict,
        "body_model_fit": {
            "status": fit_result.status,
            "warnings": fit_result.warnings,
            "extra": fit_result.extra,
        },
        "mesh_normalization": (
            None if mesh_norm_result is None else {
                "status": mesh_norm_result.status,
                "warnings": mesh_norm_result.warnings,
                "extra": mesh_norm_result.extra,
                "normalized_mesh_path": str(normalized_mesh_path),
            }
        ),
        "measurement_mesh_normalization": measurement_mesh_norm_block,
        "mesh_path": str(final_mesh_path),
        "mesh_measurements": mesh_meas_block,
        "tailor_measurements": tailor_meas_block,
        "tailor_measurement_candidates": tailor_candidate_blocks,
        "selected_tailor_measurement_source": selected_tailor_source,
        "requested_measurements_mm": requested_meas,
        "validation": validation_block,
        "view_selection": {
            "selected_indices": view_sel.selected_indices,
            "num_selected": len(view_sel.selected_indices),
        },
        "notes": (
            "Pipeline completed through segmentation, scan quality, view selection, "
            "scale estimation, body model fitting, mesh normalization, and v1 mesh measurements."
        ),
    }

    measurements_path.write_text(json.dumps(result_json, indent=2))

    print(f"[pipeline] Final mesh path: {final_mesh_path}")
    print(f"[pipeline] Wrote diagnostics to: {measurements_path}")

    return ScanResult(
        scan_id=config.scan_id,
        status=result_status,
        mesh_path=final_mesh_path,
        measurements_path=measurements_path,
        message=result_message,
    )
