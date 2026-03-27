from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, Optional


@dataclass
class ValidationResult:
    status: str  # "pass" or "warn" or "fail"
    warnings: list[str]
    extra: Dict[str, Any]


# ---------------------------------------------------------------------------
# Plausibility ranges (mm) — based on NHANES / ANSUR anthropometric surveys
# covering approximately the 1st to 99th percentile of the adult population.
# ---------------------------------------------------------------------------
_PLAUSIBLE_RANGES_MM: Dict[str, tuple[float, float]] = {
    # Circumferences
    "chest_circumference_mm":           (700, 1600),
    "waist_circumference_mm":           (550, 1700),
    "hips_circumference_mm":            (750, 1600),
    "stomach_circumference_mm":         (600, 1700),
    "thigh_circumference_mm":           (400,  850),
    "knee_circumference_mm":            (280,  550),
    "trouser_bottom_circumference_mm":  (180,  350),
    "collar_circumference_mm":          (280,  550),
    # Linear
    "height_mm":                        (1450, 2100),
    "shoulder_width_mm":                (320,  560),
    "sleeve_length_mm":                 (440,  780),
    "arm_length_mm":                    (440,  780),
    "inseam_length_mm":                 (600, 1000),
    "trouser_length_mm":                (900, 1250),
    "jacket_length_mm":                 (550,  900),
    "fork_mm":                          (  0,  400),
}


def validate_mesh_outputs(
    user_height_mm: Optional[float],
    mesh_normalization_extra: Optional[Dict[str, Any]],
    mesh_measurements_mm: Optional[Dict[str, float]],
    tailor_measurements_mm: Optional[Dict[str, float]] = None,
) -> ValidationResult:
    warnings: list[str] = []
    extra: Dict[str, Any] = {}

    if user_height_mm is None:
        warnings.append("Missing user_height_mm, cannot validate scale.")
        return ValidationResult(status="warn", warnings=warnings, extra=extra)

    # --- Mesh normalization height check ----------------------------------
    if mesh_normalization_extra is not None:
        norm_h = mesh_normalization_extra.get("normalized_height_mm")
        extra["normalized_height_mm"] = norm_h
        if isinstance(norm_h, (int, float)):
            diff = abs(float(norm_h) - float(user_height_mm))
            extra["height_diff_mm"] = diff
            if diff > 5.0:
                warnings.append(
                    f"Normalized mesh height differs from user height "
                    f"by {diff:.1f} mm"
                )
        else:
            warnings.append("mesh_normalization missing normalized_height_mm")

    # --- Per-measurement plausibility (mesh measurements) -----------------
    if mesh_measurements_mm is not None:
        _validate_measurements(mesh_measurements_mm, "mesh", warnings, extra)

    # --- Per-measurement plausibility (tailor measurements) ---------------
    if tailor_measurements_mm is not None:
        _validate_measurements(tailor_measurements_mm, "tailor", warnings, extra)

    # --- Cross-measurement validation (tailor preferred, then mesh) -------
    meas = tailor_measurements_mm or mesh_measurements_mm
    if meas is not None:
        _cross_validate(meas, warnings)

    # --- Status determination ---------------------------------------------
    if len(warnings) == 0:
        status = "pass"
    elif len(warnings) <= 3:
        status = "warn"
    else:
        status = "fail"

    return ValidationResult(status=status, warnings=warnings, extra=extra)


def _validate_measurements(
    measurements_mm: Dict[str, float],
    source: str,
    warnings: list[str],
    extra: Dict[str, Any],
) -> None:
    """Check individual measurements against plausible ranges."""
    for key, value in measurements_mm.items():
        if not isinstance(value, (int, float)):
            warnings.append(f"[{source}] {key} not numeric: {value}")
            continue

        v = float(value)
        if not (v > 0):
            # fork_mm can legitimately be 0
            if key != "fork_mm":
                warnings.append(f"[{source}] {key} invalid: {v}")
            continue

        bounds = _PLAUSIBLE_RANGES_MM.get(key)
        if bounds is not None:
            lo, hi = bounds
            if v < lo or v > hi:
                warnings.append(
                    f"[{source}] {key} implausible: {v:.1f} mm "
                    f"(expected {lo:.0f}-{hi:.0f})"
                )


def _cross_validate(
    measurements_mm: Dict[str, float],
    warnings: list[str],
) -> None:
    """Cross-validate measurement relationships based on ISO 8559 and
    anthropometric research."""
    chest = measurements_mm.get("chest_circumference_mm", 0)
    waist = measurements_mm.get("waist_circumference_mm", 0)
    hips = measurements_mm.get("hips_circumference_mm", 0)
    height = measurements_mm.get("height_mm", 0)
    inseam = measurements_mm.get("inseam_length_mm", 0)
    trouser = measurements_mm.get("trouser_length_mm", 0)
    thigh = measurements_mm.get("thigh_circumference_mm", 0)
    knee = measurements_mm.get("knee_circumference_mm", 0)
    shoulders = measurements_mm.get("shoulder_width_mm", 0)
    neck = measurements_mm.get("collar_circumference_mm", 0)
    sleeve = measurements_mm.get("sleeve_length_mm", 0)

    # Waist should not exceed chest by a large margin
    if waist > 0 and chest > 0 and waist > chest * 1.15:
        warnings.append(
            f"[cross] waist ({waist:.0f} mm) > chest ({chest:.0f} mm) × 1.15"
        )

    # Waist should not exceed hips significantly
    if waist > 0 and hips > 0 and waist > hips * 1.10:
        warnings.append(
            f"[cross] waist ({waist:.0f} mm) > hips ({hips:.0f} mm) × 1.10"
        )

    # Inseam typically 45-52% of height
    if height > 0 and inseam > 0 and inseam > height * 0.52:
        warnings.append(
            f"[cross] inseam ({inseam:.0f} mm) > 52% of height ({height:.0f} mm)"
        )

    # Trouser (outseam) must be > inseam
    if trouser > 0 and inseam > 0 and inseam >= trouser:
        warnings.append(
            f"[cross] inseam ({inseam:.0f} mm) >= trouser ({trouser:.0f} mm)"
        )

    # Thigh > knee (always anatomically true)
    if thigh > 0 and knee > 0 and knee >= thigh:
        warnings.append(
            f"[cross] knee ({knee:.0f} mm) >= thigh ({thigh:.0f} mm)"
        )

    # Shoulder width < chest circumference (always true geometrically)
    if shoulders > 0 and chest > 0 and shoulders > chest * 0.55:
        warnings.append(
            f"[cross] shoulders ({shoulders:.0f} mm) > 55% of chest ({chest:.0f} mm)"
        )

    # Neck circumference < shoulder width × 1.3
    if neck > 0 and shoulders > 0 and neck > shoulders * 1.3:
        warnings.append(
            f"[cross] neck ({neck:.0f} mm) > shoulders ({shoulders:.0f} mm) × 1.3"
        )

    # Sleeve length is typically 30-38% of height
    if height > 0 and sleeve > 0:
        ratio = sleeve / height
        if ratio < 0.28 or ratio > 0.42:
            warnings.append(
                f"[cross] sleeve ({sleeve:.0f} mm) is {ratio:.1%} of height "
                f"— expected 30-38%"
            )
