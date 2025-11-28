from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

import cv2
import numpy as np

from .image_loader import LoadedImage


# --- Data model -------------------------------------------------------------

@dataclass
class ScaleEstimate:
    """Result of estimating scale from ArUco markers across multiple frames."""
    pixels_per_mm: float
    marker_length_mm: float
    image_index: int        # which image had the best marker
    marker_id: int
    corners: np.ndarray     # 4x2 corner coordinates (pixels)
    count_detections: int   # how many total frames had markers
    mean_pixels_per_mm: float
    std_pixels_per_mm: float


# --- Helper functions -------------------------------------------------------

def _compute_marker_side_length(corners: np.ndarray) -> float:
    """Compute average side length of a square marker from its 4 corners."""
    side_lengths = []
    for i in range(4):
        p1 = corners[i]
        p2 = corners[(i + 1) % 4]
        side_lengths.append(np.linalg.norm(p2 - p1))

    return float(np.mean(side_lengths))


# --- Main scale estimation ---------------------------------------------------

def estimate_aruco_scale(
    images: List[LoadedImage],
    marker_length_mm: float = 100.0,
    debug_dir: Optional[Path] = None,
) -> Optional[ScaleEstimate]:

    if debug_dir is not None:
        debug_dir = Path(debug_dir)
        debug_dir.mkdir(parents=True, exist_ok=True)

    print("[scale_detection] Multi-frame ArUco detection started...")

    dictionary = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_5X5_1000)
    parameters = cv2.aruco.DetectorParameters()

    detections = []   # store all detections across frames

    for idx, item in enumerate(images):
        img = item.image_rgb
        gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)

        corners, ids, _ = cv2.aruco.detectMarkers(
            gray,
            dictionary,
            parameters=parameters,
        )

        if ids is None or len(ids) == 0:
            continue

        # Take the first detected marker
        marker_corners = corners[0][0]   # shape (4,2)
        marker_id = int(ids[0][0])

        side_pixels = _compute_marker_side_length(marker_corners)
        px_per_mm = side_pixels / float(marker_length_mm)

        detections.append({
            "idx": idx,
            "marker_id": marker_id,
            "marker_corners": marker_corners,
            "side_pixels": side_pixels,
            "px_per_mm": px_per_mm,
        })

        print(
            f"[scale_detection] Frame {idx}: id={marker_id}, "
            f"side={side_pixels:.2f}, px_per_mm={px_per_mm:.4f}"
        )

        # Save debug overlay
        if debug_dir is not None:
            debug_img = img.copy()
            cv2.aruco.drawDetectedMarkers(
                debug_img,
                [marker_corners.reshape(1, 4, 2)],
                np.array([[marker_id]])
            )
            out_path = debug_dir / f"aruco_{idx:03d}.jpg"
            cv2.imwrite(str(out_path), cv2.cvtColor(debug_img, cv2.COLOR_RGB2BGR))

    # --- After scanning all frames -------------------------------------------------

    if len(detections) == 0:
        print("[scale_detection] No ArUco markers detected in ANY frame.")
        return None

    print(f"[scale_detection] Total frames with markers: {len(detections)}")

    # Best = marker with the largest side in pixels (closest / clearest)
    best = max(detections, key=lambda x: x["side_pixels"])

    px_values = [d["px_per_mm"] for d in detections]
    mean_px = float(np.mean(px_values))
    std_px = float(np.std(px_values))

    print(
        f"[scale_detection] BEST detection from image {best['idx']} "
        f"(marker {best['marker_id']}), px_per_mm={best['px_per_mm']:.4f}"
    )
    print(
        f"[scale_detection] Scale stats: mean={mean_px:.4f}, std={std_px:.4f}"
    )

    return ScaleEstimate(
        pixels_per_mm=best["px_per_mm"],
        marker_length_mm=marker_length_mm,
        image_index=best["idx"],
        marker_id=best["marker_id"],
        corners=best["marker_corners"],
        count_detections=len(detections),
        mean_pixels_per_mm=mean_px,
        std_pixels_per_mm=std_px,
    )