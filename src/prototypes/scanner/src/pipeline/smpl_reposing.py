from __future__ import annotations

import math
from typing import Any, Dict

import numpy as np


# Lower the arms from a near-T-pose to a reference A-pose with the arms angled down by this amount.
A_POSE_SHOULDER_ANGLE_DEG = 61.0
# Bring both arms slightly in front of the torso instead of swept back.
LEFT_A_POSE_SHOULDER_FORWARD_ANGLE_DEG = 7.0
RIGHT_A_POSE_SHOULDER_FORWARD_ANGLE_DEG = 4.0
A_POSE_ELBOW_BEND_ANGLE_DEG = 13.0
_SMPL_THETAS_DIM = 72
_SMPL_BETAS_DIM = 10
_LEFT_SHOULDER_JOINT_IDX = 16
_RIGHT_SHOULDER_JOINT_IDX = 17
_LEFT_ELBOW_JOINT_IDX = 18
_RIGHT_ELBOW_JOINT_IDX = 19


def _ensure_batch_vector(values: Any, expected_dim: int, name: str) -> np.ndarray:
    arr = np.asarray(values, dtype=np.float32)
    if arr.ndim == 1:
        arr = arr[None, :]
    if arr.ndim != 2 or arr.shape[1] != expected_dim:
        raise ValueError(
            f"Expected {name} shape (N,{expected_dim}) or ({expected_dim},), got {arr.shape}"
        )
    return arr


def build_apose_thetas(
    smpl_thetas: Any,
    shoulder_angle_deg: float = A_POSE_SHOULDER_ANGLE_DEG,
    left_shoulder_forward_angle_deg: float = LEFT_A_POSE_SHOULDER_FORWARD_ANGLE_DEG,
    right_shoulder_forward_angle_deg: float = RIGHT_A_POSE_SHOULDER_FORWARD_ANGLE_DEG,
    elbow_bend_angle_deg: float = A_POSE_ELBOW_BEND_ANGLE_DEG,
) -> np.ndarray:
    _ensure_batch_vector(smpl_thetas, _SMPL_THETAS_DIM, "smpl_thetas")

    apose_thetas = np.zeros((1, _SMPL_THETAS_DIM), dtype=np.float32)
    shoulder_angle_rad = math.radians(float(shoulder_angle_deg))
    left_shoulder_forward_angle_rad = math.radians(float(left_shoulder_forward_angle_deg))
    right_shoulder_forward_angle_rad = math.radians(float(right_shoulder_forward_angle_deg))
    elbow_bend_angle_rad = math.radians(float(elbow_bend_angle_deg))

    # The shoulder Y axes are mirrored, so we use opposite signs to swing
    # both arms slightly forward in the global frame.
    apose_thetas[0, _LEFT_SHOULDER_JOINT_IDX * 3 + 1] = -left_shoulder_forward_angle_rad
    apose_thetas[0, _LEFT_SHOULDER_JOINT_IDX * 3 + 2] = -shoulder_angle_rad
    apose_thetas[0, _RIGHT_SHOULDER_JOINT_IDX * 3 + 1] = right_shoulder_forward_angle_rad
    apose_thetas[0, _RIGHT_SHOULDER_JOINT_IDX * 3 + 2] = shoulder_angle_rad
    apose_thetas[0, _LEFT_ELBOW_JOINT_IDX * 3 + 1] = -elbow_bend_angle_rad
    apose_thetas[0, _RIGHT_ELBOW_JOINT_IDX * 3 + 1] = elbow_bend_angle_rad

    return apose_thetas


def generate_apose_from_romp_output(
    best: Dict[str, Any],
    smpl_model: Any,
    shoulder_angle_deg: float = A_POSE_SHOULDER_ANGLE_DEG,
    left_shoulder_forward_angle_deg: float = LEFT_A_POSE_SHOULDER_FORWARD_ANGLE_DEG,
    right_shoulder_forward_angle_deg: float = RIGHT_A_POSE_SHOULDER_FORWARD_ANGLE_DEG,
    elbow_bend_angle_deg: float = A_POSE_ELBOW_BEND_ANGLE_DEG,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    try:
        import torch
    except ImportError as e:
        raise RuntimeError("PyTorch is required to generate an A-pose mesh.") from e

    smpl_betas = best.get("smpl_betas")
    smpl_thetas = best.get("smpl_thetas")
    if smpl_betas is None or smpl_thetas is None:
        raise ValueError("ROMP output is missing smpl_betas and/or smpl_thetas.")

    betas_np = _ensure_batch_vector(smpl_betas, _SMPL_BETAS_DIM, "smpl_betas")
    apose_thetas_np = build_apose_thetas(
        smpl_thetas,
        shoulder_angle_deg=shoulder_angle_deg,
        left_shoulder_forward_angle_deg=left_shoulder_forward_angle_deg,
        right_shoulder_forward_angle_deg=right_shoulder_forward_angle_deg,
        elbow_bend_angle_deg=elbow_bend_angle_deg,
    )

    device = getattr(smpl_model.v_template, "device", None)
    if device is None:
        raise RuntimeError("Could not determine SMPL model device for A-pose generation.")

    betas_t = torch.as_tensor(betas_np, dtype=torch.float32, device=device)
    apose_thetas_t = torch.as_tensor(apose_thetas_np, dtype=torch.float32, device=device)

    with torch.no_grad():
        verts_t, joints_t, faces_t = smpl_model(betas_t, apose_thetas_t, root_align=False)

    verts_np = verts_t.detach().cpu().numpy()
    joints_np = joints_t.detach().cpu().numpy()
    if hasattr(faces_t, "detach"):
        faces_np = faces_t.detach().cpu().numpy()
    else:
        faces_np = np.asarray(faces_t)

    return verts_np, faces_np, joints_np, apose_thetas_np
