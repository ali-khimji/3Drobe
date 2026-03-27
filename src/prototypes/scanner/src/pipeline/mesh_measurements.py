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
    min_points_per_slice: int = 10,
    max_slice_thickness_mm: float = 24.0,
) -> MeshMeasurementsResult:
    warnings: list[str] = []
    extra: Dict[str, Any] = {
        "obj_path": str(obj_path),
        "chest_rel_y": float(chest_rel_y),
        "waist_rel_y": float(waist_rel_y),
        "hips_rel_y": float(hips_rel_y),
        "slice_thickness_mm": float(slice_thickness_mm),
        "min_points_per_slice": int(min_points_per_slice),
        "max_slice_thickness_mm": float(max_slice_thickness_mm),
        "method": "multi_slice_convex_hull_perimeter",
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

        # Multi-slice offset: ~1.5% of height for 3-slice sampling
        multi_offset = 0.015 * height_mm

        # Chest: take MAX of 3 slices (fullest part per ISO 8559)
        chest_c, chest_meta = _multi_slice_circumference(
            verts, chest_y, multi_offset, slice_thickness_mm,
            min_points_per_slice, max_slice_thickness_mm, strategy="max",
        )

        # Waist: take MIN of 3 slices (narrowest point per ISO 8559)
        waist_c, waist_meta = _multi_slice_circumference(
            verts, waist_y, multi_offset, slice_thickness_mm,
            min_points_per_slice, max_slice_thickness_mm, strategy="min",
        )

        # Hips: take MAX of 3 slices (fullest part per ISO 8559)
        hips_c, hips_meta = _multi_slice_circumference(
            verts, hips_y, multi_offset, slice_thickness_mm,
            min_points_per_slice, max_slice_thickness_mm, strategy="max",
        )

        extra["slice_meta"] = {
            "chest": chest_meta,
            "waist": waist_meta,
            "hips": hips_meta,
        }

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

        # Per-measurement validity checks
        for k, v in measurements.items():
            if not np.isfinite(v) or v <= 0:
                warnings.append(f"{k} invalid value: {v}")

        # Research-based plausibility ranges (mm) — covers 1st-99th percentile
        _RANGES = {
            "chest_circumference_mm": (700, 1600),
            "waist_circumference_mm": (550, 1700),
            "hips_circumference_mm": (750, 1600),
        }
        for k, (lo, hi) in _RANGES.items():
            v = measurements[k]
            if v < lo or v > hi:
                warnings.append(f"{k} looks implausible: {v:.1f} mm (expected {lo}-{hi})")

        # Cross-validation: waist should not exceed chest or hips significantly
        if measurements["waist_circumference_mm"] > measurements["chest_circumference_mm"] * 1.15:
            warnings.append(
                f"Waist ({measurements['waist_circumference_mm']:.0f} mm) exceeds "
                f"chest ({measurements['chest_circumference_mm']:.0f} mm) by >15%"
            )

        for name, meta in (("chest", chest_meta), ("waist", waist_meta), ("hips", hips_meta)):
            if meta.get("center_used_fallback"):
                warnings.append(
                    f"{name} slice fallback used: thickness "
                    f"{meta['center_used_thickness_mm']:.1f} mm "
                    f"(base {slice_thickness_mm:.1f} mm, points={meta['center_num_points']})"
                )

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


# ---------------------------------------------------------------------------
# Multi-slice: 3 parallel slices aggregated by strategy
# ---------------------------------------------------------------------------

def _multi_slice_circumference(
    verts: np.ndarray,
    center_y: float,
    offset: float,
    base_thickness: float,
    min_points: int,
    max_thickness: float,
    strategy: str = "avg",
) -> tuple[float, Dict[str, Any]]:
    """
    Take 3 horizontal slices (center ± offset) and aggregate:
      "min" → narrowest  (waist)
      "max" → fullest    (chest, hips)
      "avg" → average
    Returns (circumference_mm, metadata_dict).
    """
    offsets = [-offset, 0.0, offset]
    values: list[float] = []
    center_meta: Dict[str, Any] = {}

    for i, off in enumerate(offsets):
        cy = center_y + off
        try:
            c, meta = _band_hull_perimeter_mm_adaptive(
                verts, cy, base_thickness, min_points, max_thickness,
            )
            values.append(c)
            if i == 1:  # center slice metadata
                center_meta = {
                    "center_used_fallback": meta["used_fallback"],
                    "center_used_thickness_mm": meta["used_thickness_mm"],
                    "center_num_points": meta["num_points"],
                }
        except RuntimeError:
            pass

    if not values:
        raise RuntimeError(
            f"All slices failed at y={center_y:.2f}"
        )

    if strategy == "min":
        result = min(values)
    elif strategy == "max":
        result = max(values)
    else:
        result = float(np.mean(values))

    center_meta["strategy"] = strategy
    center_meta["n_slices_used"] = len(values)
    center_meta["all_values_mm"] = values

    return result, center_meta


# ---------------------------------------------------------------------------
# Band extraction + convex hull perimeter
# ---------------------------------------------------------------------------

def _band_points_xz(verts: np.ndarray, center_y: float, thickness: float) -> np.ndarray:
    half = 0.5 * float(thickness)
    mask = (verts[:, 1] >= (center_y - half)) & (verts[:, 1] <= (center_y + half))
    return verts[mask][:, [0, 2]]  # XZ projection


def _band_hull_perimeter_mm_adaptive(
    verts: np.ndarray,
    center_y: float,
    base_thickness: float,
    min_points: int,
    max_thickness: float,
) -> tuple[float, Dict[str, Any]]:
    # Strict first, then bounded fallback widening only when needed.
    widths = [
        float(base_thickness),
        float(base_thickness) * 1.5,
        float(base_thickness) * 2.0,
        float(max_thickness),
    ]
    widths = sorted({w for w in widths if 0.0 < w <= float(max_thickness)})
    if not widths:
        widths = [float(base_thickness)]

    last_n = 0
    for thickness in widths:
        pts = _band_points_xz(verts, center_y, thickness)
        n = int(pts.shape[0])
        last_n = n
        if n >= int(min_points):
            hull = _convex_hull_2d(pts)
            perim = _polyline_perimeter(hull, closed=True)
            return float(perim), {
                "used_thickness_mm": float(thickness),
                "num_points": n,
                "used_fallback": bool(thickness > float(base_thickness)),
            }

    raise RuntimeError(
        f"Too few points in slice band at y={center_y:.2f} "
        f"(n={last_n}, base={base_thickness:.1f}mm, max={max_thickness:.1f}mm)"
    )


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
