from __future__ import annotations

import argparse
from pathlib import Path
from typing import List, Tuple

import numpy as np


def _parse_obj(path: Path) -> Tuple[np.ndarray, np.ndarray]:
    verts: List[List[float]] = []
    faces: List[List[int]] = []

    for line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
        if line.startswith("v "):
            parts = line.strip().split()
            verts.append([float(parts[1]), float(parts[2]), float(parts[3])])
        elif line.startswith("f "):
            parts = line.strip().split()[1:]
            idx: List[int] = []
            for p in parts:
                # Supports f v, f v/vt, f v/vt/vn, f v//vn
                idx.append(int(p.split("/")[0]) - 1)
            if len(idx) == 3:
                faces.append(idx)
            elif len(idx) > 3:
                # Fan triangulation for polygons
                for i in range(1, len(idx) - 1):
                    faces.append([idx[0], idx[i], idx[i + 1]])

    if not verts:
        raise ValueError(f"No vertices found in OBJ: {path}")

    return np.asarray(verts, dtype=np.float64), np.asarray(faces, dtype=np.int64)


def _auto_mesh_path(outputs_dir: Path) -> Path:
    normalized = sorted(outputs_dir.glob("*_mesh_normalized.obj"), key=lambda p: p.stat().st_mtime, reverse=True)
    if normalized:
        return normalized[0]
    raw = sorted(outputs_dir.glob("*_mesh.obj"), key=lambda p: p.stat().st_mtime, reverse=True)
    if raw:
        return raw[0]
    raise FileNotFoundError(f"No mesh OBJ found in: {outputs_dir}")


def _set_equal_axes(ax, points: np.ndarray) -> None:
    mins = points.min(axis=0)
    maxs = points.max(axis=0)
    center = (mins + maxs) / 2.0
    radius = float(np.max(maxs - mins)) / 2.0

    ax.set_xlim(center[0] - radius, center[0] + radius)
    ax.set_ylim(center[1] - radius, center[1] + radius)
    ax.set_zlim(center[2] - radius, center[2] + radius)


def view_mesh(mesh_path: Path, save_path: Path | None = None, show: bool = True) -> None:
    import matplotlib.pyplot as plt
    from mpl_toolkits.mplot3d.art3d import Poly3DCollection

    verts, faces = _parse_obj(mesh_path)

    fig = plt.figure(figsize=(8, 8))
    ax = fig.add_subplot(111, projection="3d")

    if faces.size > 0:
        tri_verts = verts[faces]
        mesh = Poly3DCollection(
            tri_verts,
            facecolor=(0.2, 0.6, 0.8, 0.55),
            edgecolor=(0.1, 0.1, 0.1, 0.05),
            linewidth=0.1,
        )
        ax.add_collection3d(mesh)
    else:
        ax.scatter(verts[:, 0], verts[:, 1], verts[:, 2], s=0.3, c="steelblue")

    _set_equal_axes(ax, verts)

    ax.set_xlabel("X")
    ax.set_ylabel("Y")
    ax.set_zlabel("Z")
    ax.set_title(mesh_path.name)

    if save_path is not None:
        save_path.parent.mkdir(parents=True, exist_ok=True)
        fig.savefig(save_path, dpi=200, bbox_inches="tight")
        print(f"Saved preview: {save_path}")

    plt.tight_layout()
    if show:
        plt.show()


def main() -> None:
    parser = argparse.ArgumentParser(description="View scanner OBJ mesh in matplotlib.")
    parser.add_argument("--mesh", type=Path, default=None, help="Path to OBJ mesh. If omitted, auto-picks latest output mesh.")
    parser.add_argument("--outputs-dir", type=Path, default=Path("data/outputs"), help="Directory to search for output meshes.")
    parser.add_argument("--save", type=Path, default=None, help="Optional PNG path to save a preview.")
    parser.add_argument("--no-show", action="store_true", help="Render/save without opening an interactive window.")
    args = parser.parse_args()

    mesh_path = args.mesh if args.mesh is not None else _auto_mesh_path(args.outputs_dir)
    print(f"Viewing mesh: {mesh_path}")
    view_mesh(mesh_path, save_path=args.save, show=(not args.no_show))


if __name__ == "__main__":
    main()
