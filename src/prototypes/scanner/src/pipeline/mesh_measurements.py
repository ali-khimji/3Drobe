from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Optional

import numpy as np

from .mesh_io import read_obj


@dataclass
class MeshMeasurementsResult:
    status: str  # "success" or "failed"
    warnings: list[str]
    extra: Dict[str, Any]
    measurements_mm: Optional[Dict[str, float]]


def measure_body_circumferences_from_mesh(
    obj_path: Path,
    debug_dir: Optional[Path] = None,
    chest_rel_y: float = 0.75,
    waist_rel_y: float = 0.60,
    hips_rel_y: float = 0.50,
    slice_thickness_mm: float = 6.0,
) -> MeshMeasurementsResult:
    warnings: list[str] = []
    extra: Dict[str, Any] = {
        "obj_path": str(obj_path),
        "chest_rel_y": float(chest_rel_y),
        "waist_rel_y": float(waist_rel_y),
        "hips_rel_y": float(hips_rel_y),
        "slice_thickness_mm": float(slice_thickness_mm),
        "method": "vertex_band_convex_hull_perimeter",
    }

    try:
        verts, _faces = read_obj(obj_path)

        if verts.shape[0] == 0:
            return MeshMeasurementsResult(
                status="failed",
                warnings=["No vertices found in OBJ."],
                extra=extra,
                measurements_mm=None,
            )

        y_min = float(np.min(verts[:, 1]))
        y_max = float(np.max(verts[:, 1]))
        height_mm = float(y_max - y_min)

        extra["y_min"] = y_min
        extra["y_max"] = y_max
        extra["height_mm"] = height_mm

        if height_mm <= 1e-6:
            return MeshMeasurementsResult(
                status="failed",
                warnings=["Mesh height is zero; cannot compute slices."],
                extra=extra,
                measurements_mm=None,
            )

        def target_y(rel: float) -> float:
            return y_min + rel * height_mm

        chest_y = target_y(chest_rel_y)
        waist_y = target_y(waist_rel_y)
        hips_y = target_y(hips_rel_y)

        extra["chest_y_mm"] = chest_y
        extra["waist_y_mm"] = waist_y
        extra["hips_y_mm"] = hips_y

        chest_c = _band_hull_perimeter_mm(verts, chest_y, slice_thickness_mm)
        waist_c = _band_hull_perimeter_mm(verts, waist_y, slice_thickness_mm)
        hips_c = _band_hull_perimeter_mm(verts, hips_y, slice_thickness_mm)

        measurements: Dict[str, float] = {
            "height_mm": height_mm,
            "chest_circumference_mm": chest_c,
            "waist_circumference_mm": waist_c,
            "hips_circumference_mm": hips_c,
        }

        if debug_dir is not None:
            debug_dir.mkdir(parents=True, exist_ok=True)
            (debug_dir / "mesh_measurements.txt").write_text(
                "\n".join([f"{k}: {v}" for k, v in {**measurements, **extra}.items()]),
                encoding="utf-8",
            )

        for k, v in measurements.items():
            if not np.isfinite(v) or v <= 0:
                warnings.append(f"{k} invalid value: {v}")

        for k in ("chest_circumference_mm", "waist_circumference_mm", "hips_circumference_mm"):
            v = measurements[k]
            if v < 400 or v > 2000:
                warnings.append(f"{k} looks implausible: {v:.1f} mm")

        return MeshMeasurementsResult(
            status="success",
            warnings=warnings,
            extra=extra,
            measurements_mm=measurements,
        )

    except Exception as e:
        return MeshMeasurementsResult(
            status="failed",
            warnings=[f"Mesh measurements failed: {e}"],
            extra=extra,
            measurements_mm=None,
        )


def _band_hull_perimeter_mm(verts: np.ndarray, center_y: float, thickness: float) -> float:
    half = 0.5 * float(thickness)
    mask = (verts[:, 1] >= (center_y - half)) & (verts[:, 1] <= (center_y + half))
    pts = verts[mask][:, [0, 2]]  # XZ projection

    if pts.shape[0] < 10:
        raise RuntimeError(f"Too few points in slice band at y={center_y:.2f} (n={pts.shape[0]})")

    hull = _convex_hull_2d(pts)
    perim = _polyline_perimeter(hull, closed=True)
    return float(perim)


def _polyline_perimeter(points: np.ndarray, closed: bool = True) -> float:
    if points.shape[0] < 2:
        return 0.0
    diffs = points[1:] - points[:-1]
    dist = np.sqrt((diffs ** 2).sum(axis=1)).sum()
    if closed and points.shape[0] >= 3:
        dist += float(np.linalg.norm(points[0] - points[-1]))
    return float(dist)


def _convex_hull_2d(points: np.ndarray) -> np.ndarray:
    pts = np.asarray(points, dtype=np.float64)
    pts = pts[np.lexsort((pts[:, 1], pts[:, 0]))]

    def cross(o, a, b) -> float:
        return float((a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]))

    lower: list[np.ndarray] = []
    for p in pts:
        while len(lower) >= 2 and cross(lower[-2], lower[-1], p) <= 0:
            lower.pop()
        lower.append(p)

    upper: list[np.ndarray] = []
    for p in pts[::-1]:
        while len(upper) >= 2 and cross(upper[-2], upper[-1], p) <= 0:
            upper.pop()
        upper.append(p)

    hull = np.array(lower[:-1] + upper[:-1], dtype=np.float64)
    return hull
