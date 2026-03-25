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
from .blender_suit_fitting import fit_suit_with_blender, BlenderSuitFitResult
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
    view_sel: ViewSelectionResult = select_views(
        seg_results,
        num_views=12,
        min_score=0.0,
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
    posed_mesh_path = output_dir / f"{config.scan_id}_mesh_posed.obj"
    normalized_mesh_path = output_dir / f"{config.scan_id}_mesh_normalized.obj"
    posed_normalized_mesh_path = output_dir / f"{config.scan_id}_mesh_posed_normalized.obj"
    fitted_suit_path = output_dir / f"{config.scan_id}_suit_fitted.glb"
    measurements_path = output_dir / f"{config.scan_id}_results.json"

    # 6.5) Body model fitting (ROMP)
    selected_images = [images[i] for i in view_sel.selected_indices]
    fit_result = fit_body_model_romp(
        images=selected_images,
        output_mesh_path=mesh_path,
        posed_mesh_path=posed_mesh_path,
        config=RompConfig(use_gpu=True),
    )

    if fit_result.status != "success" or fit_result.mesh_path is None:
        mesh_path.write_text("# placeholder mesh; body model fitting failed\n")
        print("[pipeline] WARNING: body model fitting failed")
        for w in fit_result.warnings:
            print(f"[pipeline]   - {w}")
    else:
        print(f"[pipeline] Wrote primary A-pose mesh to: {fit_result.mesh_path}")
        if posed_mesh_path.exists():
            print(f"[pipeline] Wrote posed debug mesh to: {posed_mesh_path}")

    # 6.6) Mesh normalization to user height (mm)
    #       Use marker-based scale when available, otherwise fall back
    #       to the user-reported height so measurements are still produced.
    mesh_norm_result: MeshNormalizationResult | None = None
    posed_mesh_norm_result: MeshNormalizationResult | None = None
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

    if (
        fit_result.status == "success"
        and target_height_mm is not None
        and posed_mesh_path.exists()
    ):
        posed_mesh_norm_result = normalize_mesh_to_height(
            input_obj_path=posed_mesh_path,
            output_obj_path=posed_normalized_mesh_path,
            target_height_mm=target_height_mm,
        )

        if (
            posed_mesh_norm_result.status == "success"
            and posed_mesh_norm_result.normalized_mesh_path is not None
        ):
            print(
                f"[pipeline] Wrote normalized posed mesh for measurements to: {posed_normalized_mesh_path}"
            )
        else:
            print("[pipeline] WARNING: posed mesh normalization failed")
            for w in (posed_mesh_norm_result.warnings if posed_mesh_norm_result else []):
                print(f"[pipeline]   - {w}")
    else:
        print("[pipeline] Posed mesh normalization skipped (fit, scale, or posed mesh missing)")

    final_mesh_path = (
        normalized_mesh_path
        if (mesh_norm_result is not None and mesh_norm_result.status == "success")
        else mesh_path
    )
    final_mesh_is_normalized = bool(
        mesh_norm_result is not None and mesh_norm_result.status == "success"
    )
    measurement_mesh_path = (
        posed_normalized_mesh_path
        if (posed_mesh_norm_result is not None and posed_mesh_norm_result.status == "success")
        else posed_mesh_path
    )
    measurement_mesh_is_normalized = bool(
        posed_mesh_norm_result is not None and posed_mesh_norm_result.status == "success"
    )

    # 6.7) Mesh measurements from the normalized posed mesh.
    mesh_meas_result: MeshMeasurementsResult | None = None
    if measurement_mesh_path.exists() and measurement_mesh_is_normalized:
        mesh_meas_result = measure_body_circumferences_from_mesh(
            obj_path=measurement_mesh_path,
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
    else:
        print("[pipeline] Mesh measurements skipped (no normalized posed mesh available)")

    # 6.75) Tailor measurements from the normalized posed mesh + posed joints.
    tailor_meas_result: TailorMeasurementsResult | None = None
    if measurement_mesh_path.exists() and measurement_mesh_is_normalized:
        try:
            romp_joints_xyz = fit_result.extra.get("romp_joints_xyz_posed")
            scale_factor = None
            if posed_mesh_norm_result is not None:
                scale_factor = posed_mesh_norm_result.extra.get("scale_factor")

            tailor_meas_result = compute_tailor_measurements_from_mesh_and_joints(
                normalized_obj_path=measurement_mesh_path,
                romp_joints_xyz=romp_joints_xyz,
                scale_factor_mesh_units_to_mm=scale_factor,
                debug_dir=output_dir / "tailor_meas_debug",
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
        except Exception as e:
            print(f"[pipeline] WARNING: tailor measurements failed: {e}")
    else:
        print("[pipeline] Tailor measurements skipped (no normalized posed mesh available)")

    # 6.8) Validation (scale + measurement sanity)
    validation: ValidationResult | None = None
    if target_height_mm is not None:
        validation = validate_mesh_outputs(
            user_height_mm=target_height_mm,
            mesh_normalization_extra=(None if mesh_norm_result is None else mesh_norm_result.extra),
            mesh_measurements_mm=(None if mesh_meas_result is None else mesh_meas_result.measurements_mm),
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

    # 6.9) Suit fitting from the final delivered body mesh.
    suit_fit_result: BlenderSuitFitResult | None = None
    if final_mesh_path.exists():
        suit_fit_result = fit_suit_with_blender(
            body_mesh_path=final_mesh_path,
            output_suit_path=fitted_suit_path,
        )
        if suit_fit_result.status == "success":
            print(f"[pipeline] Wrote fitted suit to: {fitted_suit_path}")
        else:
            print("[pipeline] WARNING: Blender suit fitting failed")
            for w in suit_fit_result.warnings:
                print(f"[pipeline]   - {w}")
    else:
        print("[pipeline] Blender suit fitting skipped (final mesh missing)")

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
        "measurement_mesh_normalization": (
            None if posed_mesh_norm_result is None else {
                "status": posed_mesh_norm_result.status,
                "warnings": posed_mesh_norm_result.warnings,
                "extra": posed_mesh_norm_result.extra,
                "normalized_mesh_path": str(posed_normalized_mesh_path),
            }
        ),
        "mesh_pose": fit_result.extra.get("mesh_pose"),
        "mesh_path": str(final_mesh_path),
        "posed_mesh_path": (str(posed_mesh_path) if posed_mesh_path.exists() else None),
        "measurement_mesh_path": (
            str(measurement_mesh_path) if measurement_mesh_path.exists() else None
        ),
        "measurement_mesh_pose": "posed",
        "fitted_suit_path": (
            str(suit_fit_result.fitted_suit_path)
            if suit_fit_result is not None and suit_fit_result.fitted_suit_path is not None
            else None
        ),
        "fit_meta": (None if suit_fit_result is None else suit_fit_result.fit_meta),
        "mesh_measurements": mesh_meas_block,
        "tailor_measurements": tailor_meas_block,
        "requested_measurements_mm": requested_meas,
        "validation": validation_block,
        "view_selection": {
            "selected_indices": view_sel.selected_indices,
            "num_selected": len(view_sel.selected_indices),
        },
        "notes": (
            "Pipeline completed through segmentation, scan quality, view selection, "
            "scale estimation, ROMP body fitting, A-pose mesh export for delivery, "
            "posed-mesh normalization for measurement, Blender suit fitting, and v1 mesh measurements."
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
