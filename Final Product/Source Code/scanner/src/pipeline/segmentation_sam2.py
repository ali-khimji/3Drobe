from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import List, Optional

import time

import numpy as np
import cv2
import torch

from .image_loader import LoadedImage
from .segmentation import (
    SegmentedImage,
    _clean_person_mask,
    _mask_to_bbox,
)

# Lazy global predictor so we only load SAM2 once
_SAM2_PREDICTOR = None
_SAM2_DEVICE = None


@dataclass
class Sam2Config:
    """
    Configuration for SAM2 based segmentation.

    model_id can be any valid Hugging Face id that SAM2ImagePredictor supports,
    for example:
      "facebook/sam2-hiera-tiny"
      "facebook/sam2-hiera-small"
      "facebook/sam2-hiera-base-plus"
      "facebook/sam2-hiera-large"
    """
    model_id: str = "facebook/sam2-hiera-small"
    use_gpu: bool = True


def _get_sam2_predictor(config: Sam2Config):
    """
    Build or return a cached SAM2ImagePredictor instance.
    """
    global _SAM2_PREDICTOR, _SAM2_DEVICE

    if _SAM2_PREDICTOR is not None:
        return _SAM2_PREDICTOR, _SAM2_DEVICE

    from sam2.sam2_image_predictor import SAM2ImagePredictor  # type: ignore

    # Decide on device
    if config.use_gpu and torch.cuda.is_available():
        device = "cuda"
    else:
        device = "cpu"

    print(f"[segmentation_sam2] Loading SAM2 predictor on device: {device}")
    try:
        predictor = SAM2ImagePredictor.from_pretrained(config.model_id, device=device)
    except (AssertionError, RuntimeError) as e:
        if device == "cuda" and "Torch not compiled with CUDA enabled" in str(e):
            print(
                "[segmentation_sam2] CUDA build unavailable at runtime; "
                "reloading SAM2 on CPU"
            )
            device = "cpu"
            predictor = SAM2ImagePredictor.from_pretrained(config.model_id, device=device)
        else:
            raise

    # Some versions of SAM2ImagePredictor expose a .to method, others expect
    # the underlying model to be moved. This try block covers both patterns.
    try:
        predictor.to(device)  # type: ignore[attr-defined]
    except AttributeError:
        try:
            predictor.model.to(device)  # type: ignore[attr-defined]
        except AttributeError:
            # Fall back: rely on internal default device handling
            print("[segmentation_sam2] Warning: could not move predictor to device explicitly")

    _SAM2_PREDICTOR = predictor
    _SAM2_DEVICE = device
    return predictor, device


def _central_person_box(h: int, w: int) -> np.ndarray:
    """
    Return a single bounding box that should tightly cover the person in the frame.
    Format: [x0, y0, x1, y1] in image pixel coordinates.
    """
    # Slightly wider than your GrabCut rect to give SAM2 more context
    x0 = int(w * 0.18)
    x1 = int(w * 0.82)
    y0 = int(h * 0.03)
    y1 = int(h * 0.97)
    return np.array([x0, y0, x1, y1], dtype=np.float32)


def segment_persons_sam2(
    images: List[LoadedImage],
    debug_dir: Optional[Path] = None,
    debug_stride: int = 1,
    sam2_config: Optional[Sam2Config] = None,
) -> List[SegmentedImage]:
    """
    Person segmentation using Meta SAM2 (Segment Anything Model 2).

    For each frame:
      - build a central bounding box prompt
      - run SAM2 with that box
      - pick the highest score mask
      - clean it with the same logic as GrabCut version
      - compute bbox from the cleaned mask

    Returns the same SegmentedImage objects as segmentation.segment_persons,
    so you can drop it into the pipeline with minimal changes.
    """
    if sam2_config is None:
        sam2_config = Sam2Config()

    if debug_dir is not None:
        debug_dir = Path(debug_dir)
        debug_dir.mkdir(parents=True, exist_ok=True)

    predictor, device = _get_sam2_predictor(sam2_config)

    results: List[SegmentedImage] = []

    start_all = time.time()
    print(f"[segmentation_sam2] Starting SAM2 segmentation on {len(images)} frames")

    for idx, img_obj in enumerate(images):
        t0 = time.time()

        rgb = img_obj.image_rgb
        h, w = rgb.shape[:2]

        # SAM2 expects uint8 RGB in H x W x 3
        image_np = rgb

        # Build a single box prompt around the central region
        box = _central_person_box(h, w)[None, :]  # shape (1, 4)

        # Forward pass
        with torch.inference_mode():
            if device == "cuda":
                with torch.autocast("cuda", dtype=torch.bfloat16):
                    predictor.set_image(image_np)
                    # API is designed to mirror SAM, so box is a kwarg
                    masks, scores, _ = predictor.predict(
                        box=box,
                        multimask_output=True,
                    )
            else:
                predictor.set_image(image_np)
                masks, scores, _ = predictor.predict(
                    box=box,
                    multimask_output=True,
                )

        # masks shape: (num_masks, H, W) with boolean or float
        if masks is None or len(masks) == 0:
            print(f"[segmentation_sam2] Frame {idx}: no mask returned, skipping")
            # Fallback: empty mask
            empty_mask = np.zeros((h, w), dtype=np.uint8)
            results.append(SegmentedImage(image=img_obj, mask=empty_mask, bbox=None))
            continue

        # Choose the highest scoring mask
        best_idx = int(np.argmax(scores))
        mask_bool = masks[best_idx]
        # Convert to binary uint8 mask [0, 255]
        mask_bin = (mask_bool > 0.5).astype("uint8") * 255

        # Reuse your cleaning logic
        mask_clean = _clean_person_mask(mask_bin, floor_fraction=0.10)
        bbox = _mask_to_bbox(mask_clean)

        seg = SegmentedImage(image=img_obj, mask=mask_clean, bbox=bbox)
        results.append(seg)

        # Optional debug visualization
        if debug_dir is not None and debug_stride > 0 and (idx % debug_stride == 0):
            overlay = cv2.cvtColor(image_np, cv2.COLOR_RGB2BGR)
            color_mask = np.zeros_like(overlay)
            color_mask[:, :, 1] = mask_clean  # green channel
            overlay = cv2.addWeighted(overlay, 0.7, color_mask, 0.3, 0)

            out_path = debug_dir / f"seg_sam2_{idx:03d}.png"
            cv2.imwrite(str(out_path), overlay)

        t1 = time.time()
        print(
            f"[segmentation_sam2] Frame {idx} done "
            f"in {t1 - t0:.3f} s, bbox={bbox}"
        )

    total = time.time() - start_all
    print(
        f"[segmentation_sam2] Segmented {len(results)} frames "
        f"in {total:.2f} s using SAM2 on device {device}"
    )
    return results
