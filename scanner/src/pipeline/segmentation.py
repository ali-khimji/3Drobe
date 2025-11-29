from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

import cv2
import numpy as np
import time

from .image_loader import LoadedImage


@dataclass
class SegmentedImage:
    """Person segmentation result for a single frame."""
    image: LoadedImage          # original loaded image (RGB)
    mask: np.ndarray            # uint8, 0 = background, 255 = person
    bbox: Optional[tuple] = None  # (x, y, w, h) of person in resized image


def _mask_to_bbox(mask: np.ndarray, min_area: int = 5_000) -> Optional[tuple]:
    """
    Convert a binary mask to a bounding box (x, y, w, h).
    Returns None if we do not find a large enough region.
    """
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None

    contours = sorted(contours, key=cv2.contourArea, reverse=True)
    x, y, w, h = cv2.boundingRect(contours[0])
    if w * h < min_area:
        return None

    return (x, y, w, h)


def _clean_person_mask(
    bin_mask: np.ndarray,
    floor_fraction: float = 0.10,
    min_area: int = 5_000,
) -> np.ndarray:
    """
    Post-process the raw foreground mask to look more like a final mask:
      - drop bottom band (approx floor region)
      - morphological closing to fill small holes
      - keep largest connected component only
    """
    h, w = bin_mask.shape

    # Remove bottom band to drop floor
    floor_h = int(h * floor_fraction)
    if floor_h > 0:
        bin_mask = bin_mask.copy()
        bin_mask[h - floor_h :, :] = 0

    # Morphological closing to fill small gaps
    kernel = np.ones((5, 5), np.uint8)
    closed = cv2.morphologyEx(bin_mask, cv2.MORPH_CLOSE, kernel, iterations=1)

    # Keep only the largest connected component
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(
        closed, connectivity=8
    )

    if num_labels <= 1:
        # Only background or no clear component
        return closed

    largest_label = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
    largest_area = stats[largest_label, cv2.CC_STAT_AREA]

    if largest_area < min_area:
        # Nothing big enough, fall back to closed
        return closed

    cleaned = np.zeros_like(closed)
    cleaned[labels == largest_label] = 255
    return cleaned


def segment_persons(
    images: List[LoadedImage],
    debug_dir: Optional[Path] = None,
    debug_stride: int = 1,
) -> List[SegmentedImage]:
    """
    Person segmentation using GrabCut with a central rectangle prior,
    followed by simple mask cleaning to get closer to a final mask.
    """
    if debug_dir is not None:
        debug_dir = Path(debug_dir)
        debug_dir.mkdir(parents=True, exist_ok=True)

    results: List[SegmentedImage] = []

    start_all = time.time()

    for idx, img_obj in enumerate(images):
        t0 = time.time()

        rgb = img_obj.image_rgb
        h, w = rgb.shape[:2]

        # Central rectangle prior: person is roughly in the middle
        rect_x = int(w * 0.20)
        rect_y = int(h * 0.05)
        rect_w = int(w * 0.60)
        rect_h = int(h * 0.90)
        rect = (rect_x, rect_y, rect_w, rect_h)

        # GrabCut needs BGR image
        bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)

        mask = np.zeros((h, w), np.uint8)
        bg_model = np.zeros((1, 65), np.float64)
        fg_model = np.zeros((1, 65), np.float64)

        # Run GrabCut with a few iterations for better refinement
        cv2.grabCut(
            bgr,
            mask,
            rect,
            bg_model,
            fg_model,
            1,
            cv2.GC_INIT_WITH_RECT,
        )

        # Raw binary mask from GrabCut labels
        bin_mask = np.where(
            (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD),
            255,
            0,
        ).astype("uint8")

        # Clean mask
        bin_mask_clean = _clean_person_mask(bin_mask, floor_fraction=0.10)

        bbox = _mask_to_bbox(bin_mask_clean)

        seg = SegmentedImage(image=img_obj, mask=bin_mask_clean, bbox=bbox)
        results.append(seg)

        # Optional debug visualization
        if debug_dir is not None and debug_stride > 0 and (idx % debug_stride == 0):
            overlay = bgr.copy()
            color_mask = np.zeros_like(overlay)
            color_mask[:, :, 1] = bin_mask_clean  # mask in green channel
            overlay = cv2.addWeighted(overlay, 0.7, color_mask, 0.3, 0)

            out_path = debug_dir / f"seg_{idx:03d}.png"
            cv2.imwrite(str(out_path), overlay)

        t1 = time.time()
        print(f"[segmentation] Frame {idx} took {t1 - t0:.3f} seconds")

    total = time.time() - start_all
    print(f"[segmentation] Segmented {len(results)} frames.")
    print(f"[segmentation] Total time {total:.2f} seconds for {len(images)} frames.")
    return results
