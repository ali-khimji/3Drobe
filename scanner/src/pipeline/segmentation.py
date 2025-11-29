from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

import cv2
import numpy as np

from .image_loader import LoadedImage

import time


@dataclass
class SegmentedImage:
    """Person segmentation result for a single frame."""
    image: LoadedImage          # original loaded image (RGB)
    mask: np.ndarray            # uint8, 0 = background, 255 = person
    bbox: Optional[tuple] = None  # (x, y, w, h) of person in resized image


def _mask_to_bbox(mask: np.ndarray, min_area: int = 5_000) -> Optional[tuple]:
    """
    Convert a binary mask to a bounding box (x, y, w, h).
    Returns None if we don't find a large enough region.
    """
    contours, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not contours:
        return None

    # Take the largest contour
    contours = sorted(contours, key=cv2.contourArea, reverse=True)
    x, y, w, h = cv2.boundingRect(contours[0])
    if w * h < min_area:
        return None

    return (x, y, w, h)


def segment_persons(
    images: List[LoadedImage],
    debug_dir: Optional[Path] = None,
    debug_stride: int = 1,   # save every Nth debug frame
) -> List[SegmentedImage]:
    """
    Very simple person segmentation using GrabCut with a central rectangle prior.

    This is a starting point:
      • assumes the person is roughly in the center
      • creates a foreground mask per frame
      • optionally saves debug PNGs showing mask overlay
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

        # Central rectangle prior: person is roughly in the middle 50 percent width, 80 percent height.
        rect_x = int(w * 0.25)
        rect_y = int(h * 0.05)
        rect_w = int(w * 0.50)
        rect_h = int(h * 0.90)
        rect = (rect_x, rect_y, rect_w, rect_h)

        # GrabCut needs BGR image
        bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)

        mask = np.zeros((h, w), np.uint8)
        bg_model = np.zeros((1, 65), np.float64)
        fg_model = np.zeros((1, 65), np.float64)

        # Run GrabCut
        cv2.grabCut(
            bgr,
            mask,
            rect,
            bg_model,
            fg_model,
            5,  # iterations – small but OK for now
            cv2.GC_INIT_WITH_RECT,
        )

        # Convert GrabCut labels to a binary mask (0 or 255)
        bin_mask = np.where(
            (mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD),
            255,
            0,
        ).astype("uint8")

        bbox = _mask_to_bbox(bin_mask)

        seg = SegmentedImage(image=img_obj, mask=bin_mask, bbox=bbox)
        results.append(seg)

        # Optional debug visualization: only save every debug_stride frames
        if debug_dir is not None and debug_stride > 0 and (idx % debug_stride == 0):
            overlay = bgr.copy()
            color_mask = np.zeros_like(overlay)
            color_mask[:, :, 1] = bin_mask  # put mask into green channel
            overlay = cv2.addWeighted(overlay, 0.7, color_mask, 0.3, 0)

            out_path = debug_dir / f"seg_{idx:03d}.png"
            cv2.imwrite(str(out_path), overlay)

        t1 = time.time()
        print(f"[segmentation] Frame {idx} took {t1 - t0:.3f} seconds")

    print(f"[segmentation] Segmented {len(results)} frames.")
    total = time.time() - start_all
    print(f"[segmentation] Total time {total:.2f} seconds for {len(images)} frames.")
    return results
