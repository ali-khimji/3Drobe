from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Optional

import numpy as np

from .mesh_io import read_obj


@dataclass
class TailorMeasurementsResult:
    status: str
    warnings: list[str]
    extra: Dict[str, Any]
    measurements_mm: Optional[Dict[str, float]]


def compute_tailor_measurements_from_mesh_and_joints(
    normalized_obj_path: Path,
    romp_joints_xyz: Optional[np.ndarray],
    scale_factor_mesh_units_to_mm: Optional[float],
    debug_dir: Optional[Path] = None,
) -> TailorMeasurementsResult:

    warnings: list[str] = []
    extra: Dict[str, Any] = {}

    verts_mm, _ = read_obj(normalized_obj_path)

    if verts_mm.shape[0] == 0:
        return TailorMeasurementsResult("failed", ["No mesh vertices"], extra, None)

    y_min = float(np.min(verts_mm[:, 1]))
    y_max = float(np.max(verts_mm[:, 1]))
    height_mm = float(y_max - y_min)

    measurements: Dict[str, float] = {
        "height_mm": height_mm
    }

    # Circumference slices
    def slice_at(rel_y):
        return _slice_circumference_mm(
            verts_mm,
            y_min + rel_y * height_mm,
            8.0,
        )

    measurements["chest_circumference_mm"] = slice_at(0.75)
    measurements["stomach_circumference_mm"] = slice_at(0.65)
    measurements["waist_circumference_mm"] = slice_at(0.60)
    measurements["hips_circumference_mm"] = slice_at(0.50)
    measurements["thigh_circumference_mm"] = slice_at(0.40)
    measurements["knee_circumference_mm"] = slice_at(0.27)
    measurements["trouser_bottom_circumference_mm"] = slice_at(0.06)
    measurements["collar_circumference_mm"] = slice_at(0.88)

    if romp_joints_xyz is not None and scale_factor_mesh_units_to_mm:
        joints_mm = np.asarray(romp_joints_xyz) * float(scale_factor_mesh_units_to_mm)

        idx = _guess_joint_indices(joints_mm.shape[0])

        measurements["shoulder_width_mm"] = _dist(
            joints_mm[idx["l_shoulder"]],
            joints_mm[idx["r_shoulder"]],
        )

        measurements["sleeve_length_mm"] = (
            _dist(joints_mm[idx["l_shoulder"]], joints_mm[idx["l_elbow"]])
            + _dist(joints_mm[idx["l_elbow"]], joints_mm[idx["l_wrist"]])
        )

        measurements["trouser_length_mm"] = (
            _dist(joints_mm[idx["l_hip"]], joints_mm[idx["l_knee"]])
            + _dist(joints_mm[idx["l_knee"]], joints_mm[idx["l_ankle"]])
        )

        measurements["inseam_length_mm"] = (
            _dist(joints_mm[idx["pelvis"]], joints_mm[idx["l_knee"]])
            + _dist(joints_mm[idx["l_knee"]], joints_mm[idx["l_ankle"]])
        )

        shoulder_mid = 0.5 * (
            joints_mm[idx["l_shoulder"]] + joints_mm[idx["r_shoulder"]]
        )
        knee_mid = 0.5 * (
            joints_mm[idx["l_knee"]] + joints_mm[idx["r_knee"]]
        )

        measurements["jacket_length_mm"] = abs(
            float(shoulder_mid[1] - knee_mid[1])
        )

        waist_y = y_min + 0.60 * height_mm
        measurements["fork_mm"] = 2.0 * abs(
            float(waist_y - joints_mm[idx["pelvis"]][1])
        )

    return TailorMeasurementsResult(
        "success",
        warnings,
        extra,
        measurements,
    )


def _dist(a, b):
    return float(np.linalg.norm(np.asarray(a) - np.asarray(b)))


def _slice_circumference_mm(verts_mm, center_y, thickness_mm):
    half = 0.5 * thickness_mm
    mask = (verts_mm[:, 1] >= center_y - half) & (
        verts_mm[:, 1] <= center_y + half
    )
    pts = verts_mm[mask][:, [0, 2]]
    hull = _convex_hull(pts)
    return _perimeter(hull)


def _perimeter(points):
    if len(points) < 2:
        return 0.0
    return float(
        np.sum(np.linalg.norm(points[1:] - points[:-1], axis=1))
        + np.linalg.norm(points[0] - points[-1])
    )


def _convex_hull(points):
    pts = np.asarray(points)
    pts = pts[np.lexsort((pts[:, 1], pts[:, 0]))]

    def cross(o, a, b):
        return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])

    lower = []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)

    upper = []
    for p in reversed(pts):
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)

    return np.array(lower[:-1] + upper[:-1])


def _guess_joint_indices(n):
    return {
        "pelvis": 0,
        "l_hip": 1,
        "r_hip": 2,
        "l_knee": 4,
        "r_knee": 5,
        "l_ankle": 7,
        "r_ankle": 8,
        "l_shoulder": 16,
        "r_shoulder": 17,
        "l_elbow": 18,
        "r_elbow": 19,
        "l_wrist": 20,
        "r_wrist": 21,
    }
