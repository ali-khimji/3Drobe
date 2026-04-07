from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional, Dict, Any

import numpy as np

from .segmentation import SegmentedImage


@dataclass
class BasicMeasurements:
    frame_index: int
    px_per_mm: Optional[float]

    height_mm: Optional[float]
    shoulder_width_mm: Optional[float]
    hip_width_mm: Optional[float]

    bbox: Optional[tuple]
    extra: Dict[str, Any]


def _choose_best_frame(segmented: List[SegmentedImage]) -> int:
    """
    Pick the frame whose bbox covers the largest area.
    Simple heuristic for now.
    """
    best_idx = 0
    best_area = -1

    for i, seg in enumerate(segmented):
        if seg.bbox is None:
            continue
        x, y, w, h = seg.bbox
        area = w * h
        if area > best_area:
            best_area = area
            best_idx = i

    return best_idx


def _width_at_relative_height(mask: np.ndarray, bbox: tuple, rel_y: float) -> int:
    """
    Measure horizontal width of the mask at a relative vertical position
    inside the bbox. rel_y in [0,1], 0 is top, 1 is bottom.
    """
    x, y, w, h = bbox
    h_img, w_img = mask.shape[:2]

    row = int(round(y + rel_y * (h - 1)))
    row = max(0, min(h_img - 1, row))

    line = mask[row, :]
    cols = np.where(line > 0)[0]
    if cols.size == 0:
        return 0
    return int(cols[-1] - cols[0] + 1)


def estimate_basic_measurements(
    segmented: List[SegmentedImage],
    px_per_mm: Optional[float],
) -> BasicMeasurements:
    """
    Very simple measurement estimator based on a single best frame.

    For now:
      - height from bbox height
      - shoulder width from mask width around upper torso
      - hip width from mask width around hips
    """
    if not segmented:
        return BasicMeasurements(
            frame_index=-1,
            px_per_mm=px_per_mm,
            height_mm=None,
            shoulder_width_mm=None,
            hip_width_mm=None,
            bbox=None,
            extra={"reason": "no segmented frames"},
        )

    best_idx = _choose_best_frame(segmented)
    seg = segmented[best_idx]
    mask = seg.mask
    h_img, w_img = mask.shape[:2]

    # Fallback if no bbox: use mask extents
    if seg.bbox is None:
        ys, xs = np.where(mask > 0)
        if xs.size == 0:
            return BasicMeasurements(
                frame_index=best_idx,
                px_per_mm=px_per_mm,
                height_mm=None,
                shoulder_width_mm=None,
                hip_width_mm=None,
                bbox=None,
                extra={"reason": "empty mask"},
            )
        x_min, x_max = int(xs.min()), int(xs.max())
        y_min, y_max = int(ys.min()), int(ys.max())
        bbox = (x_min, y_min, x_max - x_min + 1, y_max - y_min + 1)
    else:
        bbox = seg.bbox

    x, y, w, h = bbox

    height_px = h
    shoulder_width_px = _width_at_relative_height(mask, bbox, rel_y=0.25)
    hip_width_px = _width_at_relative_height(mask, bbox, rel_y=0.60)

    if px_per_mm is None or px_per_mm <= 0:
        height_mm = None
        shoulder_width_mm = None
        hip_width_mm = None
    else:
        height_mm = height_px / px_per_mm
        shoulder_width_mm = shoulder_width_px / px_per_mm
        hip_width_mm = hip_width_px / px_per_mm

    extra: Dict[str, Any] = {
        "height_px": height_px,
        "shoulder_width_px": shoulder_width_px,
        "hip_width_px": hip_width_px,
        "image_size": [h_img, w_img],
    }

    return BasicMeasurements(
        frame_index=best_idx,
        px_per_mm=px_per_mm,
        height_mm=height_mm,
        shoulder_width_mm=shoulder_width_mm,
        hip_width_mm=hip_width_mm,
        bbox=bbox,
        extra=extra,
    )
