from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Dict, List, Optional
import os
import numpy as np
import trimesh


@dataclass
class SuitFitResult:
    status: str
    warnings: List[str]
    fitted_suit_path: Optional[Path]
    fit_meta: Dict[str, object]


def _default_suit_template_path() -> Path:
    # repo/src/prototypes/scanner/src/pipeline/suit_fitting.py -> repo root
    repo_root = Path(__file__).resolve().parents[5]
    return repo_root / "src" / "backend" / "assets" / "FIT_PROFILES" / "Suit_Slim.glb"


def _default_avatar_template_path() -> Path:
    repo_root = Path(__file__).resolve().parents[5]
    return repo_root / "src" / "backend" / "assets" / "AVATAR_TEMPLATE" / "avatar_base.glb"


def _load_scene_as_single_mesh(path: Path, preferred_name_hint: str | None = None) -> trimesh.Trimesh:
    loaded = trimesh.load(path, force="scene")
    if isinstance(loaded, trimesh.Trimesh):
        return loaded.copy()

    if not isinstance(loaded, trimesh.Scene):
        raise RuntimeError(f"Unsupported mesh container: {type(loaded)}")

    geometries: List[trimesh.Trimesh] = []
    for node_name in loaded.graph.nodes_geometry:
        # Trimesh returns node names here; geometry name is resolved from graph.get(node).
        transform, geom_name = loaded.graph.get(node_name)
        geom = loaded.geometry[geom_name].copy()
        geom.apply_transform(transform)
        geometries.append(geom)

    if not geometries:
        raise RuntimeError(f"No geometry found in: {path}")

    # If the scene contains multiple meshes, keep all by concatenation to preserve
    # authored details while still allowing simple vertex-space fitting.
    return trimesh.util.concatenate(geometries)


def _center_and_scale_to_target(template_mesh: trimesh.Trimesh, target_mesh: trimesh.Trimesh) -> trimesh.Trimesh:
    mesh = template_mesh.copy()
    t_min, t_max = mesh.bounds
    b_min, b_max = target_mesh.bounds

    t_size = np.maximum(t_max - t_min, 1e-6)
    b_size = np.maximum(b_max - b_min, 1e-6)

    # Start with isotropic scale from height and blend with width/depth.
    height_scale = b_size[1] / t_size[1]
    xz_scale = float(np.mean([b_size[0] / t_size[0], b_size[2] / t_size[2]]))
    scale = 0.7 * height_scale + 0.3 * xz_scale
    mesh.apply_scale(scale)

    t_center = mesh.bounds.mean(axis=0)
    b_center = target_mesh.bounds.mean(axis=0)
    mesh.apply_translation(b_center - t_center)
    return mesh


def _knn_indices(
    query_vertices: np.ndarray,
    reference_vertices: np.ndarray,
    k: int = 1,
    chunk_size: int = 768,
) -> tuple[np.ndarray, np.ndarray]:
    """Compute k-NN with chunked numpy distances.

    This avoids adding heavy dependencies (scipy/sklearn) and remains deterministic.
    """
    qn = query_vertices.shape[0]
    rn = reference_vertices.shape[0]
    if rn == 0:
        raise RuntimeError("Reference mesh has zero vertices")

    k_eff = min(max(1, k), rn)
    all_idx = np.empty((qn, k_eff), dtype=np.int64)
    all_dist2 = np.empty((qn, k_eff), dtype=np.float64)

    ref = reference_vertices.astype(np.float64, copy=False)
    for start in range(0, qn, chunk_size):
        end = min(start + chunk_size, qn)
        q = query_vertices[start:end].astype(np.float64, copy=False)
        delta = q[:, None, :] - ref[None, :, :]
        dist2 = np.einsum("qri,qri->qr", delta, delta)

        if k_eff == 1:
            idx = np.argmin(dist2, axis=1)[:, None]
            d2 = np.take_along_axis(dist2, idx, axis=1)
        else:
            part = np.argpartition(dist2, kth=k_eff - 1, axis=1)[:, :k_eff]
            part_d2 = np.take_along_axis(dist2, part, axis=1)
            order = np.argsort(part_d2, axis=1)
            idx = np.take_along_axis(part, order, axis=1)
            d2 = np.take_along_axis(part_d2, order, axis=1)

        all_idx[start:end] = idx
        all_dist2[start:end] = d2

    return all_idx, all_dist2


def _subsample_vertices(vertices: np.ndarray, max_points: int) -> np.ndarray:
    """Deterministically subsample vertices for fast k-NN reference sets."""
    if max_points <= 0 or vertices.shape[0] <= max_points:
        return vertices
    idx = np.linspace(0, vertices.shape[0] - 1, num=max_points, dtype=np.int64)
    return vertices[idx]


def _apply_ease_radial_warp(
    suit_vertices: np.ndarray,
    measurements_mm: Optional[Dict[str, float]],
) -> np.ndarray:
    if not measurements_mm:
        return suit_vertices

    # These keys match scanner requested measurements when available.
    chest_mm = measurements_mm.get("chest_mm")
    waist_mm = measurements_mm.get("waist_mm")
    hips_mm = measurements_mm.get("hips_mm")

    # Keep ease mild; solver should do the heavy fitting.
    chest_ease = 1.03 if chest_mm else 1.02
    waist_ease = 1.035 if waist_mm else 1.02
    hips_ease = 1.03 if hips_mm else 1.02

    verts = suit_vertices.copy()
    min_xyz = verts.min(axis=0)
    max_xyz = verts.max(axis=0)
    cy = max(max_xyz[1] - min_xyz[1], 1e-6)
    center_xz = np.array([(min_xyz[0] + max_xyz[0]) * 0.5, (min_xyz[2] + max_xyz[2]) * 0.5])
    y_norm = np.clip((verts[:, 1] - min_xyz[1]) / cy, 0.0, 1.0)

    # Region blend: chest (upper torso), waist (mid), hips (lower torso).
    scale = np.full_like(y_norm, hips_ease, dtype=np.float64)
    scale[(y_norm > 0.55) & (y_norm <= 0.75)] = waist_ease
    scale[y_norm > 0.75] = chest_ease

    xz = verts[:, [0, 2]] - center_xz[None, :]
    verts[:, [0, 2]] = center_xz[None, :] + xz * scale[:, None]
    return verts


def fit_suit_to_body_mesh(
    body_mesh_path: Path,
    output_suit_path: Path,
    measurements_mm: Optional[Dict[str, float]] = None,
) -> SuitFitResult:
    """Fit suit template to user body mesh using displacement transfer.

    Approach:
    1) Load canonical avatar + suit templates.
    2) Align canonical avatar to scanned body mesh (coarse rigid/scale).
    3) Compute non-rigid displacement field (avatar_template -> body_mesh) via k-NN transfer.
    4) Transfer displacement to suit vertices and apply mild garment ease.
    """
    warnings: List[str] = []
    template_env = os.environ.get("SUIT_TEMPLATE_GLB")
    template_path = Path(template_env) if template_env else _default_suit_template_path()
    avatar_template_env = os.environ.get("AVATAR_TEMPLATE_GLB")
    avatar_template_path = (
        Path(avatar_template_env) if avatar_template_env else _default_avatar_template_path()
    )

    fit_meta: Dict[str, object] = {
        "status": "pending",
        "solver": "knn_displacement_transfer",
        "version": "v1",
        "quality_score": None,
        "template_suit_path": str(template_path),
        "template_avatar_path": str(avatar_template_path),
        "body_mesh_path": str(body_mesh_path),
        "measurement_snapshot_mm": measurements_mm or {},
    }

    if not body_mesh_path.exists():
        warnings.append(f"Body mesh missing: {body_mesh_path}")
        fit_meta["status"] = "failed"
        return SuitFitResult("failed", warnings, None, fit_meta)

    if not template_path.exists():
        warnings.append(f"Suit template missing: {template_path}")
        fit_meta["status"] = "failed"
        return SuitFitResult("failed", warnings, None, fit_meta)
    if not avatar_template_path.exists():
        warnings.append(f"Avatar template missing: {avatar_template_path}")
        fit_meta["status"] = "failed"
        return SuitFitResult("failed", warnings, None, fit_meta)

    try:
        # Keep memory bounded on dense meshes; can be overridden for tuning.
        knn_chunk_size = int(os.environ.get("SUIT_FIT_KNN_CHUNK_SIZE", "128"))
        # Proxy/reference set sizes used for nearest-neighbor transfer.
        max_body_ref_verts = int(os.environ.get("SUIT_FIT_MAX_BODY_REF_VERTS", "3000"))
        max_avatar_ref_verts = int(os.environ.get("SUIT_FIT_MAX_AVATAR_REF_VERTS", "3500"))
        max_quality_suit_verts = int(os.environ.get("SUIT_FIT_MAX_QUALITY_SUIT_VERTS", "6000"))

        body_mesh = trimesh.load_mesh(body_mesh_path, process=False)
        if isinstance(body_mesh, trimesh.Scene):
            body_mesh = trimesh.util.concatenate(tuple(body_mesh.geometry.values()))
        body_mesh = trimesh.Trimesh(
            vertices=np.asarray(body_mesh.vertices),
            faces=np.asarray(body_mesh.faces),
            process=False,
        )

        avatar_template = _load_scene_as_single_mesh(avatar_template_path)
        suit_template = _load_scene_as_single_mesh(template_path)

        # Coarse transform canonical template into scan body frame.
        avatar_aligned = _center_and_scale_to_target(avatar_template, body_mesh)

        avatar_v = np.asarray(avatar_aligned.vertices)
        body_v = np.asarray(body_mesh.vertices)
        suit_v = np.asarray(suit_template.vertices)

        # Use reduced reference clouds for speed while preserving full suit output.
        body_ref_v = _subsample_vertices(body_v, max_body_ref_verts)
        avatar_ref_v = _subsample_vertices(avatar_v, max_avatar_ref_verts)

        # Build canonical avatar -> body displacement field.
        a2b_idx, _a2b_dist2 = _knn_indices(
            avatar_ref_v, body_ref_v, k=1, chunk_size=knn_chunk_size
        )
        body_match = body_ref_v[a2b_idx[:, 0]]
        avatar_to_body_disp = body_match - avatar_ref_v

        # Transfer displacement field to suit using weighted k-NN on avatar vertices.
        s2a_idx, s2a_dist2 = _knn_indices(
            suit_v, avatar_ref_v, k=4, chunk_size=knn_chunk_size
        )
        eps = 1e-8
        weights = 1.0 / np.maximum(s2a_dist2, eps)
        weights = weights / np.sum(weights, axis=1, keepdims=True)
        disp_samples = avatar_to_body_disp[s2a_idx]  # [Ns, 4, 3]
        transferred_disp = np.sum(disp_samples * weights[:, :, None], axis=1)

        fitted_vertices = suit_v + transferred_disp
        fitted_vertices = _apply_ease_radial_warp(fitted_vertices, measurements_mm)

        # Simple anti-penetration pass against nearest body vertices.
        s2b_idx, s2b_dist2 = _knn_indices(
            fitted_vertices, body_ref_v, k=1, chunk_size=knn_chunk_size
        )
        nearest_body = body_ref_v[s2b_idx[:, 0]]
        vec = fitted_vertices - nearest_body
        dist = np.sqrt(np.maximum(s2b_dist2[:, 0], 1e-10))
        min_clearance = np.percentile(dist, 20) * 0.15
        min_clearance = float(np.clip(min_clearance, 1e-3, 8.0))
        too_close = dist < min_clearance
        if np.any(too_close):
            push_dir = vec[too_close]
            norms = np.linalg.norm(push_dir, axis=1, keepdims=True)
            push_dir = push_dir / np.maximum(norms, 1e-8)
            push_amt = (min_clearance - dist[too_close])[:, None]
            fitted_vertices[too_close] += push_dir * push_amt
            warnings.append(
                f"Applied anti-penetration pass to {int(np.sum(too_close))} suit vertices."
            )

        fitted_suit = suit_template.copy()
        fitted_suit.vertices = fitted_vertices
        output_suit_path.parent.mkdir(parents=True, exist_ok=True)
        fitted_suit.export(output_suit_path)

        # Report a fit quality proxy: median nearest-body distance after fitting.
        suit_quality_v = _subsample_vertices(fitted_vertices, max_quality_suit_verts)
        final_idx, final_dist2 = _knn_indices(
            suit_quality_v, body_ref_v, k=1, chunk_size=knn_chunk_size
        )
        _ = final_idx
        median_clearance = float(np.median(np.sqrt(np.maximum(final_dist2[:, 0], 0.0))))
        fit_meta["status"] = "success"
        fit_meta["quality_score"] = median_clearance
        fit_meta["num_body_vertices"] = int(body_v.shape[0])
        fit_meta["num_suit_vertices"] = int(fitted_vertices.shape[0])
        fit_meta["num_body_ref_vertices"] = int(body_ref_v.shape[0])
        fit_meta["num_avatar_ref_vertices"] = int(avatar_ref_v.shape[0])
        fit_meta["num_suit_quality_vertices"] = int(suit_quality_v.shape[0])
        fit_meta["min_clearance"] = min_clearance

        return SuitFitResult("success", warnings, output_suit_path, fit_meta)
    except Exception as exc:
        warnings.append(f"Suit fit failed: {exc}")
        fit_meta["status"] = "failed"
        return SuitFitResult("failed", warnings, None, fit_meta)
