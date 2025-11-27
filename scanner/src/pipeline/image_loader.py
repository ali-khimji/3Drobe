from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Tuple, Optional

import cv2
import numpy as np


# File extensions we treat as images
SUPPORTED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".tif", ".tiff"}


@dataclass
class LoadedImage:
    """Represents a single loaded image and its metadata."""

    path: Path
    image_rgb: np.ndarray      # H x W x 3, RGB uint8
    original_size: Tuple[int, int]  # (height, width) before any resizing


def _is_image_file(path: Path) -> bool:
    return path.suffix.lower() in SUPPORTED_IMAGE_EXTS


def find_image_files(images_dir: Path) -> List[Path]:
    """
    Find all supported image files in a directory (non recursively),
    sorted by filename.
    """
    if not images_dir.exists():
        raise FileNotFoundError(f"Images directory does not exist: {images_dir}")

    if not images_dir.is_dir():
        raise NotADirectoryError(f"Expected a directory, got: {images_dir}")

    files = [p for p in images_dir.iterdir() if p.is_file() and _is_image_file(p)]

    # Sort for stable ordering
    files.sort(key=lambda p: p.name.lower())

    if not files:
        raise FileNotFoundError(
            f"No supported image files found in: {images_dir} "
            f"(expected extensions: {sorted(SUPPORTED_IMAGE_EXTS)})"
        )

    return files


def _resize_if_needed(
    img: np.ndarray,
    max_side: Optional[int] = 1600,
) -> np.ndarray:
    """
    Optional resize step so that the largest side is at most `max_side`,
    preserving aspect ratio. If max_side is None, returns the image unchanged.
    """
    if max_side is None:
        return img

    h, w = img.shape[:2]
    longest = max(h, w)

    if longest <= max_side:
        return img

    scale = max_side / float(longest)
    new_w = int(round(w * scale))
    new_h = int(round(h * scale))

    resized = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_AREA)
    return resized


def load_images_from_dir(
    images_dir: Path,
    max_side: Optional[int] = 1600,
) -> List[LoadedImage]:
    """
    Load all images from `images_dir` into memory as RGB numpy arrays.

    Parameters
    ----------
    images_dir:
        Directory containing image files.
    max_side:
        If set, the longer side of each image is scaled down so that
        max(height, width) <= max_side. Set to None to disable resizing.

    Returns
    -------
    List[LoadedImage]
        One entry per file in sorted order.
    """
    image_paths = find_image_files(images_dir)

    loaded: List[LoadedImage] = []

    for path in image_paths:
        # OpenCV loads in BGR order by default
        img_bgr = cv2.imread(str(path), cv2.IMREAD_COLOR)
        if img_bgr is None:
            raise RuntimeError(f"Failed to load image with OpenCV: {path}")

        h, w = img_bgr.shape[:2]
        original_size = (h, w)

        # Convert to RGB
        img_rgb = cv2.cvtColor(img_bgr, cv2.COLOR_BGR2RGB)

        # Optional resize
        img_rgb = _resize_if_needed(img_rgb, max_side=max_side)

        loaded.append(
            LoadedImage(
                path=path,
                image_rgb=img_rgb,
                original_size=original_size,
            )
        )

    return loaded


if __name__ == "__main__":
    # Simple manual test runner you can use from the command line.
    # Adjust this path to point at a folder of test images.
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
