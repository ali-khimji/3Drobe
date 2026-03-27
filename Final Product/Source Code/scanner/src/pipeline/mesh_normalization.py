from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Optional

import numpy as np

from .mesh_io import read_obj, write_obj


@dataclass
class MeshNormalizationResult:
    normalized_mesh_path: Optional[Path]
    status: str  # "success" or "failed"
    warnings: list[str]
    extra: Dict[str, Any]


def normalize_mesh_to_height(
    input_obj_path: Path,
    output_obj_path: Path,
    target_height_mm: float,
) -> MeshNormalizationResult:
    warnings: list[str] = []
    extra: Dict[str, Any] = {"target_height_mm": float(target_height_mm)}

    try:
        verts, faces = read_obj(input_obj_path)

        if verts.size == 0:
            return MeshNormalizationResult(
                normalized_mesh_path=None,
                status="failed",
                warnings=["No vertices found in input OBJ."],
                extra=extra,
            )

        y_min = float(np.min(verts[:, 1]))
        y_max = float(np.max(verts[:, 1]))
        raw_height_units = float(y_max - y_min)

        extra["raw_y_min"] = y_min
        extra["raw_y_max"] = y_max
        extra["raw_height_units"] = raw_height_units

        if raw_height_units <= 1e-9:
            return MeshNormalizationResult(
                normalized_mesh_path=None,
                status="failed",
                warnings=["Mesh height is zero or invalid; cannot normalize."],
                extra=extra,
            )

        scale_factor = float(target_height_mm / raw_height_units)
        extra["scale_factor"] = scale_factor

        verts_scaled = verts * scale_factor

        y_min2 = float(np.min(verts_scaled[:, 1]))
        y_max2 = float(np.max(verts_scaled[:, 1]))
        norm_height_mm = float(y_max2 - y_min2)
        extra["normalized_height_mm"] = norm_height_mm

        write_obj(output_obj_path, verts_scaled, faces)

        if abs(norm_height_mm - float(target_height_mm)) > 5.0:
            warnings.append(
                f"Normalized height off by more than 5mm. got={norm_height_mm:.2f} target={target_height_mm:.2f}"
            )

        return MeshNormalizationResult(
            normalized_mesh_path=output_obj_path,
            status="success",
            warnings=warnings,
            extra=extra,
        )

    except Exception as e:
        return MeshNormalizationResult(
            normalized_mesh_path=None,
            status="failed",
            warnings=[f"Mesh normalization failed: {e}"],
            extra=extra,
        )
