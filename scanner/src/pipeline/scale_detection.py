from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

import cv2
import numpy as np

from .image_loader import LoadedImage


# --- Old data model (kept for backwards compatibility) ----------------------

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


def _compute_marker_side_length(corners: np.ndarray) -> float:
    """Compute average side length of a square marker from its 4 corners."""
    side_lengths = []
    for i in range(4):
        p1 = corners[i]
        p2 = corners[(i + 1) % 4]
        side_lengths.append(np.linalg.norm(p2 - p1))

    return float(np.mean(side_lengths))


# --- Old main scale estimation (single-frame style) -------------------------

def estimate_aruco_scale(
    images: List[LoadedImage],
    marker_length_mm: float = 100.0,
    debug_dir: Optional[Path] = None,
) -> Optional[ScaleEstimate]:
    """
    Legacy function: derives pixels_per_mm from marker side length only.
    We will NOT use this for final measurements anymore, but it is kept
    so existing code that imports it does not break.
    """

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

    # --- After scanning all frames ------------------------------------------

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


# --- New, robust scale estimation using markers AND user height -------------


@dataclass
class ScaleEstimationResult:
    """
    New scale result that combines:
    - user reported height
    - camera-based height estimated from markers + segmentation
    """
    user_height_mm: float
    marker_height_mm_mean: float
    marker_height_mm_std: float
    mm_per_pixel_floor_mean: float
    used_frames: int


def _detect_markers(gray, dictionary, parameters):
    corners, ids, _ = cv2.aruco.detectMarkers(gray, dictionary, parameters=parameters)
    if ids is None:
        return []
    return list(zip(ids.flatten().tolist(), corners))


def estimate_scale_with_markers_and_user_height(
    images: List[LoadedImage],
    masks: List[np.ndarray],
    marker_size_mm: float,
    user_height_cm: float,
    min_marker_area_px: int = 200,
    debug_dir: Optional[Path] = None,
) -> ScaleEstimationResult:
    """
    New function to estimate scale:

    - Uses ArUco markers on the floor to derive a mm-per-pixel value at the floor.
    - Uses segmentation masks to find the head row.
    - Computes a camera-based height estimate for each frame.
    - Aggregates them and combines with the true user height in cm.

    Final absolute scale will be taken from user_height_cm.
    Marker-based height is used for sanity-checks and diagnostics.
    """

    if len(images) != len(masks):
        raise ValueError("images and masks lists must have the same length")

    if debug_dir is not None:
        debug_dir = Path(debug_dir)
        debug_dir.mkdir(parents=True, exist_ok=True)

    user_height_mm = float(user_height_cm * 10.0)
    print(
        f"[scale_detection] Estimating scale using markers + user height "
        f"(user_height_mm={user_height_mm:.1f})"
    )

    dictionary = cv2.aruco.getPredefinedDictionary(cv2.aruco.DICT_5X5_1000)
    parameters = cv2.aruco.DetectorParameters()

    heights_marker_mm = []
    mm_per_pixel_values = []

    for idx, (item, mask) in enumerate(zip(images, masks)):
        img = item.image_rgb
        if img.shape[:2] != mask.shape[:2]:
            raise ValueError(f"Image and mask shape mismatch at index {idx}")

        gray = cv2.cvtColor(img, cv2.COLOR_RGB2GRAY)
        detections = _detect_markers(gray, dictionary, parameters)

        if not detections:
            continue

        edge_lengths = []
        marker_bottom_rows = []

        for marker_id, corners in detections:
            pts = corners.reshape(-1, 2)
            area = cv2.contourArea(pts.astype(np.float32))
            if area < min_marker_area_px:
                continue

            top_left, top_right, bottom_right, bottom_left = pts
            left_edge = np.linalg.norm(bottom_left - top_left)
            right_edge = np.linalg.norm(bottom_right - top_right)
            vertical_px = 0.5 * (left_edge + right_edge)
            edge_lengths.append(vertical_px)

            marker_bottom_rows.append(max(bottom_left[1], bottom_right[1]))

        if len(edge_lengths) == 0:
            continue

        vertical_px_marker = float(np.mean(edge_lengths))
        mm_per_pixel = marker_size_mm / vertical_px_marker
        mm_per_pixel_values.append(mm_per_pixel)

        ys, xs = np.where(mask > 0)
        if len(ys) == 0:
            continue

        head_row = float(np.min(ys))
        floor_row = float(np.max(marker_bottom_rows))
        pixel_height = floor_row - head_row
        if pixel_height <= 0:
            continue

        height_mm_from_markers = pixel_height * mm_per_pixel
        heights_marker_mm.append(height_mm_from_markers)

        if debug_dir is not None:
            debug_img = img.copy()
            for marker_id, corners in detections:
                cv2.aruco.drawDetectedMarkers(
                    debug_img,
                    [corners],
                    np.array([[marker_id]]),
                )
            out_path = debug_dir / f"scale_{idx:03d}.jpg"
            cv2.imwrite(str(out_path), cv2.cvtColor(debug_img, cv2.COLOR_RGB2BGR))

    if len(heights_marker_mm) == 0:
        raise RuntimeError("No reliable frames for scale estimation")

    heights_marker_mm = np.array(heights_marker_mm, dtype=np.float32)
    mm_per_pixel_values = np.array(mm_per_pixel_values, dtype=np.float32)

    marker_height_mean = float(heights_marker_mm.mean())
    marker_height_std = float(heights_marker_mm.std())
    mm_per_pixel_mean = float(mm_per_pixel_values.mean())

    print(
        "[scale_detection] Marker-based height estimate: "
        f"mean={marker_height_mean:.1f} mm, std={marker_height_std:.1f} mm, "
        f"mm_per_pixel_floor_mean={mm_per_pixel_mean:.5f}, "
        f"used_frames={len(heights_marker_mm)}"
    )

    return ScaleEstimationResult(
        user_height_mm=user_height_mm,
        marker_height_mm_mean=marker_height_mean,
        marker_height_mm_std=marker_height_std,
        mm_per_pixel_floor_mean=mm_per_pixel_mean,
        used_frames=len(heights_marker_mm),
    )
