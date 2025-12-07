from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

import cv2
import numpy as np

from .segmentation import SegmentedImage


@dataclass
class ViewSelectionResult:
    """Subset of frames chosen for multi-view body fitting."""
    selected_indices: List[int]        # indices into the original frames
    dropped_indices: List[int]         # all others
    scores: List[float]                # per-frame score (same length as input)


def _mask_coverage(mask: np.ndarray) -> float:
    h, w = mask.shape[:2]
    total = h * w
    if total == 0:
        return 0.0
    return float((mask > 0).sum()) / float(total)


def _mask_touches_edge(mask: np.ndarray) -> bool:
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


def _frame_score(seg: SegmentedImage) -> float:
    """
    Simple heuristic scoring:
    - requires a bbox (otherwise score is very low)
    - prefers reasonable coverage (not too tiny, not full image)
    - penalizes touching edges
    """
    mask = seg.mask
    cov = _mask_coverage(mask)

    if seg.bbox is None:
        return -1.0  # unusable

    score = 0.0

    # Coverage in [0.05, 0.6] is good
    if 0.05 <= cov <= 0.6:
        score += 1.0
        # bonus if close to ~0.25
        score += 1.0 - min(abs(cov - 0.25) / 0.25, 1.0)
    else:
        # penalize weird coverage
        score -= 0.5

    if _mask_touches_edge(mask):
        score -= 0.5

    return score


def select_views(
    segmented: List[SegmentedImage],
    num_views: int = 12,
    min_score: float = 0.0,
    debug_dir: Optional[Path] = None,
) -> ViewSelectionResult:
    """
    Choose a subset of frames for multi-view body model fitting.

    Strategy:
    - compute a quality score per frame
    - keep frames with score >= min_score
    - from those, pick up to num_views evenly spaced in time
    - if there are too few, fall back to using the best of all frames
    """
    if debug_dir is not None:
        debug_dir = Path(debug_dir)
        debug_dir.mkdir(parents=True, exist_ok=True)

    n = len(segmented)
    if n == 0:
        return ViewSelectionResult(selected_indices=[], dropped_indices=[], scores=[])

    scores = [ _frame_score(seg) for seg in segmented ]

    # candidate indices with acceptable score
    candidates = [i for i, s in enumerate(scores) if s >= min_score]

    # if not enough candidates, fall back to best frames overall
    if len(candidates) < max(4, num_views // 2):
        ranked = sorted(range(n), key=lambda i: scores[i], reverse=True)
        candidates = [i for i in ranked if scores[i] > -1.0][:max(num_views, 4)]

    if len(candidates) == 0:
        # everything is terrible; just evenly sample frames
        step = max(1, n // max(num_views, 1))
        selected = list(range(0, n, step))[:num_views]
    else:
        # pick evenly spaced from candidates (sorted in time)
        candidates = sorted(candidates)
        if len(candidates) <= num_views:
            selected = candidates
        else:
            selected = []
            last_idx = len(candidates) - 1
            for k in range(num_views):
                t = k / float(num_views - 1) if num_views > 1 else 0.0
                ci = int(round(t * last_idx))
                selected.append(candidates[ci])
            # remove duplicates while preserving order
            seen = set()
            selected = [i for i in selected if not (i in seen or seen.add(i))]

    dropped = [i for i in range(n) if i not in selected]

    # Optional debug: save selected views as images
    if debug_dir is not None:
        for out_idx, frame_idx in enumerate(selected):
            seg = segmented[frame_idx]
            rgb = seg.image.image_rgb
            bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)

            overlay = bgr.copy()
            color_mask = np.zeros_like(overlay)
            color_mask[:, :, 1] = seg.mask  # mask in green channel
            overlay = cv2.addWeighted(overlay, 0.7, color_mask, 0.3, 0)

            if seg.bbox is not None:
                x, y, w, h = seg.bbox
                cv2.rectangle(overlay, (x, y), (x + w, y + h), (0, 0, 255), 2)

            out_path = debug_dir / f"view_{out_idx:02d}_frame_{frame_idx:03d}.png"
            cv2.imwrite(str(out_path), overlay)

    return ViewSelectionResult(
        selected_indices=selected,
        dropped_indices=dropped,
        scores=scores,
    )
