from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np

from .image_loader import LoadedImage
from .mesh_io import write_obj


@dataclass
class BodyModelFitResult:
    mesh_path: Optional[Path]
    status: str  # "success" or "failed"
    warnings: List[str]
    extra: Dict[str, Any]


@dataclass
class RompConfig:
    use_gpu: bool = True


def _prepare_rgb_uint8(img: np.ndarray) -> np.ndarray:
    if img.dtype != np.uint8:
        img = np.clip(img, 0, 255).astype(np.uint8)

    if img.ndim != 3 or img.shape[2] != 3:
        raise ValueError(f"Expected RGB image HxWx3, got shape {img.shape}")

    return img


def fit_body_model_romp(
    images: List[LoadedImage],
    output_mesh_path: Path,
    config: Optional[RompConfig] = None,
) -> BodyModelFitResult:

    if config is None:
        config = RompConfig()

    warnings: List[str] = []
    extra: Dict[str, Any] = {
        "num_input_frames": len(images),
        "use_gpu": config.use_gpu,
        "backend": "simple-romp",
    }

    if len(images) == 0:
        return BodyModelFitResult(None, "failed", ["No images provided"], extra)

    frames_rgb: List[np.ndarray] = []
    for i, item in enumerate(images):
        try:
            frames_rgb.append(_prepare_rgb_uint8(item.image_rgb))
        except Exception as e:
            warnings.append(f"Frame {i} invalid: {e}")

    if len(frames_rgb) == 0:
        return BodyModelFitResult(None, "failed", ["All frames invalid"], extra)

    try:
        from romp import ROMP
    except Exception as e:
        return BodyModelFitResult(
            None,
            "failed",
            ["ROMP import failed", str(e)],
            extra,
        )

    try:
        romp_model = ROMP()

        best = None
        best_score = -1e9

        for frame in frames_rgb:
            out = romp_model(frame)

            score = 0.0
            if isinstance(out, dict):
                if "scores" in out and out["scores"] is not None:
                    score = float(np.max(out["scores"]))

            if score > best_score:
                best_score = score
                best = out

        extra["best_score"] = best_score

        if best is None:
            return BodyModelFitResult(None, "failed", ["ROMP returned no result"], extra)

        verts = None
        faces = None

        for k in ("verts", "vertices", "smpl_verts"):
            if k in best and best[k] is not None:
                verts = best[k]
                break

        for k in ("faces", "smpl_faces"):
            if k in best and best[k] is not None:
                faces = best[k]
                break

        if verts is None or faces is None:
            return BodyModelFitResult(None, "failed", ["No verts/faces found"], extra)

        verts_np = np.asarray(verts)
        faces_np = np.asarray(faces)

        if verts_np.ndim == 3:
            verts_np = verts_np[0]
        if faces_np.ndim == 3:
            faces_np = faces_np[0]

        write_obj(output_mesh_path, verts_np, faces_np)

        # --- JOINT EXTRACTION ---
        joints = None
        for k in ("joints", "smpl_joints", "joints3d", "kp_3d", "kps3d", "keypoints_3d"):
            if k in best and best[k] is not None:
                joints = best[k]
                break

        if joints is not None:
            joints_np = np.asarray(joints)
            if joints_np.ndim == 3:
                joints_np = joints_np[0]
            extra["romp_joints_xyz"] = joints_np.tolist()

        return BodyModelFitResult(
            output_mesh_path,
            "success",
            warnings,
            extra,
        )

    except Exception as e:
        return BodyModelFitResult(None, "failed", [str(e)], extra)
