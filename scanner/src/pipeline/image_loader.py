from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Tuple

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
) -> List[LoadedImage]:
    """
    Load all images from a directory, normalizing them to RGB
    and optionally resizing so the longest side is at most max_side.
    """
    images_dir = Path(images_dir)

    if not images_dir.exists():
        raise FileNotFoundError(f"Images directory does not exist: {images_dir}")

    if not images_dir.is_dir():
        raise NotADirectoryError(f"Images path is not a directory: {images_dir}")

    files = _iter_image_files(images_dir)
    print(f"[image_loader] Found {len(files)} image files in {images_dir}")

    loaded: List[LoadedImage] = []

    for path in files:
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

    print(f"[image_loader] Successfully loaded {len(loaded)} images.")
    return loaded


# Optional manual test runner
if __name__ == "__main__":
    # Adjust this path if needed
    print(f"editing image_loader.py")
    test_dir = Path("data/scans/PersonSpinning")
    print(f"[image_loader] Testing load from: {test_dir}")

    images = load_images_from_dir(test_dir, max_side=1200)
    print(f"[image_loader] Loaded {len(images)} images")

    for i, item in enumerate(images[:5]):
        h, w = item.image_rgb.shape[:2]
        print(
            f"  [{i}] {item.path.name} "
            f"original={item.original_size} resized={h}x{w}"
        )
        print(f"saving image {i} to debug/debug_image_{i}.jpg")
        Path("debug").mkdir(exist_ok=True)
        cv2.imwrite(f"debug/debug_image_{i}.jpg", item.image_rgb)