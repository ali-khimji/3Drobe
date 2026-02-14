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

    # Circumference slices (strict first, bounded fallback widening).
    slice_meta: Dict[str, Dict[str, Any]] = {}

    def slice_at(name: str, rel_y: float) -> float:
        center_y = y_min + rel_y * height_mm
        val, meta = _slice_circumference_mm_adaptive(
            verts_mm=verts_mm,
            center_y=center_y,
            base_thickness_mm=8.0,
            min_points=10,
            max_thickness_mm=24.0,
        )
        slice_meta[name] = meta
        if meta["used_fallback"]:
            warnings.append(
                f"{name} slice fallback used: thickness {meta['used_thickness_mm']:.1f} mm "
                f"(points={meta['num_points']})"
            )
        return val

    measurements["chest_circumference_mm"] = slice_at("chest", 0.75)
    measurements["stomach_circumference_mm"] = slice_at("stomach", 0.65)
    measurements["waist_circumference_mm"] = slice_at("waist", 0.60)
    measurements["hips_circumference_mm"] = slice_at("hips", 0.50)
    measurements["thigh_circumference_mm"] = slice_at("thigh", 0.40)
    measurements["knee_circumference_mm"] = slice_at("knee", 0.27)
    measurements["trouser_bottom_circumference_mm"] = slice_at("trouser_bottom", 0.06)
    measurements["collar_circumference_mm"] = slice_at("collar", 0.88)
    extra["slice_meta"] = slice_meta

    if romp_joints_xyz is not None and scale_factor_mesh_units_to_mm:
        joints_mm = np.asarray(romp_joints_xyz) * float(scale_factor_mesh_units_to_mm)

        idx = _guess_joint_indices(joints_mm.shape[0])

        # Localized limb/neck slices reduce major overestimation from whole-body hull slices.
        left_thigh_center = 0.5 * (joints_mm[idx["l_hip"]] + joints_mm[idx["l_knee"]])
        left_knee_center = joints_mm[idx["l_knee"]]
        left_ankle_center = joints_mm[idx["l_ankle"]]
        shoulder_mid = 0.5 * (
            joints_mm[idx["l_shoulder"]] + joints_mm[idx["r_shoulder"]]
        )
        neck_y = float(shoulder_mid[1] + 0.01 * height_mm)
        collar_center_xz = shoulder_mid[[0, 2]]

        localized = {
            "thigh_circumference_mm": (
                float(left_thigh_center[1]),
                left_thigh_center[[0, 2]],
                0.09 * height_mm,
            ),
            "knee_circumference_mm": (
                float(left_knee_center[1]),
                left_knee_center[[0, 2]],
                0.07 * height_mm,
            ),
            "trouser_bottom_circumference_mm": (
                float(left_ankle_center[1]),
                left_ankle_center[[0, 2]],
                0.06 * height_mm,
            ),
            "collar_circumference_mm": (
                neck_y,
                collar_center_xz,
                0.08 * height_mm,
            ),
        }

        for key, (cy, cxz, radius) in localized.items():
            val, meta = _slice_circumference_mm_adaptive(
                verts_mm=verts_mm,
                center_y=cy,
                base_thickness_mm=8.0,
                min_points=10,
                max_thickness_mm=24.0,
                center_xz=np.asarray(cxz, dtype=np.float64),
                radius_mm=float(radius),
            )
            measurements[key] = val
            slice_meta[f"{key}_localized"] = meta
            if meta["used_fallback"]:
                warnings.append(
                    f"{key} localized slice fallback used: thickness {meta['used_thickness_mm']:.1f} mm "
                    f"(points={meta['num_points']})"
                )

        measurements["shoulder_width_mm"] = _dist(
            joints_mm[idx["l_shoulder"]],
            joints_mm[idx["r_shoulder"]],
        )

        measurements["sleeve_length_mm"] = (
            _dist(joints_mm[idx["l_shoulder"]], joints_mm[idx["l_elbow"]])
            + _dist(joints_mm[idx["l_elbow"]], joints_mm[idx["l_wrist"]])
        )

        trouser_length = (
            _dist(joints_mm[idx["l_hip"]], joints_mm[idx["l_knee"]])
            + _dist(joints_mm[idx["l_knee"]], joints_mm[idx["l_ankle"]])
        )

        inseam_length = (
            _dist(joints_mm[idx["pelvis"]], joints_mm[idx["l_knee"]])
            + _dist(joints_mm[idx["l_knee"]], joints_mm[idx["l_ankle"]])
        )

        if inseam_length > trouser_length:
            warnings.append("Inseam exceeded trouser length; swapped values to enforce invariant.")
            trouser_length, inseam_length = inseam_length, trouser_length

        measurements["trouser_length_mm"] = trouser_length
        measurements["inseam_length_mm"] = inseam_length

        knee_mid = 0.5 * (
            joints_mm[idx["l_knee"]] + joints_mm[idx["r_knee"]]
        )

        measurements["jacket_length_mm"] = abs(
            float(shoulder_mid[1] - knee_mid[1])
        )

        # Fork/rise is approximated as outseam - inseam to keep scale realistic.
        measurements["fork_mm"] = max(0.0, measurements["trouser_length_mm"] - measurements["inseam_length_mm"])
    else:
        warnings.append("Joint-based measurements skipped (missing ROMP joints or scale factor)")

    return TailorMeasurementsResult(
        "success",
        warnings,
        extra,
        measurements,
    )


def _dist(a, b):
    return float(np.linalg.norm(np.asarray(a) - np.asarray(b)))


def _slice_circumference_mm_adaptive(
    verts_mm,
    center_y,
    base_thickness_mm,
    min_points,
    max_thickness_mm,
    center_xz=None,
    radius_mm=None,
):
    widths = [
        float(base_thickness_mm),
        float(base_thickness_mm) * 1.5,
        float(base_thickness_mm) * 2.0,
        float(max_thickness_mm),
    ]
    widths = sorted({w for w in widths if w > 0 and w <= float(max_thickness_mm)})
    if not widths:
        widths = [float(base_thickness_mm)]

    last_n = 0
    for thickness in widths:
        perim, n = _slice_circumference_mm(
            verts_mm,
            center_y,
            thickness,
            center_xz=center_xz,
            radius_mm=radius_mm,
        )
        last_n = n
        if n >= int(min_points):
            return perim, {
                "used_thickness_mm": float(thickness),
                "num_points": int(n),
                "used_fallback": bool(thickness > float(base_thickness_mm)),
            }

    raise RuntimeError(
        f"Too few points in slice band at y={center_y:.2f} (n={last_n}, "
        f"base={base_thickness_mm:.1f}mm, max={max_thickness_mm:.1f}mm)"
    )


def _slice_circumference_mm(verts_mm, center_y, thickness_mm, center_xz=None, radius_mm=None):
    half = 0.5 * thickness_mm
    mask = (verts_mm[:, 1] >= center_y - half) & (
        verts_mm[:, 1] <= center_y + half
    )
    pts = verts_mm[mask][:, [0, 2]]
    if center_xz is not None and radius_mm is not None and radius_mm > 0:
        d = np.linalg.norm(pts - np.asarray(center_xz, dtype=np.float64).reshape(1, 2), axis=1)
        pts = pts[d <= float(radius_mm)]
    if pts.shape[0] < 3:
        return 0.0, int(pts.shape[0])
    hull = _convex_hull(pts)
    return _perimeter(hull), int(pts.shape[0])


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
