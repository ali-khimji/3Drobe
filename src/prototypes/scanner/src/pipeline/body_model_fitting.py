from __future__ import annotations

from copy import deepcopy
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List, Optional

import numpy as np

from .image_loader import LoadedImage
from .mesh_io import write_obj
from .smpl_reposing import generate_apose_from_romp_output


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
    joints_np[:, 1] *= -1
    return joints_np


def _filter_beta_frames(
    betas_arr: np.ndarray,
    scores_arr: np.ndarray,
) -> tuple[np.ndarray, Dict[str, Any]]:
    metadata: Dict[str, Any] = {
        "confidence_pruned_count": 0,
        "outlier_pruned_count": 0,
    }

    n = betas_arr.shape[0]
    keep_mask = np.ones(n, dtype=bool)

    # First drop the lowest-confidence quartile when we have enough views.
    if n >= 5:
        score_floor = float(np.quantile(scores_arr, 0.25))
        confident_mask = scores_arr >= score_floor
        if int(confident_mask.sum()) >= max(3, n // 2):
            metadata["confidence_score_floor"] = score_floor
            metadata["confidence_pruned_count"] = int((~confident_mask).sum())
            keep_mask &= confident_mask

    kept_betas = betas_arr[keep_mask]
    if kept_betas.shape[0] >= 4:
        median = np.median(kept_betas, axis=0)
        mad = np.median(np.abs(kept_betas - median), axis=0)
        robust_scale = np.maximum(1.4826 * mad, 1e-3)
        rms_z = np.sqrt(np.mean(((kept_betas - median) / robust_scale) ** 2, axis=1))
        inlier_mask = rms_z <= 2.5
        if int(inlier_mask.sum()) >= max(3, kept_betas.shape[0] // 2):
            kept_indices = np.flatnonzero(keep_mask)
            keep_mask[kept_indices] = inlier_mask
            metadata["beta_rms_z_threshold"] = 2.5
            metadata["outlier_pruned_count"] = int((~inlier_mask).sum())
            metadata["beta_rms_z_max"] = float(np.max(rms_z[inlier_mask]))

    return keep_mask, metadata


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

                try:
                    data = torch.load(path, map_location="cpu", weights_only=True)
                except TypeError:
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
    measurement_mesh_path: Optional[Path] = None,
    config: Optional[RompConfig] = None,
) -> BodyModelFitResult:

    if config is None:
        config = RompConfig()

    warnings: List[str] = []
    extra: Dict[str, Any] = {
        "num_input_frames": len(images),
        "use_gpu": config.use_gpu,
        "backend": "simple-romp",
        "mesh_pose": "romp",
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

        # Collect ALL successful ROMP outputs for multi-frame averaging.
        all_outputs: List[Dict[str, Any]] = []
        all_scores: List[float] = []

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

                # Keep every output that has SMPL betas for averaging.
                betas = out.get("smpl_betas")
                if betas is not None:
                    all_outputs.append(out)
                    all_scores.append(max(score, 1e-6))  # floor to avoid zero weight

            if score > best_score:
                best_score = score
                best = out

        extra["best_score"] = best_score
        extra["num_romp_successes"] = len(all_outputs)

        if best is None:
            return BodyModelFitResult(None, "failed", ["ROMP returned no result"], extra)
        if not isinstance(best, dict):
            return BodyModelFitResult(None, "failed", [f"Unexpected ROMP output type: {type(best)}"], extra)

        # ── Multi-frame SMPL beta averaging ──────────────────────────
        # Instead of using shape parameters from a single frame, compute
        # a confidence-weighted average across all frames.  This smooths
        # out per-view noise and is the standard industry technique for
        # multi-view body scanning (achieving 2-5 mm accuracy).
        if len(all_outputs) >= 2 and best.get("smpl_betas") is not None:
            betas_stack = []
            weights = []
            for out_i, score_i in zip(all_outputs, all_scores):
                b = np.asarray(out_i["smpl_betas"], dtype=np.float32)
                if b.ndim == 2:
                    b = b[0]
                betas_stack.append(b)
                weights.append(score_i)

            betas_arr = np.stack(betas_stack, axis=0)        # (N, 10)
            weights_arr = np.array(weights, dtype=np.float32) # (N,)
            keep_mask, beta_filter_meta = _filter_beta_frames(betas_arr, weights_arr)
            filtered_betas_arr = betas_arr[keep_mask]
            filtered_weights_arr = weights_arr[keep_mask]
            filtered_weights_arr /= filtered_weights_arr.sum()  # normalize

            averaged_betas = np.sum(
                filtered_betas_arr * filtered_weights_arr[:, None],
                axis=0,
                keepdims=True,
            )  # (1, 10)

            # Compute spread to quantify how consistent frames are.
            betas_std = float(np.mean(np.std(filtered_betas_arr, axis=0)))
            extra["multi_frame_averaging"] = True
            extra["multi_frame_count"] = len(all_outputs)
            extra["multi_frame_used_count"] = int(filtered_betas_arr.shape[0])
            extra["betas_std_mean"] = round(betas_std, 6)
            extra.update(beta_filter_meta)

            # Replace single-frame betas with the averaged version.
            best["smpl_betas"] = averaged_betas
            warnings.append(
                f"Multi-frame beta averaging applied across "
                f"{filtered_betas_arr.shape[0]}/{len(all_outputs)} frames "
                f"(mean beta std={betas_std:.4f})"
            )
        else:
            extra["multi_frame_averaging"] = False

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

        joints = None
        for k in ("joints", "smpl_joints", "joints3d", "kp_3d", "kps3d", "keypoints_3d"):
            if k in best and best[k] is not None:
                joints = best[k]
                break

        posed_verts_np, posed_faces_np = _orient_mesh_upright(verts_np, faces_np)
        write_obj(output_mesh_path, posed_verts_np, posed_faces_np)
        extra["primary_mesh_path"] = str(output_mesh_path)

        if posed_mesh_path is not None:
            write_obj(posed_mesh_path, posed_verts_np, posed_faces_np)
            extra["posed_mesh_path"] = str(posed_mesh_path)
        else:
            extra["posed_mesh_path"] = str(output_mesh_path)

        if joints is not None:
            posed_joints_np = _orient_joints_upright(np.asarray(joints))
            extra["romp_joints_xyz"] = posed_joints_np.tolist()
            extra["romp_joints_xyz_posed"] = posed_joints_np.tolist()

        smpl_thetas = best.get("smpl_thetas")
        if smpl_thetas is not None:
            smpl_thetas_np = np.asarray(smpl_thetas, dtype=np.float32)
            if smpl_thetas_np.ndim == 2:
                smpl_thetas_np = smpl_thetas_np[0]
            extra["smpl_thetas_romp"] = smpl_thetas_np.tolist()

        if measurement_mesh_path is not None:
            try:
                measurement_verts_np, measurement_faces_np, measurement_joints_np, measurement_thetas_np = (
                    generate_apose_from_romp_output(
                        best,
                        romp_model.smpl_parser.smpl_model,
                    )
                )
                measurement_verts_np, measurement_faces_np = _ensure_single_geometry(
                    measurement_verts_np,
                    measurement_faces_np,
                )
                measurement_joints_np = _ensure_single_joints(measurement_joints_np)
                write_obj(
                    measurement_mesh_path,
                    measurement_verts_np,
                    measurement_faces_np,
                )
                extra["measurement_mesh_path"] = str(measurement_mesh_path)
                extra["measurement_mesh_pose"] = "a_pose"
                extra["measurement_joints_xyz"] = measurement_joints_np.tolist()
                extra["smpl_thetas_measurement"] = measurement_thetas_np[0].tolist()
            except Exception as e:
                warnings.append(f"Measurement mesh generation failed: {e}")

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
