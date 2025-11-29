from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Literal

import json

from .image_loader import load_images_from_dir
from .scale_detection import estimate_aruco_scale, ScaleEstimate
from .segmentation import segment_persons


ScaleType = Literal["aruco", "credit_card", "ruler"]


@dataclass
class ScanConfig:
    scan_id: str
    images_dir: Path
    scale_type: ScaleType
    output_dir: Path


@dataclass
class ScanResult:
    scan_id: str
    status: str
    mesh_path: Path
    measurements_path: Path
    message: str


def run_dummy_pipeline(config: ScanConfig) -> ScanResult:
    print(f"[pipeline] Starting dummy pipeline for scan {config.scan_id}...")
    print(f"[pipeline] Images dir: {config.images_dir}")
    print(f"[pipeline] Scale type: {config.scale_type}")

    # 1) Load images
    images = load_images_from_dir(
        config.images_dir,
        max_side = 1200,
        debug_dir = config.output_dir / "image_debug",
        debug_stride = 20,
    )
    # images = load_images_from_dir(config.images_dir, max_side=None)

    print(f"[pipeline] Loaded {len(images)} images for this scan.")

    # 2) Estimate scale (only for ArUco right now)
    scale_est: ScaleEstimate | None = None
    if config.scale_type == "aruco":
        scale_est = estimate_aruco_scale(
            images,
            marker_length_mm=100.0,  # we printed 10cm marker
            debug_dir=None,
        )
    else:
        print(f"[pipeline] Scale type '{config.scale_type}' not implemented yet.")

    if scale_est is not None:
        # Depending on your ScaleEstimate, this can be pixels_per_mm or mean_pixels_per_mm
        px_per_mm = getattr(scale_est, "mean_pixels_per_mm", scale_est.pixels_per_mm)
        print(
            f"[pipeline] Estimated scale: {px_per_mm:.4f} "
            f"pixels/mm from image {scale_est.image_index}"
        )
    else:
        px_per_mm = None
        print("[pipeline] WARNING: No scale estimate available.")

    # 3) Person segmentation (new)
    seg_results = segment_persons(
        images,
        debug_dir = Path("data/outputs/test_scan_001/seg_debug"),
        debug_stride = 0,   # save 1 of every 20 frames
    )
    print(f"[pipeline] Segmentation complete for {len(seg_results)} frames.")

    # Simple segmentation stats (e.g., how many masks have a bbox)
    num_with_bbox = sum(1 for s in seg_results if s.bbox is not None)

    # 4) Dummy mesh + JSON output (same as before, but now includes seg + scale info)
    output_dir = Path(config.output_dir)
    output_dir.mkdir(parents=True, exist_ok=True)

    mesh_path = output_dir / f"{config.scan_id}_mesh.obj"
    measurements_path = output_dir / f"{config.scan_id}_measurements.json"

    # Dummy mesh file
    mesh_path.write_text("# dummy mesh data\n")

    # Dummy measurements JSON
    measurements = {
        "scan_id": config.scan_id,
        "status": "success",
        "scale_type": config.scale_type,
        "pixels_per_mm": px_per_mm,
        "num_frames": len(images),
        "segmented_frames": len(seg_results),
        "frames_with_bbox": num_with_bbox,
        "notes": "Dummy pipeline completed successfully (with image loading, scale, and segmentation).",
    }

    measurements_path.write_text(json.dumps(measurements, indent=2))

    print(f"[pipeline] Wrote dummy mesh to: {mesh_path}")
    print(f"[pipeline] Wrote measurements to: {measurements_path}")

    return ScanResult(
        scan_id=config.scan_id,
        status="success",
        mesh_path=mesh_path,
        measurements_path=measurements_path,
        message="Dummy pipeline completed successfully (with image loading, scale, and segmentation).",
    )
