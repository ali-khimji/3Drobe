from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Literal
import json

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
    # If SAM2 or its deps are not installed, we silently fall back to GrabCut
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
    # choose which segmentation backend to use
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

    # For now scale estimation still uses all masks.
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
        print(
            "[pipeline] Scale estimation skipped "
            "(no user height or unsupported scale type)"
        )

    # 5) Prepare output directory
    output_dir = Path(config.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    mesh_path = output_dir / f"{config.scan_id}_mesh.obj"
    measurements_path = output_dir / f"{config.scan_id}_results.json"

    # Placeholder mesh
    mesh_path.write_text("# placeholder mesh; real SMPL mesh will be saved here\n")

    # 6) Diagnostics JSON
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
        "view_selection": {
            "selected_indices": view_sel.selected_indices,
            "num_selected": len(view_sel.selected_indices),
        },
        "notes": (
            "Front half of pipeline (loading, segmentation, quality, "
            "view selection, scale diagnostics) completed. "
            "Body model fitting and real 3D measurements not yet integrated."
        ),
    }

    measurements_path.write_text(json.dumps(result_json, indent=2))

    print(f"[pipeline] Wrote mesh placeholder to: {mesh_path}")
    print(f"[pipeline] Wrote diagnostics to: {measurements_path}")

    return ScanResult(
        scan_id=config.scan_id,
        status=result_status,
        mesh_path=mesh_path,
        measurements_path=measurements_path,
        message=result_message,
    )
