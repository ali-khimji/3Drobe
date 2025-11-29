from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Tuple, Optional

import cv2
import numpy as np


@dataclass
class LoadedImage:
    """Container for a single loaded image."""

    path: Path                 # original file path
    image_rgb: np.ndarray      # image data in RGB order, uint8
    original_size: Tuple[int, int]  # (height, width) before resizing


def _iter_image_files(images_dir: Path) -> List[Path]:
    """Return a sorted list of image files in a directory."""
    exts = {".jpg", ".jpeg", ".png", ".JPG", ".JPEG", ".PNG"}

    files = [
        p for p in sorted(images_dir.iterdir())
        if p.is_file() and p.suffix in exts
    ]
    return files


def _resize_preserve_aspect(
    img: np.ndarray,
    max_side: int,
) -> np.ndarray:
    """Resize image so the longest side is at most max_side."""
    h, w = img.shape[:2]
    longest = max(h, w)

    if longest <= max_side:
        return img  # no need to resize

    scale = max_side / float(longest)
    new_w = int(round(w * scale))
    new_h = int(round(h * scale))

    resized = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)
    return resized


def load_images_from_dir(
    images_dir: Path,
    max_side: int = 1200,
    debug_dir: Optional[Path] = None,
    debug_stride: int = 1,
) -> List[LoadedImage]:
    """
    Load all images from a directory, normalizing them to RGB
    and optionally resizing so the longest side is at most max_side.

    If debug_dir is provided, saves every debug_stride-th resized RGB image
    as a BGR JPEG for quick visual checks.
    """
    images_dir = Path(images_dir)

    if not images_dir.exists():
        raise FileNotFoundError(f"Images directory does not exist: {images_dir}")

    if not images_dir.is_dir():
        raise NotADirectoryError(f"Images path is not a directory: {images_dir}")

    files = _iter_image_files(images_dir)
    print(f"[image_loader] Found {len(files)} image files in {images_dir}")

    if debug_dir is not None:
        debug_dir = Path(debug_dir)
        debug_dir.mkdir(parents=True, exist_ok=True)

    loaded: List[LoadedImage] = []

    for idx, path in enumerate(files):
        img_bgr = cv2.imread(str(path))

        if img_bgr is None:
            print(f"[image_loader] Warning: could not read {path}, skipping.")
            continue

        # Convert BGR (OpenCV default) to RGB
        img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)
        original_size = img_rgb.shape[:2]  # (h, w)

        if max_side is not None:
            img_rgb = _resize_preserve_aspect(img_rgb, max_side=max_side)

        loaded.append(
            LoadedImage(
                path=path,
                image_rgb=img_rgb,
                original_size=original_size,
            )
        )

        # Optional debug save, every debug_stride frames
        if debug_dir is not None and debug_stride > 0 and (idx % debug_stride == 0):
            h, w = img_rgb.shape[:2]
            print(
                f"[image_loader] Debug save [{idx}] {path.name} "
                f"original={original_size} resized={h}x{w}"
            )
            # Convert back to BGR for saving with OpenCV
            dbg_bgr = cv2.cvtColor(img_rgb, cv2.COLOR_RGB2BGR)
            out_path = debug_dir / f"img_{idx:03d}.jpg"
            cv2.imwrite(str(out_path), img_rgb)

    print(f"[image_loader] Successfully loaded {len(loaded)} images.")
    return loaded


# Optional manual test runner
if __name__ == "__main__":
    print("editing image_loader.py")
    test_dir = Path("data/scans/PersonSpinning")
    print(f"[image_loader] Testing load from: {test_dir}")

    images = load_images_from_dir(
        test_dir,
        max_side=1200,
        debug_dir=Path("debug"),
        debug_stride=20,  # save one out of every twenty images
    )
    print(f"[image_loader] Loaded {len(images)} images")
