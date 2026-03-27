from __future__ import annotations

from pathlib import Path
from typing import Tuple

import numpy as np


def read_obj(path: Path) -> Tuple[np.ndarray, np.ndarray]:
    """
    Minimal OBJ reader.
    Returns:
        verts: (V,3) float32
        faces: (F,3) int32 (0-based)
    """
    verts: list[list[float]] = []
    faces: list[list[int]] = []

    for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        if not line or line.startswith("#"):
            continue

        parts = line.strip().split()
        if not parts:
            continue

        if parts[0] == "v" and len(parts) >= 4:
            verts.append([float(parts[1]), float(parts[2]), float(parts[3])])

        elif parts[0] == "f" and len(parts) >= 4:
            idxs: list[int] = []
            for p in parts[1:4]:
                token = p.split("/")[0]
                idxs.append(int(token) - 1)
            faces.append(idxs)

    return np.asarray(verts, dtype=np.float32), np.asarray(faces, dtype=np.int32)


def write_obj(path: Path, verts: np.ndarray, faces: np.ndarray) -> None:
    """
    Minimal OBJ writer.
    Faces assumed 0-based; written as 1-based.
    """
    lines: list[str] = []

    for v in verts:
        lines.append(f"v {float(v[0]):.6f} {float(v[1]):.6f} {float(v[2]):.6f}\n")

    for f in faces:
        i, j, k = int(f[0]) + 1, int(f[1]) + 1, int(f[2]) + 1
        lines.append(f"f {i} {j} {k}\n")

    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text("".join(lines), encoding="utf-8")
