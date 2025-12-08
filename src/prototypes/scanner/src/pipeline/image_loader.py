from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Tuple, Optional

import cv2
import numpy as np


@dataclass
class LoadedImage:
    """Container for a single loaded image."""

    path: Path
    image_rgb: np.ndarray      # image data in RGB order, uint8
    original_size: Tuple[int, int]  # (height, width)


def _iter_image_files(images_dir: Path) -> List[Path]:
    exts = {".jpg", ".jpeg", ".png", ".JPG", ".JPEG", ".PNG"}
    return [
        p for p in sorted(images_dir.iterdir())
        if p.is_file() and p.suffix in exts
    ]


def _resize_preserve_aspect(img: np.ndarray, max_side: int) -> np.ndarray:
    h, w = img.shape[:2]
    longest = max(h, w)
    if longest <= max_side:
        return img

    scale = max_side / float(longest)
    new_w = int(round(w * scale))
    new_h = int(round(h * scale))
    return cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)


def load_images_from_dir(
    images_dir: Path,
    max_side: Optional[int] = 1200,
    debug_dir: Optional[Path] = None,
    debug_stride: int = 1,
) -> List[LoadedImage]:

    images_dir = Path(images_dir)
    if not images_dir.exists():
        raise FileNotFoundError(f"Images directory does not exist: {images_dir}")
    if not images_dir.is_dir():
        raise NotADirectoryError(f"Images path is not a directory: {images_dir}")

    files = _iter_image_files(images_dir)
    print(f"[image_loader] Found {len(files)} image files in {images_dir}")

    if debug_dir is not None:
        debug_dir.mkdir(parents=True, exist_ok=True)

    loaded: List[LoadedImage] = []

    for idx, path in enumerate(files):
        img_bgr = cv2.imread(str(path))
        if img_bgr is None:
            print(f"[image_loader] Warning: could not read {path}, skipping.")
            continue

        # Convert to RGB
        img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
        original_size = img_rgb.shape[:2]

        if max_side is not None:
            img_rgb = _resize_preserve_aspect(img_rgb, max_side)

        loaded.append(
            LoadedImage(
                path=path,
                image_rgb=img_rgb,
                original_size=original_size,
            )
        )

        # ⬇️ Save raw RGB for debugging (exactly what you wanted)
        if debug_dir is not None and debug_stride > 0 and (idx % debug_stride == 0):
            out_path = debug_dir / f"img_{idx:03d}.jpg"
            cv2.imwrite(str(out_path), img_rgb)  # SAVE RAW RGB

    print(f"[image_loader] Successfully loaded {len(loaded)} images.")
    return loaded
