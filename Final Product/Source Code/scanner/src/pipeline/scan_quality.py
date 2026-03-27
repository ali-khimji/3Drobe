from __future__ import annotations

from dataclasses import dataclass
from typing import List, Optional

import numpy as np

from .segmentation import SegmentedImage


@dataclass
class ScanQualityMetrics:
    num_frames: int
    num_with_bbox: int
    frac_with_bbox: float

    mean_mask_coverage: float
    std_mask_coverage: float

    mean_bbox_area_frac: float
    min_bbox_area_frac: float
    max_bbox_area_frac: float

    num_masks_touching_edges: int
    frac_masks_touching_edges: float

    grade: str
    notes: List[str]

    def is_acceptable(self) -> bool:
        """
        Simple helper so callers can gate the rest of the pipeline.
        Treat good and warn as usable, bad as reject.
        """
        return self.grade in ("good", "warn")


def _mask_coverage(mask: np.ndarray) -> float:
    """Return fraction of image pixels marked as foreground (0 to 1)."""
    h, w = mask.shape[:2]
    total = h * w
    fg = int(mask.sum() // 255)
    return fg / float(total) if total > 0 else 0.0


def _bbox_area_frac(bbox: Optional[tuple], img_shape) -> float:
    """Return bbox area as fraction of total image area."""
    if bbox is None:
        return 0.0
    x, y, w, h = bbox
    ih, iw = img_shape[:2]
    total = ih * iw
    area = w * h
    return area / float(total) if total > 0 else 0.0


def _mask_touches_edge(mask: np.ndarray, tol: int = 0) -> bool:
    """
    Check if mask touches any of the image borders.

    tol greater than zero would allow a border margin, but for now zero works.
    """
    h, w = mask.shape[:2]

    top = mask[0, :]
    bottom = mask[h - 1, :]
    left = mask[:, 0]
    right = mask[:, w - 1]

    return (
        np.any(top > 0)
        or np.any(bottom > 0)
        or np.any(left > 0)
        or np.any(right > 0)
    )


def evaluate_scan_quality(segmented: List[SegmentedImage]) -> ScanQualityMetrics:
    """
    Compute simple quality metrics for a list of segmented frames.

    This does not reject scans yet, it just scores them.
    The caller can use grade or is_acceptable to decide what to do.
    """
    num_frames = len(segmented)
    if num_frames == 0:
        return ScanQualityMetrics(
            num_frames=0,
            num_with_bbox=0,
            frac_with_bbox=0.0,
            mean_mask_coverage=0.0,
            std_mask_coverage=0.0,
            mean_bbox_area_frac=0.0,
            min_bbox_area_frac=0.0,
            max_bbox_area_frac=0.0,
            num_masks_touching_edges=0,
            frac_masks_touching_edges=0.0,
            grade="bad",
            notes=["No frames segmented"],
        )

    coverages = []
    bbox_fracs = []
    num_with_bbox = 0
    num_touch_edges = 0

    for seg in segmented:
        mask = seg.mask
        cov = _mask_coverage(mask)
        coverages.append(cov)

        frac = _bbox_area_frac(seg.bbox, mask.shape)
        bbox_fracs.append(frac)

        if seg.bbox is not None:
            num_with_bbox += 1

        if _mask_touches_edge(mask):
            num_touch_edges += 1

    coverages_arr = np.array(coverages, dtype=float)
    bbox_fracs_arr = np.array(bbox_fracs, dtype=float)

    mean_cov = float(coverages_arr.mean())
    std_cov = float(coverages_arr.std())

    mean_bbox_frac = float(bbox_fracs_arr.mean())
    min_bbox_frac = float(bbox_fracs_arr.min())
    max_bbox_frac = float(bbox_fracs_arr.max())

    frac_with_bbox = num_with_bbox / float(num_frames)
    frac_touch_edges = num_touch_edges / float(num_frames)

    notes: List[str] = []

    if frac_with_bbox < 0.7:
        notes.append("Too few frames with a valid person bbox")

    if mean_cov < 0.05:
        notes.append("Mask coverage too small on average")

    if mean_cov > 0.6:
        notes.append("Mask covers too much of the image on average")

    if frac_touch_edges > 0.4:
        notes.append("Person often touches image borders")

    if not notes:
        grade = "good"
        notes.append("Scan looks usable")
    elif len(notes) <= 2:
        grade = "warn"
    else:
        grade = "bad"

    return ScanQualityMetrics(
        num_frames=num_frames,
        num_with_bbox=num_with_bbox,
        frac_with_bbox=frac_with_bbox,
        mean_mask_coverage=mean_cov,
        std_mask_coverage=std_cov,
        mean_bbox_area_frac=mean_bbox_frac,
        min_bbox_area_frac=min_bbox_frac,
        max_bbox_area_frac=max_bbox_frac,
        num_masks_touching_edges=num_touch_edges,
        frac_masks_touching_edges=frac_touch_edges,
        grade=grade,
        notes=notes,
    )
