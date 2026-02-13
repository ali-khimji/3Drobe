from __future__ import annotations

from dataclasses import dataclass
from typing import Any, Dict, Optional


@dataclass
class ValidationResult:
    status: str  # "pass" or "warn" or "fail"
    warnings: list[str]
    extra: Dict[str, Any]


def validate_mesh_outputs(
    user_height_mm: Optional[float],
    mesh_normalization_extra: Optional[Dict[str, Any]],
    mesh_measurements_mm: Optional[Dict[str, float]],
) -> ValidationResult:
    warnings: list[str] = []
    extra: Dict[str, Any] = {}

    if user_height_mm is None:
        warnings.append("Missing user_height_mm, cannot validate scale.")
        return ValidationResult(status="warn", warnings=warnings, extra=extra)

    if mesh_normalization_extra is not None:
        norm_h = mesh_normalization_extra.get("normalized_height_mm")
        extra["normalized_height_mm"] = norm_h
        if isinstance(norm_h, (int, float)):
            diff = abs(float(norm_h) - float(user_height_mm))
            extra["height_diff_mm"] = diff
            if diff > 5.0:
                warnings.append(f"Normalized mesh height differs from user height by {diff:.1f} mm")
        else:
            warnings.append("mesh_normalization missing normalized_height_mm")

    if mesh_measurements_mm is not None:
        for key in (
            "chest_circumference_mm",
            "waist_circumference_mm",
            "hips_circumference_mm",
        ):
            v = mesh_measurements_mm.get(key)
            if v is None:
                warnings.append(f"Missing {key}")
                continue
            if not isinstance(v, (int, float)) or float(v) <= 0:
                warnings.append(f"{key} invalid: {v}")
                continue

            if float(v) < 400.0 or float(v) > 2000.0:
                warnings.append(f"{key} implausible: {float(v):.1f} mm")

    if len(warnings) == 0:
        status = "pass"
    elif len(warnings) <= 2:
        status = "warn"
    else:
        status = "fail"

    return ValidationResult(status=status, warnings=warnings, extra=extra)
