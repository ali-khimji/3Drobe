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


# ---------------------------------------------------------------------------
# SMPL 24-joint layout (standard for ROMP / SMPL / SMPL-X body models)
# ---------------------------------------------------------------------------
# 0:  Pelvis          12: Neck
# 1:  L_Hip           13: L_Collar (clavicle)
# 2:  R_Hip           14: R_Collar (clavicle)
# 3:  Spine1 (lumbar) 15: Head / Jaw
# 4:  L_Knee          16: L_Shoulder
# 5:  R_Knee          17: R_Shoulder
# 6:  Spine2 (thorax) 18: L_Elbow
# 7:  L_Ankle         19: R_Elbow
# 8:  R_Ankle         20: L_Wrist
# 9:  Spine3 (chest)  21: R_Wrist
# 10: L_Foot          22: L_Hand
# 11: R_Foot          23: R_Hand
# ---------------------------------------------------------------------------

_SMPL_JOINT_MAP = {
    "pelvis": 0,
    "l_hip": 1,
    "r_hip": 2,
    "spine1": 3,       # lumbar — near navel / natural waist
    "l_knee": 4,
    "r_knee": 5,
    "spine2": 6,       # thoracic — mid-torso / diaphragm
    "l_ankle": 7,
    "r_ankle": 8,
    "spine3": 9,       # upper thorax — chest / armpit level
    "l_foot": 10,
    "r_foot": 11,
    "neck": 12,
    "l_collar": 13,
    "r_collar": 14,
    "head": 15,
    "l_shoulder": 16,
    "r_shoulder": 17,
    "l_elbow": 18,
    "r_elbow": 19,
    "l_wrist": 20,
    "r_wrist": 21,
}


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
        "height_mm": height_mm,
    }

    # Multi-slice offset: ~1.5% of body height (~26 mm for 175 cm person).
    # Taking 3 parallel slices and aggregating reduces noise from single-slice
    # sampling on a discrete mesh.
    multi_slice_offset = 0.015 * height_mm

    slice_meta: Dict[str, Dict[str, Any]] = {}

    # ------------------------------------------------------------------
    # Helper: multi-slice circumference with aggregation strategy
    # ------------------------------------------------------------------
    def _multi_slice(
        name: str,
        center_y: float,
        strategy: str = "avg",
        center_xz: Optional[np.ndarray] = None,
        radius_mm: Optional[float] = None,
    ) -> float:
        """
        Take 3 horizontal slices (center ± offset) and aggregate:
          "min"  → narrowest  (waist)
          "max"  → fullest    (chest, hips)
          "avg"  → average    (collar, limbs)
        """
        offsets = [-multi_slice_offset, 0.0, multi_slice_offset]
        values: list[float] = []

        for i, off in enumerate(offsets):
            cy = center_y + off
            try:
                val, meta = _slice_circumference_mm_adaptive(
                    verts_mm=verts_mm,
                    center_y=cy,
                    base_thickness_mm=8.0,
                    min_points=10,
                    max_thickness_mm=24.0,
                    center_xz=center_xz,
                    radius_mm=radius_mm,
                )
                values.append(val)
                if i == 1:  # record metadata for the center slice
                    slice_meta[name] = meta
                    if meta["used_fallback"]:
                        warnings.append(
                            f"{name} slice fallback: thickness "
                            f"{meta['used_thickness_mm']:.1f} mm "
                            f"(points={meta['num_points']})"
                        )
            except RuntimeError:
                pass  # skip slices that fail (edge of mesh)

        if not values:
            raise RuntimeError(f"All 3 slices failed for '{name}'")

        if strategy == "min":
            return min(values)
        elif strategy == "max":
            return max(values)
        return float(np.mean(values))

    def _multi_slice_with_fallback(
        name: str,
        center_y: float,
        strategy: str = "avg",
        center_xz: Optional[np.ndarray] = None,
        radius_mm: Optional[float] = None,
    ) -> float:
        if center_xz is None or radius_mm is None:
            return _multi_slice(name, center_y, strategy)

        try:
            return _multi_slice(
                name,
                center_y,
                strategy,
                center_xz=center_xz,
                radius_mm=radius_mm,
            )
        except RuntimeError:
            warnings.append(f"{name} localized slice failed; falling back to global slice")
            return _multi_slice(name, center_y, strategy)

    # ------------------------------------------------------------------
    # JOINT-BASED PATH (preferred — anatomically correct positions)
    # ------------------------------------------------------------------
    if romp_joints_xyz is not None and scale_factor_mesh_units_to_mm:
        joints_mm = np.asarray(romp_joints_xyz, dtype=np.float64) * float(
            scale_factor_mesh_units_to_mm
        )
        n_joints = joints_mm.shape[0]
        idx = _resolve_joint_indices(n_joints)
        extra["joint_based_slicing"] = True
        extra["n_joints"] = n_joints

        shoulder_mid = 0.5 * (
            joints_mm[idx["l_shoulder"]] + joints_mm[idx["r_shoulder"]]
        )
        pelvis_mid = 0.5 * (
            joints_mm[idx["l_hip"]] + joints_mm[idx["r_hip"]]
        )
        shoulder_width_mm = _dist(
            joints_mm[idx["l_shoulder"]],
            joints_mm[idx["r_shoulder"]],
        )
        hip_width_mm = _dist(
            joints_mm[idx["l_hip"]],
            joints_mm[idx["r_hip"]],
        )

        has_spine = all(
            k in idx for k in ("spine1", "spine2", "spine3", "neck")
        )

        # ---- Determine anatomical Y positions for torso slices ----------
        if has_spine:
            # spine3 → chest level (fullest part of upper torso)
            chest_y = float(joints_mm[idx["spine3"]][1])
            # spine1 → natural waist (navel level)
            waist_y = float(joints_mm[idx["spine1"]][1])
            # Average of L/R hip joints → hip / seat level
            hip_y = 0.5 * float(
                joints_mm[idx["l_hip"]][1] + joints_mm[idx["r_hip"]][1]
            )
            # Stomach: midway between waist and hips
            stomach_y = 0.5 * (waist_y + hip_y)
            # Neck/collar: at the neck joint
            neck_y_joint = float(joints_mm[idx["neck"]][1])
        else:
            # Fallback to fixed ratios when spine joints are missing
            warnings.append(
                "Spine joints unavailable; using fixed height ratios for "
                "torso slice positions"
            )
            chest_y = y_min + 0.75 * height_mm
            waist_y = y_min + 0.60 * height_mm
            hip_y = y_min + 0.50 * height_mm
            stomach_y = y_min + 0.65 * height_mm
            neck_y_joint = y_min + 0.88 * height_mm

        chest_center_xz = (
            0.5 * (
                joints_mm[idx["spine3"]][[0, 2]] + shoulder_mid[[0, 2]]
            )
            if has_spine
            else shoulder_mid[[0, 2]]
        )
        waist_center_xz = (
            joints_mm[idx["spine1"]][[0, 2]]
            if has_spine
            else pelvis_mid[[0, 2]]
        )
        hip_center_xz = pelvis_mid[[0, 2]]
        stomach_center_xz = 0.5 * (waist_center_xz + hip_center_xz)

        torso_base_width_mm = max(shoulder_width_mm, hip_width_mm, 180.0)
        chest_radius_mm = max(0.72 * torso_base_width_mm, 135.0)
        waist_radius_mm = max(0.62 * torso_base_width_mm, 125.0)
        hip_radius_mm = max(0.78 * torso_base_width_mm, 145.0)

        extra["slice_positions_mm"] = {
            "chest_y": chest_y,
            "waist_y": waist_y,
            "hip_y": hip_y,
            "stomach_y": stomach_y,
            "neck_y": neck_y_joint,
            "source": "joints" if has_spine else "fixed_ratios",
        }
        extra["slice_windows_mm"] = {
            "chest_radius_mm": chest_radius_mm,
            "waist_radius_mm": waist_radius_mm,
            "hip_radius_mm": hip_radius_mm,
        }

        # ---- Torso circumferences (multi-slice) -------------------------
        measurements["chest_circumference_mm"] = _multi_slice_with_fallback(
            "chest",
            chest_y,
            "avg",
            center_xz=chest_center_xz,
            radius_mm=chest_radius_mm,
        )
        measurements["stomach_circumference_mm"] = _multi_slice_with_fallback(
            "stomach",
            stomach_y,
            "avg",
            center_xz=stomach_center_xz,
            radius_mm=waist_radius_mm,
        )
        measurements["waist_circumference_mm"] = _multi_slice_with_fallback(
            "waist",
            waist_y,
            "min",
            center_xz=waist_center_xz,
            radius_mm=waist_radius_mm,
        )
        measurements["hips_circumference_mm"] = _multi_slice_with_fallback(
            "hips",
            hip_y,
            "avg",
            center_xz=hip_center_xz,
            radius_mm=hip_radius_mm,
        )

        # ---- Localized limb / neck circumferences -----------------------
        # Bilateral averaging: measure both sides, take mean.
        collar_center_xz = shoulder_mid[[0, 2]]
        collar_radius_mm = max(0.18 * shoulder_width_mm, 45.0)
        if "l_collar" in idx and "r_collar" in idx:
            collar_mid = 0.5 * (
                joints_mm[idx["l_collar"]] + joints_mm[idx["r_collar"]]
            )
            collar_center_xz = collar_mid[[0, 2]]
            neck_y_joint = float(collar_mid[1])
            collar_radius_mm = max(
                0.45
                * _dist(
                    joints_mm[idx["l_collar"]],
                    joints_mm[idx["r_collar"]],
                ),
                45.0,
            )

        # Collar / neck
        measurements["collar_circumference_mm"] = _multi_slice_with_fallback(
            "collar",
            neck_y_joint,
            "avg",
            center_xz=collar_center_xz,
            radius_mm=collar_radius_mm,
        )

        # Thigh (bilateral)
        l_thigh_mid = 0.5 * (
            joints_mm[idx["l_hip"]] + joints_mm[idx["l_knee"]]
        )
        r_thigh_mid = 0.5 * (
            joints_mm[idx["r_hip"]] + joints_mm[idx["r_knee"]]
        )
        measurements["thigh_circumference_mm"] = _bilateral_circumference(
            verts_mm,
            l_thigh_mid,
            r_thigh_mid,
            radius_frac=0.09,
            height_mm=height_mm,
            warnings=warnings,
            name="thigh",
            slice_meta=slice_meta,
        )

        # Knee (bilateral)
        measurements["knee_circumference_mm"] = _bilateral_circumference(
            verts_mm,
            joints_mm[idx["l_knee"]],
            joints_mm[idx["r_knee"]],
            radius_frac=0.07,
            height_mm=height_mm,
            warnings=warnings,
            name="knee",
            slice_meta=slice_meta,
        )

        # Trouser bottom / ankle (bilateral)
        measurements[
            "trouser_bottom_circumference_mm"
        ] = _bilateral_circumference(
            verts_mm,
            joints_mm[idx["l_ankle"]],
            joints_mm[idx["r_ankle"]],
            radius_frac=0.06,
            height_mm=height_mm,
            warnings=warnings,
            name="trouser_bottom",
            slice_meta=slice_meta,
        )

        # ---- Linear measurements (bilateral averaged) -------------------

        # Shoulder width (biacromial breadth)
        measurements["shoulder_width_mm"] = shoulder_width_mm

        if _needs_collar_fallback(
            measurements["collar_circumference_mm"],
            shoulder_width_mm,
        ):
            collar_raw_mm = measurements["collar_circumference_mm"]
            measurements["collar_circumference_mm"] = _estimate_collar_circumference_mm(
                measurements["chest_circumference_mm"],
                shoulder_width_mm,
            )
            extra["collar_measurement_method"] = "anthropometric_fallback"
            extra["collar_slice_raw_mm"] = collar_raw_mm
            warnings.append(
                "Collar circumference fallback applied from chest/shoulder proportions"
            )
        else:
            extra["collar_measurement_method"] = "mesh_slice"

        # Sleeve / arm length: shoulder → elbow → wrist (over bent path)
        l_sleeve = _dist(
            joints_mm[idx["l_shoulder"]], joints_mm[idx["l_elbow"]]
        ) + _dist(joints_mm[idx["l_elbow"]], joints_mm[idx["l_wrist"]])
        r_sleeve = _dist(
            joints_mm[idx["r_shoulder"]], joints_mm[idx["r_elbow"]]
        ) + _dist(joints_mm[idx["r_elbow"]], joints_mm[idx["r_wrist"]])
        avg_sleeve = 0.5 * (l_sleeve + r_sleeve)
        measurements["sleeve_length_mm"] = avg_sleeve
        # Arm length is the same path for SMPL (shoulder-to-wrist via elbow)
        measurements["arm_length_mm"] = avg_sleeve

        # Trouser length: hip → knee → ankle (bilateral)
        l_trouser = _dist(
            joints_mm[idx["l_hip"]], joints_mm[idx["l_knee"]]
        ) + _dist(joints_mm[idx["l_knee"]], joints_mm[idx["l_ankle"]])
        r_trouser = _dist(
            joints_mm[idx["r_hip"]], joints_mm[idx["r_knee"]]
        ) + _dist(joints_mm[idx["r_knee"]], joints_mm[idx["r_ankle"]])
        trouser_length = 0.5 * (l_trouser + r_trouser)

        # Inseam: pelvis → knee → ankle (bilateral)
        l_inseam = _dist(
            joints_mm[idx["pelvis"]], joints_mm[idx["l_knee"]]
        ) + _dist(joints_mm[idx["l_knee"]], joints_mm[idx["l_ankle"]])
        r_inseam = _dist(
            joints_mm[idx["pelvis"]], joints_mm[idx["r_knee"]]
        ) + _dist(joints_mm[idx["r_knee"]], joints_mm[idx["r_ankle"]])
        inseam_length = 0.5 * (l_inseam + r_inseam)

        # Enforce invariant: inseam <= trouser_length
        if inseam_length > trouser_length:
            warnings.append(
                "Inseam exceeded trouser length; swapped to enforce invariant."
            )
            trouser_length, inseam_length = inseam_length, trouser_length

        measurements["trouser_length_mm"] = trouser_length
        measurements["inseam_length_mm"] = inseam_length

        # Jacket length: shoulder midpoint Y → knee midpoint Y
        knee_mid = 0.5 * (
            joints_mm[idx["l_knee"]] + joints_mm[idx["r_knee"]]
        )
        measurements["jacket_length_mm"] = abs(
            float(shoulder_mid[1] - knee_mid[1])
        )

        # Fork / rise = outseam − inseam
        measurements["fork_mm"] = max(
            0.0, measurements["trouser_length_mm"] - measurements["inseam_length_mm"]
        )

        # ---- Cross-validation --------------------------------------------
        _cross_validate(measurements, warnings)

    # ------------------------------------------------------------------
    # FALLBACK PATH (no joints — use fixed height ratios)
    # ------------------------------------------------------------------
    else:
        extra["joint_based_slicing"] = False
        warnings.append(
            "Joint-based measurements skipped "
            "(missing ROMP joints or scale factor)"
        )

        def _fixed(name: str, rel_y: float, strategy: str = "avg") -> float:
            return _multi_slice(name, y_min + rel_y * height_mm, strategy)

        measurements["chest_circumference_mm"] = _fixed("chest", 0.75, "max")
        measurements["stomach_circumference_mm"] = _fixed("stomach", 0.65, "avg")
        measurements["waist_circumference_mm"] = _fixed("waist", 0.60, "min")
        measurements["hips_circumference_mm"] = _fixed("hips", 0.50, "max")
        measurements["thigh_circumference_mm"] = _fixed("thigh", 0.40, "avg")
        measurements["knee_circumference_mm"] = _fixed("knee", 0.27, "avg")
        measurements["trouser_bottom_circumference_mm"] = _fixed(
            "trouser_bottom", 0.06, "avg"
        )
        measurements["collar_circumference_mm"] = _fixed("collar", 0.88, "avg")

    extra["slice_meta"] = slice_meta

    return TailorMeasurementsResult(
        "success",
        warnings,
        extra,
        measurements,
    )


# ---------------------------------------------------------------------------
# Cross-validation: known anatomical relationships (ISO 8559, NHANES data)
# ---------------------------------------------------------------------------

def _cross_validate(
    measurements: Dict[str, float], warnings: list[str]
) -> None:
    chest = measurements.get("chest_circumference_mm", 0)
    waist = measurements.get("waist_circumference_mm", 0)
    hips = measurements.get("hips_circumference_mm", 0)
    height = measurements.get("height_mm", 0)
    shoulders = measurements.get("shoulder_width_mm", 0)
    neck = measurements.get("collar_circumference_mm", 0)
    inseam = measurements.get("inseam_length_mm", 0)
    sleeve = measurements.get("sleeve_length_mm", 0)
    thigh = measurements.get("thigh_circumference_mm", 0)
    knee = measurements.get("knee_circumference_mm", 0)

    # Waist should generally not exceed chest by a large margin
    if waist > 0 and chest > 0 and waist > chest * 1.15:
        warnings.append(
            f"Cross-validation: waist ({waist:.0f} mm) exceeds chest "
            f"({chest:.0f} mm) by >15%"
        )

    # Waist should not exceed hips significantly
    if waist > 0 and hips > 0 and waist > hips * 1.10:
        warnings.append(
            f"Cross-validation: waist ({waist:.0f} mm) exceeds hips "
            f"({hips:.0f} mm) by >10%"
        )

    # Inseam is typically 45-52% of height
    if height > 0 and inseam > 0 and inseam > height * 0.52:
        warnings.append(
            f"Cross-validation: inseam ({inseam:.0f} mm) exceeds 52% of "
            f"height ({height:.0f} mm)"
        )

    # Shoulder width should be much less than chest circumference
    if shoulders > 0 and chest > 0 and shoulders > chest * 0.55:
        warnings.append(
            f"Cross-validation: shoulders ({shoulders:.0f} mm) seem too "
            f"large relative to chest ({chest:.0f} mm)"
        )

    # Neck circumference should be less than shoulder width × ~1.3
    if neck > 0 and shoulders > 0 and neck > shoulders * 1.3:
        warnings.append(
            f"Cross-validation: neck ({neck:.0f} mm) seems too large "
            f"relative to shoulders ({shoulders:.0f} mm)"
        )

    # Sleeve length is typically 30-38% of height
    if height > 0 and sleeve > 0:
        ratio = sleeve / height
        if ratio < 0.28 or ratio > 0.42:
            warnings.append(
                f"Cross-validation: sleeve ({sleeve:.0f} mm) is "
                f"{ratio:.1%} of height — expected 30-38%"
            )

    # Thigh > knee (always anatomically true)
    if thigh > 0 and knee > 0 and knee >= thigh:
        warnings.append(
            f"Cross-validation: knee ({knee:.0f} mm) >= thigh "
            f"({thigh:.0f} mm) — anatomically implausible"
        )


def _needs_collar_fallback(
    collar_circumference_mm: float,
    shoulder_width_mm: float,
) -> bool:
    if not np.isfinite(collar_circumference_mm) or collar_circumference_mm <= 0:
        return True
    if collar_circumference_mm < 280.0 or collar_circumference_mm > 550.0:
        return True
    if shoulder_width_mm > 0 and collar_circumference_mm > shoulder_width_mm * 1.25:
        return True
    return False


def _estimate_collar_circumference_mm(
    chest_circumference_mm: float,
    shoulder_width_mm: float,
) -> float:
    lower_bound = max(0.95 * shoulder_width_mm, 280.0)
    upper_bound = min(max(1.20 * shoulder_width_mm, lower_bound), 550.0)
    chest_based_estimate = (
        0.34 * chest_circumference_mm
        if np.isfinite(chest_circumference_mm) and chest_circumference_mm > 0
        else lower_bound
    )
    return float(min(max(chest_based_estimate, lower_bound), upper_bound))


# ---------------------------------------------------------------------------
# Bilateral circumference helper
# ---------------------------------------------------------------------------

def _bilateral_circumference(
    verts_mm: np.ndarray,
    left_joint: np.ndarray,
    right_joint: np.ndarray,
    radius_frac: float,
    height_mm: float,
    warnings: list[str],
    name: str,
    slice_meta: Dict[str, Any],
) -> float:
    """Measure circumference on both sides and average for accuracy."""
    radius = radius_frac * height_mm
    values: list[float] = []

    for side, joint in [("left", left_joint), ("right", right_joint)]:
        try:
            val, meta = _slice_circumference_mm_adaptive(
                verts_mm,
                float(joint[1]),
                base_thickness_mm=8.0,
                min_points=10,
                max_thickness_mm=24.0,
                center_xz=joint[[0, 2]],
                radius_mm=radius,
            )
            values.append(val)
            slice_meta[f"{name}_{side}"] = meta
            if meta["used_fallback"]:
                warnings.append(
                    f"{name} ({side}) slice fallback: thickness "
                    f"{meta['used_thickness_mm']:.1f} mm "
                    f"(points={meta['num_points']})"
                )
        except RuntimeError:
            warnings.append(f"{name} ({side}) slice failed — skipped")

    if not values:
        raise RuntimeError(f"Both sides failed for '{name}' circumference")

    return float(np.mean(values))


# ---------------------------------------------------------------------------
# Joint index resolution
# ---------------------------------------------------------------------------

def _resolve_joint_indices(n: int) -> Dict[str, int]:
    """
    Return a mapping of semantic names → SMPL joint indices, guarded by
    the actual number of joints available.
    """
    idx: Dict[str, int] = {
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
    # Spine / neck joints (only if enough joints are present)
    if n > 12:
        idx["spine1"] = 3
        idx["spine2"] = 6
        idx["spine3"] = 9
        idx["neck"] = 12
    if n > 14:
        idx["l_collar"] = 13
        idx["r_collar"] = 14
    if n > 15:
        idx["head"] = 15

    return idx


# ---------------------------------------------------------------------------
# Low-level geometry helpers
# ---------------------------------------------------------------------------

def _dist(a, b) -> float:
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
    widths = sorted({w for w in widths if 0 < w <= float(max_thickness_mm)})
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


def _slice_circumference_mm(
    verts_mm, center_y, thickness_mm, center_xz=None, radius_mm=None
):
    half = 0.5 * thickness_mm
    mask = (verts_mm[:, 1] >= center_y - half) & (
        verts_mm[:, 1] <= center_y + half
    )
    pts = verts_mm[mask][:, [0, 2]]
    if center_xz is not None and radius_mm is not None and radius_mm > 0:
        d = np.linalg.norm(
            pts - np.asarray(center_xz, dtype=np.float64).reshape(1, 2),
            axis=1,
        )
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
