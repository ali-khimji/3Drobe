from __future__ import annotations

from copy import deepcopy
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np

from .image_loader import LoadedImage
from .mesh_io import write_obj
from .smpl_reposing import (
    A_POSE_SHOULDER_ANGLE_DEG,
    A_POSE_SHOULDER_FORWARD_ANGLE_DEG,
    generate_apose_from_romp_output,
)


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


def _build_romp_model(config: RompConfig):
    import romp  # type: ignore
    import torch

    # Force a valid device string. Avoids the "cuda:True" bug.
    device = "cuda" if (config.use_gpu and torch.cuda.is_available()) else "cpu"

    # Newer simple-romp API requires a settings object.
    default_settings = getattr(getattr(romp, "main", None), "default_settings", None)
    if default_settings is not None:
        settings = deepcopy(default_settings)

        # Common configuration flags
        if hasattr(settings, "mode"):
            settings.mode = "image"
        if hasattr(settings, "show"):
            settings.show = False
        if hasattr(settings, "render_mesh"):
            settings.render_mesh = False
        if hasattr(settings, "calc_smpl"):
            settings.calc_smpl = True
        if hasattr(settings, "show_largest"):
            settings.show_largest = True

        # These flags vary by ROMP/simple-romp version
        if hasattr(settings, "onnx"):
            settings.onnx = (device == "cpu")

        # simple-romp expects integer GPU id (0,1,...) or -1 for CPU.
        gpu_id = 0 if (device == "cuda") else -1
        if hasattr(settings, "GPU"):
            settings.GPU = gpu_id
        if hasattr(settings, "gpu"):
            settings.gpu = gpu_id
        if hasattr(settings, "use_gpu"):
            settings.use_gpu = (device == "cuda")

        # Some builds accept "device" as a string (THIS is what fixes cuda:True)
        if hasattr(settings, "device"):
            settings.device = device

        return romp.ROMP(settings)

    # Backward-compatibility with older signatures.
    try:
        return romp.ROMP()
    except TypeError as e:
        raise TypeError(
            "Failed to initialize ROMP. This build likely requires settings passed as "
            "romp.ROMP(romp.main.default_settings)."
        ) from e


def _extract_mesh_from_romp_output(best: Dict[str, Any]) -> tuple[Optional[np.ndarray], Optional[np.ndarray]]:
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

    return (None if verts is None else np.asarray(verts), None if faces is None else np.asarray(faces))


def _ensure_single_geometry(
    verts: np.ndarray,
    faces: np.ndarray,
) -> tuple[np.ndarray, np.ndarray]:
    verts_np = np.asarray(verts, dtype=np.float32)
    faces_np = np.asarray(faces, dtype=np.int32)

    if verts_np.ndim == 3:
        verts_np = verts_np[0]
    if faces_np.ndim == 3:
        faces_np = faces_np[0]

    return verts_np.copy(), faces_np.copy()


def _ensure_single_joints(joints: np.ndarray) -> np.ndarray:
    joints_np = np.asarray(joints, dtype=np.float32)
    if joints_np.ndim == 3:
        joints_np = joints_np[0]
    return joints_np.copy()


def _orient_mesh_upright(
    verts: np.ndarray,
    faces: np.ndarray,
) -> tuple[np.ndarray, np.ndarray]:
    verts_np, faces_np = _ensure_single_geometry(verts, faces)

    # Keep the SMPL/ROMP mesh in its native Y-up orientation. Applying an
    # extra Y reflection inverts the exported body so the head ends up below
    # the feet in the final OBJ.
    return verts_np, faces_np


def _orient_joints_upright(joints: np.ndarray) -> np.ndarray:
    joints_np = _ensure_single_joints(joints)
    return joints_np


def _load_smpl_faces_fallback() -> Optional[np.ndarray]:
    # ROMP v1 may output verts without faces. Load face topology from prepared SMPL assets.
    candidate_paths = [
        Path("/root/.romp/SMPL_NEUTRAL.pth"),
        Path.home() / ".romp" / "SMPL_NEUTRAL.pth",
        Path("/root/.romp/smpl_model_data/SMPL_NEUTRAL.pkl"),
        Path.home() / ".romp" / "smpl_model_data" / "SMPL_NEUTRAL.pkl",
    ]

    for path in candidate_paths:
        if not path.exists():
            continue
        try:
            if path.suffix == ".pth":
                import torch

                data = torch.load(path, map_location="cpu")
                faces = data.get("f")
                if faces is not None:
                    return np.asarray(faces)
            elif path.suffix == ".pkl":
                import pickle

                with path.open("rb") as f:
                    data = pickle.load(f, encoding="latin1")
                faces = data.get("f")
                if faces is not None:
                    return np.asarray(faces)
        except Exception:
            continue

    return None


def _romp_smpl_help_warning() -> str:
    return (
        "ROMP needs SMPL model files in ~/.romp (inside Docker: /root/.romp). "
        "Follow https://github.com/Arthur151/ROMP/blob/master/simple_romp/README.md#installation "
        "and run the CLI command `romp.prepare_smpl -source_dir=/path/to/smpl_model_data` (not `python -m romp.prepare_smpl`)"
    )


def fit_body_model_romp(
    images: List[LoadedImage],
    output_mesh_path: Path,
    posed_mesh_path: Optional[Path] = None,
    config: Optional[RompConfig] = None,
) -> BodyModelFitResult:

    if config is None:
        config = RompConfig()

    warnings: List[str] = []
    extra: Dict[str, Any] = {
        "num_input_frames": len(images),
        "use_gpu": config.use_gpu,
        "backend": "simple-romp",
        "mesh_pose": "a_pose",
        "a_pose_shoulder_angle_deg": A_POSE_SHOULDER_ANGLE_DEG,
        "a_pose_shoulder_forward_angle_deg": A_POSE_SHOULDER_FORWARD_ANGLE_DEG,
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
        romp_model = _build_romp_model(config)
    except Exception as e:
        return BodyModelFitResult(
            None,
            "failed",
            ["ROMP init failed", str(e)],
            extra,
        )

    try:
        best = None
        best_score = -1e9

        for frame_rgb in frames_rgb:
            # ROMP expects BGR input (cv2.imread convention).
            frame_bgr = frame_rgb[:, :, ::-1]
            out = romp_model(frame_bgr)

            score = 0.0
            if isinstance(out, dict):
                if "scores" in out and out["scores"] is not None:
                    score = float(np.max(out["scores"]))
                elif "center_confs" in out and out["center_confs"] is not None:
                    score = float(np.max(out["center_confs"]))

            if score > best_score:
                best_score = score
                best = out

        extra["best_score"] = best_score

        if best is None:
            return BodyModelFitResult(None, "failed", ["ROMP returned no result"], extra)
        if not isinstance(best, dict):
            return BodyModelFitResult(None, "failed", [f"Unexpected ROMP output type: {type(best)}"], extra)

        verts_np, faces_np = _extract_mesh_from_romp_output(best)

        if verts_np is not None and faces_np is None:
            faces_np = _load_smpl_faces_fallback()

        if verts_np is None or faces_np is None:
            # Common if SMPL files were not prepared in ~/.romp.
            warnings.append(_romp_smpl_help_warning())
            return BodyModelFitResult(None, "failed", ["No verts/faces found", *warnings], extra)

        if verts_np.ndim == 3:
            verts_np = verts_np[0]
        if faces_np.ndim == 3:
            faces_np = faces_np[0]

        # ROMP outputs vertices in camera coordinates where Y points down,
        # so the model comes out head-down. Flip Y to stand upright.
        verts_np[:, 1] *= -1
        # Flipping one axis is a reflection, which reverses face winding.
        # Swap the last two vertex indices per face to restore correct normals.
        faces_np = faces_np[:, [0, 2, 1]]

        write_obj(output_mesh_path, verts_np, faces_np)

        joints = None
        for k in ("joints", "smpl_joints", "joints3d", "kp_3d", "kps3d", "keypoints_3d"):
            if k in best and best[k] is not None:
                joints = best[k]
                break

        posed_verts_np, posed_faces_np = _orient_mesh_upright(verts_np, faces_np)
        if posed_mesh_path is not None:
            write_obj(posed_mesh_path, posed_verts_np, posed_faces_np)
            extra["posed_mesh_path"] = str(posed_mesh_path)

        if joints is not None:
            posed_joints_np = _orient_joints_upright(np.asarray(joints))
            extra["romp_joints_xyz_posed"] = posed_joints_np.tolist()

        try:
            apose_verts_np, apose_faces_np, apose_joints_np, apose_thetas_np = generate_apose_from_romp_output(
                best,
                romp_model.smpl_parser.smpl_model,
                shoulder_angle_deg=A_POSE_SHOULDER_ANGLE_DEG,
                shoulder_forward_angle_deg=A_POSE_SHOULDER_FORWARD_ANGLE_DEG,
            )
        except Exception as e:
            return BodyModelFitResult(
                None,
                "failed",
                [f"A-pose mesh generation failed: {e}"],
                extra,
            )

        apose_verts_np, apose_faces_np = _orient_mesh_upright(apose_verts_np, apose_faces_np)
        apose_joints_np = _orient_joints_upright(apose_joints_np)

        write_obj(output_mesh_path, apose_verts_np, apose_faces_np)
        extra["primary_mesh_path"] = str(output_mesh_path)
        extra["smpl_thetas_apose"] = apose_thetas_np[0].tolist()
        extra["romp_joints_xyz"] = apose_joints_np.tolist()

        return BodyModelFitResult(
            output_mesh_path,
            "success",
            warnings,
            extra,
        )

    except Exception as e:
        message = str(e)
        if "prepare SMPL model files" in message or "SMPL" in message:
            return BodyModelFitResult(
                None,
                "failed",
                [message, _romp_smpl_help_warning()],
                extra,
            )
        return BodyModelFitResult(None, "failed", [message], extra)
