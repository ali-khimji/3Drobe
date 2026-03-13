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
    repo_root = Path(__file__).resolve().parents[5]
    return repo_root / "src" / "backend" / "assets" / "FIT_PROFILES" / "Suit_Slim.glb"


def _default_avatar_template_path() -> Path:
    repo_root = Path(__file__).resolve().parents[5]
    return repo_root / "src" / "backend" / "assets" / "AVATAR_TEMPLATE" / "avatar_base.glb"


def _load_scene_as_single_mesh(path: Path) -> trimesh.Trimesh:
    loaded = trimesh.load(path, force="scene")
    if isinstance(loaded, trimesh.Trimesh):
        return loaded.copy()

    if not isinstance(loaded, trimesh.Scene):
        raise RuntimeError(f"Unsupported mesh container: {type(loaded)}")

    geometries: List[trimesh.Trimesh] = []
    for node_name in loaded.graph.nodes_geometry:
        transform, geom_name = loaded.graph.get(node_name)
        geom = loaded.geometry[geom_name].copy()
        geom.apply_transform(transform)
        geometries.append(geom)

    if not geometries:
        raise RuntimeError(f"No geometry found in: {path}")

    return trimesh.util.concatenate(geometries)


def _as_mesh(path: Path) -> trimesh.Trimesh:
    loaded = trimesh.load_mesh(path, process=False)
    if isinstance(loaded, trimesh.Scene):
        loaded = trimesh.util.concatenate(tuple(loaded.geometry.values()))
    return trimesh.Trimesh(
        vertices=np.asarray(loaded.vertices),
        faces=np.asarray(loaded.faces),
        process=False,
    )


def _tint_mesh(mesh: trimesh.Trimesh, rgba: tuple[int, int, int, int]) -> trimesh.Trimesh:
    out = mesh.copy()
    color = np.tile(np.array(rgba, dtype=np.uint8), (len(out.vertices), 1))
    out.visual.vertex_colors = color
    return out


def _save_debug_scene(
    body_mesh: trimesh.Trimesh,
    overlay_mesh: trimesh.Trimesh,
    out_path: Path,
    body_name: str,
    overlay_name: str,
) -> None:
    scene = trimesh.Scene()
    scene.add_geometry(_tint_mesh(body_mesh, (74, 168, 255, 180)), node_name=body_name)
    scene.add_geometry(_tint_mesh(overlay_mesh, (36, 44, 56, 235)), node_name=overlay_name)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    scene.export(out_path)


def _rotation_y(angle_rad: float) -> np.ndarray:
    c = float(np.cos(angle_rad))
    s = float(np.sin(angle_rad))
    return np.array(
        [
            [c, 0.0, s, 0.0],
            [0.0, 1.0, 0.0, 0.0],
            [-s, 0.0, c, 0.0],
            [0.0, 0.0, 0.0, 1.0],
        ],
        dtype=np.float64,
    )


def _translation_matrix(offset: np.ndarray | list[float]) -> np.ndarray:
    transform = np.eye(4, dtype=np.float64)
    transform[:3, 3] = np.asarray(offset, dtype=np.float64)
    return transform


def _scale_matrix(scale: float) -> np.ndarray:
    transform = np.eye(4, dtype=np.float64)
    transform[0, 0] = scale
    transform[1, 1] = scale
    transform[2, 2] = scale
    return transform


def _torso_vertices(vertices: np.ndarray) -> np.ndarray:
    mins = vertices.min(axis=0)
    maxs = vertices.max(axis=0)
    height = max(maxs[1] - mins[1], 1e-6)
    y_norm = (vertices[:, 1] - mins[1]) / height
    mask = (y_norm >= 0.18) & (y_norm <= 0.82)
    torso = vertices[mask]
    return torso if torso.shape[0] >= 32 else vertices


def _compute_horizontal_principal_angle(vertices: np.ndarray) -> float:
    torso = _torso_vertices(vertices)
    xz = torso[:, [0, 2]].astype(np.float64, copy=False)
    xz = xz - np.mean(xz, axis=0, keepdims=True)
    cov = np.cov(xz, rowvar=False)
    eigvals, eigvecs = np.linalg.eigh(cov)
    principal = eigvecs[:, np.argmax(eigvals)]

    # Canonicalize sign so equivalent axes map to the same yaw.
    if principal[0] < 0:
        principal = -principal

    return float(np.arctan2(principal[1], principal[0]))


def _horizontal_center(vertices: np.ndarray) -> np.ndarray:
    mins = vertices.min(axis=0)
    maxs = vertices.max(axis=0)
    return np.array(
        [
            (mins[0] + maxs[0]) * 0.5,
            0.0,
            (mins[2] + maxs[2]) * 0.5,
        ],
        dtype=np.float64,
    )


def _torso_anchor_xz(vertices: np.ndarray) -> np.ndarray:
    mins = vertices.min(axis=0)
    maxs = vertices.max(axis=0)
    height = max(maxs[1] - mins[1], 1e-6)
    y_norm = (vertices[:, 1] - mins[1]) / height
    # Use lower-to-mid torso to avoid arm spread and head skewing alignment.
    mask = (y_norm >= 0.26) & (y_norm <= 0.58)
    region = vertices[mask]
    if region.shape[0] < 24:
        region = _torso_vertices(vertices)
    x_median = float(np.median(region[:, 0]))
    # Bias depth anchoring toward the torso back plane. This keeps the avatar
    # from sitting too far forward when chest or abdomen volume differs.
    z_q = np.percentile(region[:, 2], [8, 82])
    z_back = float(z_q[0])
    z_front = float(z_q[1])
    z_anchor = z_back + 0.24 * (z_front - z_back)
    return np.array(
        [
            x_median,
            z_anchor,
        ],
        dtype=np.float64,
    )


def _torso_back_plane_z(vertices: np.ndarray) -> float:
    mins = vertices.min(axis=0)
    maxs = vertices.max(axis=0)
    height = max(maxs[1] - mins[1], 1e-6)
    y_norm = (vertices[:, 1] - mins[1]) / height
    mask = (y_norm >= 0.26) & (y_norm <= 0.62)
    region = vertices[mask]
    if region.shape[0] < 24:
        region = _torso_vertices(vertices)
    return float(np.percentile(region[:, 2], 10))


def _back_profile_anchor_z(vertices: np.ndarray) -> float:
    mins = vertices.min(axis=0)
    maxs = vertices.max(axis=0)
    height = max(maxs[1] - mins[1], 1e-6)
    y_norm = (vertices[:, 1] - mins[1]) / height

    # Cross-check the back plane at multiple stable body zones so depth
    # alignment is not driven by torso alone.
    zones = (
        (0.72, 0.88, 0.35),  # upper back / shoulder blades
        (0.48, 0.68, 0.40),  # torso
        (0.26, 0.42, 0.25),  # pelvis / upper hip
    )

    anchors: list[float] = []
    weights: list[float] = []
    for low, high, weight in zones:
        mask = (y_norm >= low) & (y_norm <= high)
        region = vertices[mask]
        if region.shape[0] < 24:
            continue
        anchors.append(float(np.percentile(region[:, 2], 10)))
        weights.append(weight)

    if not anchors:
        return _torso_back_plane_z(vertices)

    weights_np = np.asarray(weights, dtype=np.float64)
    weights_np = weights_np / np.sum(weights_np)
    return float(np.dot(np.asarray(anchors, dtype=np.float64), weights_np))


def _head_back_anchor_xz(vertices: np.ndarray) -> np.ndarray:
    mins = vertices.min(axis=0)
    maxs = vertices.max(axis=0)
    height = max(maxs[1] - mins[1], 1e-6)
    y_norm = (vertices[:, 1] - mins[1]) / height

    mask = (y_norm >= 0.90) & (y_norm <= 0.995)
    region = vertices[mask]
    if region.shape[0] < 16:
        torso_anchor = _torso_anchor_xz(vertices)
        return torso_anchor.copy()

    return np.array(
        [
            float(np.median(region[:, 0])),
            float(np.percentile(region[:, 2], 8)),
        ],
        dtype=np.float64,
    )


def _band_stat_profile(vertices: np.ndarray, num_bands: int = 48) -> dict[str, np.ndarray]:
    mins = vertices.min(axis=0)
    maxs = vertices.max(axis=0)
    height = max(maxs[1] - mins[1], 1e-6)
    y_edges = np.linspace(mins[1], maxs[1], num_bands + 1)
    y_centers = 0.5 * (y_edges[:-1] + y_edges[1:])

    x_spans = np.zeros(num_bands, dtype=np.float64)
    z_spans = np.zeros(num_bands, dtype=np.float64)
    counts = np.zeros(num_bands, dtype=np.int64)
    for idx in range(num_bands):
        low = y_edges[idx]
        high = y_edges[idx + 1]
        if idx == num_bands - 1:
            mask = (vertices[:, 1] >= low) & (vertices[:, 1] <= high)
        else:
            mask = (vertices[:, 1] >= low) & (vertices[:, 1] < high)
        band = vertices[mask]
        counts[idx] = band.shape[0]
        if band.shape[0] < 8:
            continue
        x_q = np.percentile(band[:, 0], [5, 95])
        z_q = np.percentile(band[:, 2], [5, 95])
        x_spans[idx] = float(x_q[1] - x_q[0])
        z_spans[idx] = float(z_q[1] - z_q[0])

    return {
        "y": y_centers,
        "y_norm": (y_centers - mins[1]) / height,
        "x_span": x_spans,
        "z_span": z_spans,
        "width_score": x_spans + 0.35 * z_spans,
        "count": counts,
    }


def _band_depth_surface_profile(vertices: np.ndarray, num_bands: int = 48) -> dict[str, np.ndarray]:
    mins = vertices.min(axis=0)
    maxs = vertices.max(axis=0)
    min_y = mins[1]
    height = max(maxs[1] - min_y, 1e-6)
    band_edges = np.linspace(min_y, maxs[1], num_bands + 1)

    back_z = np.zeros(num_bands, dtype=np.float64)
    front_z = np.zeros(num_bands, dtype=np.float64)
    center_z = np.zeros(num_bands, dtype=np.float64)

    prev_back_z = float(np.percentile(vertices[:, 2], 10))
    prev_front_z = float(np.percentile(vertices[:, 2], 90))
    prev_center_z = float(np.median(vertices[:, 2]))

    for band_idx in range(num_bands):
        low = band_edges[band_idx]
        high = band_edges[band_idx + 1]
        if band_idx == num_bands - 1:
            band_mask = (vertices[:, 1] >= low) & (vertices[:, 1] <= high)
        else:
            band_mask = (vertices[:, 1] >= low) & (vertices[:, 1] < high)
        band = vertices[band_mask]
        if band.shape[0] < 12:
            back_z[band_idx] = prev_back_z
            front_z[band_idx] = prev_front_z
            center_z[band_idx] = prev_center_z
            continue

        zq = np.percentile(band[:, 2], [6, 50, 94])
        back_z[band_idx] = float(zq[0])
        center_z[band_idx] = float(zq[1])
        front_z[band_idx] = float(zq[2])
        prev_back_z = back_z[band_idx]
        prev_center_z = center_z[band_idx]
        prev_front_z = front_z[band_idx]

    y_norm = (0.5 * (band_edges[:-1] + band_edges[1:]) - min_y) / height
    return {
        "y_norm": y_norm,
        "back_z": _smooth_1d(back_z),
        "center_z": _smooth_1d(center_z),
        "front_z": _smooth_1d(front_z),
    }


def _refine_yaw_delta(
    template_vertices: np.ndarray,
    target_vertices: np.ndarray,
    initial_delta: float,
) -> tuple[float, float]:
    template_torso = _subsample_vertices(_torso_vertices(template_vertices), 1200)
    target_torso = _subsample_vertices(_torso_vertices(target_vertices), 1800)
    if template_torso.shape[0] < 16 or target_torso.shape[0] < 16:
        return initial_delta, 0.0

    template_center = _horizontal_center(template_torso)
    target_center = _horizontal_center(target_torso)
    centered_template = template_torso - template_center
    centered_target = target_torso - target_center

    def score(delta: float) -> float:
        rot = _rotation_y(delta)[:3, :3]
        rotated = centered_template @ rot.T
        rotated[:, 1] = centered_template[:, 1]
        rotated += target_center
        _, dist2 = _knn_indices(rotated, target_torso, k=1, chunk_size=256)
        return float(np.median(dist2[:, 0]))

    best_delta = initial_delta
    best_score = score(initial_delta)

    # Coarse then fine local search around the PCA yaw to correct small residual drift.
    for span_deg, step_deg in ((14.0, 2.0), (4.0, 0.5), (1.0, 0.2)):
        span = np.deg2rad(span_deg)
        step = np.deg2rad(step_deg)
        candidates = np.arange(best_delta - span, best_delta + span + step * 0.5, step)
        for candidate in candidates:
            candidate_score = score(float(candidate))
            if candidate_score < best_score:
                best_delta = float(candidate)
                best_score = candidate_score

    return best_delta, float(np.rad2deg(best_delta - initial_delta))


def _rotation_2d(angle_rad: float) -> np.ndarray:
    c = float(np.cos(angle_rad))
    s = float(np.sin(angle_rad))
    return np.array([[c, -s], [s, c]], dtype=np.float64)


def _rigid_icp_horizontal(
    template_vertices: np.ndarray,
    target_vertices: np.ndarray,
    max_iterations: int = 10,
    max_step_deg: float = 2.5,
    max_total_deg: float = 10.0,
) -> tuple[float, np.ndarray, float]:
    template_torso = _subsample_vertices(_torso_vertices(template_vertices), 1400)
    target_torso = _subsample_vertices(_torso_vertices(target_vertices), 1800)
    if template_torso.shape[0] < 16 or target_torso.shape[0] < 16:
        return 0.0, np.zeros(2, dtype=np.float64), 0.0

    template_xz = template_torso[:, [0, 2]].astype(np.float64, copy=False)
    target_xz = target_torso[:, [0, 2]].astype(np.float64, copy=False)
    total_angle = 0.0
    total_translation = np.zeros(2, dtype=np.float64)

    prev_error = np.inf
    for _ in range(max_iterations):
        idx, dist2 = _knn_indices(
            np.column_stack([template_xz[:, 0], np.zeros(template_xz.shape[0]), template_xz[:, 1]]),
            np.column_stack([target_xz[:, 0], np.zeros(target_xz.shape[0]), target_xz[:, 1]]),
            k=1,
            chunk_size=256,
        )
        matched = target_xz[idx[:, 0]]

        src_center = np.mean(template_xz, axis=0)
        dst_center = np.mean(matched, axis=0)
        src_centered = template_xz - src_center
        dst_centered = matched - dst_center

        cov = src_centered.T @ dst_centered
        u, _, vt = np.linalg.svd(cov)
        rot = vt.T @ u.T
        if np.linalg.det(rot) < 0:
            vt[-1, :] *= -1.0
            rot = vt.T @ u.T

        delta_angle = float(np.arctan2(rot[1, 0], rot[0, 0]))
        max_step = np.deg2rad(max_step_deg)
        delta_angle = float(np.clip(delta_angle, -max_step, max_step))
        if abs(total_angle + delta_angle) > np.deg2rad(max_total_deg):
            allowed = np.sign(delta_angle) * max(0.0, np.deg2rad(max_total_deg) - abs(total_angle))
            delta_angle = float(allowed)

        rot2 = _rotation_2d(delta_angle)
        delta_translation = dst_center - (src_center @ rot2.T)

        template_xz = template_xz @ rot2.T
        template_xz += delta_translation

        total_angle += delta_angle
        total_translation = total_translation @ rot2.T + delta_translation

        error = float(np.median(dist2[:, 0]))
        if abs(prev_error - error) < 1e-5:
            prev_error = error
            break
        prev_error = error

    return total_angle, total_translation, float(np.sqrt(max(prev_error, 0.0)))


def _align_template_to_body(
    template_mesh: trimesh.Trimesh,
    target_mesh: trimesh.Trimesh,
) -> tuple[trimesh.Trimesh, dict[str, float], np.ndarray]:
    mesh = template_mesh.copy()
    transform = np.eye(4, dtype=np.float64)
    t_min, t_max = mesh.bounds.copy()
    b_min, b_max = target_mesh.bounds.copy()

    t_size = np.maximum(t_max - t_min, 1e-6)
    b_size = np.maximum(b_max - b_min, 1e-6)

    # Anchor scale on exact body height so feet/head line up as closely as possible.
    height_scale = float(b_size[1] / t_size[1])
    mesh.apply_scale(height_scale)
    transform = _scale_matrix(height_scale) @ transform

    # First align the feet plane and the back-of-head anchor.
    scaled_min, scaled_max = mesh.bounds.copy()
    scaled_center_xz = _head_back_anchor_xz(np.asarray(mesh.vertices))
    body_center_xz = _head_back_anchor_xz(np.asarray(target_mesh.vertices))
    initial_translation = np.array(
        [
            body_center_xz[0] - scaled_center_xz[0],
            b_min[1] - scaled_min[1],
            body_center_xz[1] - scaled_center_xz[1],
        ],
        dtype=np.float64,
    )
    mesh.apply_translation(initial_translation)
    transform = _translation_matrix(initial_translation) @ transform

    # Match the back profile after the coarse anchor so the template does not
    # sit forward of the scanned body in side view.
    body_back_z = _back_profile_anchor_z(np.asarray(target_mesh.vertices))
    mesh_back_z = _back_profile_anchor_z(np.asarray(mesh.vertices))
    back_plane_translation = np.array([0.0, 0.0, body_back_z - mesh_back_z], dtype=np.float64)
    mesh.apply_translation(back_plane_translation)
    transform = _translation_matrix(back_plane_translation) @ transform

    # Then apply a coarse yaw alignment around the body-foot anchor.
    body_angle = _compute_horizontal_principal_angle(np.asarray(target_mesh.vertices))
    template_angle = _compute_horizontal_principal_angle(np.asarray(mesh.vertices))
    coarse_yaw_delta = body_angle - template_angle
    yaw_delta, yaw_refinement_deg = _refine_yaw_delta(
        np.asarray(mesh.vertices),
        np.asarray(target_mesh.vertices),
        coarse_yaw_delta,
    )
    foot_anchor = np.array([body_center_xz[0], b_min[1], body_center_xz[1]], dtype=np.float64)
    mesh.apply_translation(-foot_anchor)
    mesh.apply_transform(_rotation_y(yaw_delta))
    mesh.apply_translation(foot_anchor)
    transform = (
        _translation_matrix(foot_anchor)
        @ _rotation_y(yaw_delta)
        @ _translation_matrix(-foot_anchor)
        @ transform
    )

    # Re-anchor after rotation to keep feet/head vertically aligned.
    rotated_min, _ = mesh.bounds.copy()
    rotated_center_xz = _head_back_anchor_xz(np.asarray(mesh.vertices))
    reanchor_translation = np.array(
        [
            body_center_xz[0] - rotated_center_xz[0],
            b_min[1] - rotated_min[1],
            0.0,
        ],
        dtype=np.float64,
    )
    mesh.apply_translation(reanchor_translation)
    transform = _translation_matrix(reanchor_translation) @ transform

    rotated_back_z = _back_profile_anchor_z(np.asarray(mesh.vertices))
    back_plane_retranslation = np.array(
        [0.0, 0.0, body_back_z - rotated_back_z],
        dtype=np.float64,
    )
    mesh.apply_translation(back_plane_retranslation)
    transform = _translation_matrix(back_plane_retranslation) @ transform

    icp_yaw_delta, icp_translation_xz, icp_error = _rigid_icp_horizontal(
        np.asarray(mesh.vertices),
        np.asarray(target_mesh.vertices),
    )
    if abs(icp_yaw_delta) > 1e-6 or np.linalg.norm(icp_translation_xz) > 1e-6:
        mesh.apply_translation(-foot_anchor)
        mesh.apply_transform(_rotation_y(icp_yaw_delta))
        mesh.apply_translation(foot_anchor)
        transform = (
            _translation_matrix(foot_anchor)
            @ _rotation_y(icp_yaw_delta)
            @ _translation_matrix(-foot_anchor)
            @ transform
        )
        icp_translation = np.array([icp_translation_xz[0], 0.0, icp_translation_xz[1]])
        mesh.apply_translation(icp_translation)
        transform = _translation_matrix(icp_translation) @ transform

        icp_min, _ = mesh.bounds.copy()
        icp_center_xz = _head_back_anchor_xz(np.asarray(mesh.vertices))
        icp_reanchor_translation = np.array(
            [
                body_center_xz[0] - icp_center_xz[0],
                b_min[1] - icp_min[1],
                0.0,
            ],
            dtype=np.float64,
        )
        mesh.apply_translation(icp_reanchor_translation)
        transform = _translation_matrix(icp_reanchor_translation) @ transform

        icp_back_z = _back_profile_anchor_z(np.asarray(mesh.vertices))
        icp_back_retranslation = np.array(
            [0.0, 0.0, body_back_z - icp_back_z],
            dtype=np.float64,
        )
        mesh.apply_translation(icp_back_retranslation)
        transform = _translation_matrix(icp_back_retranslation) @ transform

    return mesh, {
        "height_scale": height_scale,
        "body_yaw_deg": float(np.rad2deg(body_angle)),
        "template_yaw_deg": float(np.rad2deg(template_angle)),
        "coarse_yaw_delta_deg": float(np.rad2deg(coarse_yaw_delta)),
        "refined_yaw_delta_deg": float(np.rad2deg(yaw_delta)),
        "yaw_refinement_delta_deg": yaw_refinement_deg,
        "icp_yaw_delta_deg": float(np.rad2deg(icp_yaw_delta)),
        "icp_translation_x": float(icp_translation_xz[0]),
        "icp_translation_z": float(icp_translation_xz[1]),
        "icp_error": icp_error,
    }, transform


def _knn_indices(
    query_vertices: np.ndarray,
    reference_vertices: np.ndarray,
    k: int = 1,
    chunk_size: int = 768,
) -> tuple[np.ndarray, np.ndarray]:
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
    if max_points <= 0 or vertices.shape[0] <= max_points:
        return vertices
    idx = np.linspace(0, vertices.shape[0] - 1, num=max_points, dtype=np.int64)
    return vertices[idx]


def _derive_avatar_region_warp(
    aligned_avatar_vertices: np.ndarray,
    body_vertices: np.ndarray,
    num_bands: int = 24,
) -> dict[str, np.ndarray]:
    avatar_profile = _build_band_profile(aligned_avatar_vertices, num_bands)
    body_profile = _build_band_profile(body_vertices, num_bands)
    avatar_stats = _band_stat_profile(aligned_avatar_vertices, num_bands)
    body_stats = _band_stat_profile(body_vertices, num_bands)
    avatar_depth = _band_depth_surface_profile(aligned_avatar_vertices, num_bands)
    body_depth = _band_depth_surface_profile(body_vertices, num_bands)

    raw_width_scale = body_stats["x_span"] / np.maximum(avatar_stats["x_span"], 1e-5)
    raw_depth_scale = body_stats["z_span"] / np.maximum(avatar_stats["z_span"], 1e-5)
    width_scale = np.clip(1.0 + (raw_width_scale - 1.0) * 0.55, 0.90, 1.16)
    depth_scale = np.clip(1.0 + (raw_depth_scale - 1.0) * 0.40, 0.92, 1.12)
    upper_back_focus = np.exp(-((avatar_profile["y_norm"] - 0.74) / 0.12) ** 2)
    low_mid_back_focus = np.exp(-((avatar_profile["y_norm"] - 0.56) / 0.11) ** 2)
    lower_torso_focus = np.exp(-((avatar_profile["y_norm"] - 0.42) / 0.14) ** 2)
    seat_focus = np.exp(-((avatar_profile["y_norm"] - 0.34) / 0.12) ** 2)
    rear_thigh_focus = np.exp(-((avatar_profile["y_norm"] - 0.24) / 0.10) ** 2)
    leg_focus = np.exp(-((avatar_profile["y_norm"] - 0.18) / 0.16) ** 2)
    width_scale = width_scale * (
        1.0 + 0.014 * lower_torso_focus + 0.010 * seat_focus + 0.012 * rear_thigh_focus + 0.012 * leg_focus
    )
    depth_scale = depth_scale * (
        1.0
        + 0.036 * upper_back_focus
        + 0.050 * low_mid_back_focus
        + 0.028 * lower_torso_focus
        + 0.014 * seat_focus
        + 0.020 * rear_thigh_focus
        + 0.018 * leg_focus
    )
    width_scale = np.clip(width_scale, 0.90, 1.20)
    depth_scale = np.clip(depth_scale, 0.92, 1.18)
    back_delta_z = np.clip(body_depth["back_z"] - avatar_depth["back_z"], -10.0, 14.0)
    front_delta_z = np.clip(body_depth["front_z"] - avatar_depth["front_z"], -8.0, 12.0)

    center_shift_x = body_profile["center_x"] - avatar_profile["center_x"]
    center_shift_z = body_profile["center_z"] - avatar_profile["center_z"]
    shift_limit = np.maximum(avatar_profile["radius"] * 0.10, 6.0)
    center_shift_x = np.clip(center_shift_x, -shift_limit, shift_limit) * 0.14
    center_shift_z = np.clip(center_shift_z, -shift_limit, shift_limit) * 0.18

    avatar_min_y = float(np.min(aligned_avatar_vertices[:, 1]))
    avatar_height = float(
        max(np.max(aligned_avatar_vertices[:, 1]) - avatar_min_y, 1e-6)
    )
    body_min_y = float(np.min(body_vertices[:, 1]))
    body_height = float(max(np.max(body_vertices[:, 1]) - body_min_y, 1e-6))
    avatar_band_y = avatar_min_y + avatar_profile["y_norm"] * avatar_height
    body_band_y = body_min_y + body_profile["y_norm"] * body_height
    delta_y = (body_band_y - avatar_band_y) * 0.14

    y_norm = avatar_profile["y_norm"]
    stability = np.ones_like(y_norm)
    stability *= 1.0 - 0.75 * np.exp(-((y_norm - 0.97) / 0.05) ** 2)
    stability *= 1.0 - 0.55 * np.exp(-((y_norm - 0.08) / 0.06) ** 2)

    return {
        "y_norm": y_norm,
        "scale_x": _smooth_1d(width_scale * stability + (1.0 - stability)),
        "scale_z": _smooth_1d(depth_scale * stability + (1.0 - stability)),
        "center_shift_x": _smooth_1d(center_shift_x * stability),
        "center_shift_z": _smooth_1d(center_shift_z * stability),
        "delta_y": _smooth_1d(delta_y * stability),
        "back_delta_z": _smooth_1d(back_delta_z * stability),
        "front_delta_z": _smooth_1d(front_delta_z * stability),
        "source_min_y": avatar_min_y,
        "source_height": avatar_height,
    }


def _apply_region_warp_to_mesh(
    mesh: trimesh.Trimesh,
    warp: dict[str, np.ndarray],
    center_shift_scale: float = 1.0,
) -> tuple[trimesh.Trimesh, np.ndarray]:
    out = mesh.copy()
    verts = out.vertices.copy()
    mins = verts.min(axis=0)
    maxs = verts.max(axis=0)
    center_x = float((mins[0] + maxs[0]) * 0.5)
    center_z = float((mins[2] + maxs[2]) * 0.5)

    source_min_y = float(warp.get("source_min_y", mins[1]))
    source_height = float(warp.get("source_height", max(maxs[1] - mins[1], 1e-6)))
    y_norm = np.clip((verts[:, 1] - source_min_y) / source_height, 0.0, 1.0)
    band_y = warp["y_norm"]
    scale_x = np.interp(y_norm, band_y, warp["scale_x"])
    scale_z = np.interp(y_norm, band_y, warp["scale_z"])
    shift_x = np.interp(y_norm, band_y, warp["center_shift_x"]) * center_shift_scale
    shift_z = np.interp(y_norm, band_y, warp["center_shift_z"]) * center_shift_scale
    delta_y = np.interp(y_norm, band_y, warp["delta_y"])
    back_delta_z = np.interp(y_norm, band_y, warp.get("back_delta_z", np.zeros_like(band_y)))
    front_delta_z = np.interp(y_norm, band_y, warp.get("front_delta_z", np.zeros_like(band_y)))
    radial_x = np.abs(verts[:, 0] - center_x)
    low_mid_back_focus = np.exp(-((y_norm - 0.56) / 0.11) ** 2)
    lower_torso_focus = np.exp(-((y_norm - 0.42) / 0.14) ** 2)
    seat_focus = np.exp(-((y_norm - 0.34) / 0.12) ** 2)
    rear_thigh_focus = np.exp(-((y_norm - 0.24) / 0.10) ** 2)
    leg_focus = np.exp(-((y_norm - 0.18) / 0.16) ** 2)
    outer_body_bias = np.clip(
        radial_x / max(np.percentile(radial_x, 74), 1e-6),
        0.0,
        1.0,
    )
    scale_x = scale_x * (
        1.0
        + 0.016 * lower_torso_focus * outer_body_bias
        + 0.010 * seat_focus * outer_body_bias
        + 0.014 * rear_thigh_focus * outer_body_bias
        + 0.012 * leg_focus * outer_body_bias
    )
    scale_z = scale_z * (
        1.0
        + 0.032 * low_mid_back_focus
        + 0.024 * lower_torso_focus
        + 0.014 * seat_focus
        + 0.022 * rear_thigh_focus
        + 0.018 * leg_focus
    )
    verts[:, 0] = center_x + (verts[:, 0] - center_x) * scale_x + shift_x
    verts[:, 2] = center_z + (verts[:, 2] - center_z) * scale_z + shift_z
    back_span = max(center_z - mins[2], 1e-6)
    front_span = max(maxs[2] - center_z, 1e-6)
    backness = np.clip((center_z - verts[:, 2]) / back_span, 0.0, 1.0)
    frontness = np.clip((verts[:, 2] - center_z) / front_span, 0.0, 1.0)
    back_match = (
        0.44 * low_mid_back_focus
        + 0.30 * lower_torso_focus
        + 0.16 * seat_focus
        + 0.26 * rear_thigh_focus
        + 0.08 * leg_focus
    )
    front_match = 0.36 * low_mid_back_focus + 0.30 * lower_torso_focus + 0.18 * rear_thigh_focus + 0.24 * leg_focus
    verts[:, 2] = verts[:, 2] + back_delta_z * backness * back_match
    verts[:, 2] = verts[:, 2] + front_delta_z * frontness * front_match
    verts[:, 1] = verts[:, 1] + delta_y
    out.vertices = verts
    return out, np.zeros(verts.shape[0], dtype=bool)


def _smooth_1d(values: np.ndarray) -> np.ndarray:
    kernel = np.array([1.0, 2.0, 3.0, 2.0, 1.0], dtype=np.float64)
    kernel = kernel / kernel.sum()
    padded = np.pad(values, (2, 2), mode="edge")
    return np.convolve(padded, kernel, mode="valid")


def _build_band_profile(vertices: np.ndarray, num_bands: int) -> dict[str, np.ndarray]:
    mins = vertices.min(axis=0)
    maxs = vertices.max(axis=0)
    min_y = mins[1]
    max_y = maxs[1]
    height = max(max_y - min_y, 1e-6)
    band_edges = np.linspace(min_y, max_y, num_bands + 1)

    centers_x = np.zeros(num_bands, dtype=np.float64)
    centers_z = np.zeros(num_bands, dtype=np.float64)
    radii = np.zeros(num_bands, dtype=np.float64)

    prev_center_x = float((mins[0] + maxs[0]) * 0.5)
    prev_center_z = float((mins[2] + maxs[2]) * 0.5)
    prev_radius = float(max(maxs[0] - mins[0], maxs[2] - mins[2]) * 0.5)

    for band_idx in range(num_bands):
        low = band_edges[band_idx]
        high = band_edges[band_idx + 1]
        if band_idx == num_bands - 1:
            mask = (vertices[:, 1] >= low) & (vertices[:, 1] <= high)
        else:
            mask = (vertices[:, 1] >= low) & (vertices[:, 1] < high)
        band = vertices[mask]

        if band.shape[0] < 8:
            centers_x[band_idx] = prev_center_x
            centers_z[band_idx] = prev_center_z
            radii[band_idx] = prev_radius
            continue

        x_q = np.percentile(band[:, 0], [5, 50, 95])
        z_q = np.percentile(band[:, 2], [5, 50, 95])

        center_x = float(x_q[1])
        center_z = float(z_q[1])
        radius_x = float(max(x_q[2] - x_q[1], x_q[1] - x_q[0]))
        radius_z = float(max(z_q[2] - z_q[1], z_q[1] - z_q[0]))
        radius = max((radius_x + radius_z) * 0.5, 1e-5)

        centers_x[band_idx] = center_x
        centers_z[band_idx] = center_z
        radii[band_idx] = radius
        prev_center_x = center_x
        prev_center_z = center_z
        prev_radius = radius

    y_norm = (0.5 * (band_edges[:-1] + band_edges[1:]) - min_y) / height
    return {
        "y_norm": y_norm,
        "center_x": _smooth_1d(centers_x),
        "center_z": _smooth_1d(centers_z),
        "radius": _smooth_1d(radii),
    }


def _derive_suit_region_scales(
    aligned_avatar_vertices: np.ndarray,
    warped_avatar_vertices: np.ndarray,
    measurements_mm: Optional[Dict[str, float]],
    num_bands: int = 24,
) -> dict[str, np.ndarray]:
    base = _build_band_profile(aligned_avatar_vertices, num_bands)
    warped = _build_band_profile(warped_avatar_vertices, num_bands)
    base_stats = _band_stat_profile(aligned_avatar_vertices, num_bands)
    warped_stats = _band_stat_profile(warped_avatar_vertices, num_bands)

    raw_scale = warped["radius"] / np.maximum(base["radius"], 1e-5)
    band_scale = 1.0 + (raw_scale - 1.0) * 0.22
    raw_width_scale = warped_stats["x_span"] / np.maximum(base_stats["x_span"], 1e-5)
    raw_depth_scale = warped_stats["z_span"] / np.maximum(base_stats["z_span"], 1e-5)
    width_scale = 1.0 + (raw_width_scale - 1.0) * 0.72
    depth_scale = 1.0 + (raw_depth_scale - 1.0) * 0.36
    shoulder_ease = np.exp(-((base["y_norm"] - 0.84) / 0.07) ** 2)
    upper_back_ease = np.exp(-((base["y_norm"] - 0.76) / 0.12) ** 2)
    lower_torso_ease = np.exp(-((base["y_norm"] - 0.42) / 0.14) ** 2)
    leg_ease = np.exp(-((base["y_norm"] - 0.20) / 0.16) ** 2)

    ease = np.full_like(band_scale, 1.025)
    if measurements_mm:
        ease += 0.005

    band_scale = band_scale * (1.0 + 0.006 * shoulder_ease)
    width_scale = width_scale * (
        1.0 + 0.012 * shoulder_ease + 0.016 * lower_torso_ease + 0.010 * leg_ease
    )
    depth_scale = depth_scale * (
        1.0
        + 0.026 * shoulder_ease
        + 0.028 * upper_back_ease
        + 0.020 * lower_torso_ease
        + 0.012 * leg_ease
    )
    band_scale = np.clip(band_scale * ease, 1.00, 1.10)
    width_scale = np.clip(width_scale * ease, 0.98, 1.21)
    depth_scale = np.clip(depth_scale * ease, 1.00, 1.13)

    shift_limit = np.maximum(base["radius"] * 0.12, 4.0)
    center_shift_x = np.clip(warped["center_x"] - base["center_x"], -shift_limit, shift_limit)
    center_shift_z = np.clip(warped["center_z"] - base["center_z"], -shift_limit, shift_limit)
    center_shift_x = center_shift_x * 0.18
    center_shift_z = center_shift_z * 0.12
    base_min_y = float(np.min(aligned_avatar_vertices[:, 1]))
    base_height = float(
        max(np.max(aligned_avatar_vertices[:, 1]) - base_min_y, 1e-6)
    )
    avatar_y_norm = np.clip((aligned_avatar_vertices[:, 1] - base_min_y) / base_height, 0.0, 1.0)
    avatar_delta_y = warped_avatar_vertices[:, 1] - aligned_avatar_vertices[:, 1]
    band_delta_y = np.zeros(num_bands, dtype=np.float64)
    band_edges = np.linspace(0.0, 1.0, num_bands + 1)
    for idx in range(num_bands):
        low = band_edges[idx]
        high = band_edges[idx + 1]
        if idx == num_bands - 1:
            mask = (avatar_y_norm >= low) & (avatar_y_norm <= high)
        else:
            mask = (avatar_y_norm >= low) & (avatar_y_norm < high)
        if np.any(mask):
            band_delta_y[idx] = float(np.median(avatar_delta_y[mask]))
        elif idx > 0:
            band_delta_y[idx] = band_delta_y[idx - 1]

    return {
        "y_norm": base["y_norm"],
        "scale": _smooth_1d(band_scale),
        "scale_x": _smooth_1d(width_scale),
        "scale_z": _smooth_1d(depth_scale),
        "center_shift_x": _smooth_1d(center_shift_x),
        "center_shift_z": _smooth_1d(center_shift_z),
        "delta_y": _smooth_1d(band_delta_y * 0.25),
        "source_min_y": base_min_y,
        "source_height": base_height,
    }


def _apply_region_scales_to_suit(
    suit_mesh: trimesh.Trimesh,
    region_scales: dict[str, np.ndarray],
) -> trimesh.Trimesh:
    mesh = suit_mesh.copy()
    verts = mesh.vertices.copy()
    mins = verts.min(axis=0)
    maxs = verts.max(axis=0)
    center_x = float((mins[0] + maxs[0]) * 0.5)
    center_z = float((mins[2] + maxs[2]) * 0.5)

    source_min_y = float(region_scales.get("source_min_y", mins[1]))
    source_height = float(region_scales.get("source_height", max(maxs[1] - mins[1], 1e-6)))
    y_norm = np.clip((verts[:, 1] - source_min_y) / source_height, 0.0, 1.0)
    band_y = region_scales["y_norm"]
    scale = np.interp(y_norm, band_y, region_scales["scale"])
    scale_x = np.interp(y_norm, band_y, region_scales["scale_x"])
    scale_z = np.interp(y_norm, band_y, region_scales["scale_z"])
    shift_x = np.interp(y_norm, band_y, region_scales["center_shift_x"])
    shift_z = np.interp(y_norm, band_y, region_scales["center_shift_z"])
    delta_y = np.interp(y_norm, band_y, region_scales["delta_y"])
    hip_damp = 1.0 - 0.72 * np.exp(-((y_norm - 0.52) / 0.12) ** 2)
    shift_x = shift_x * hip_damp
    shift_z = shift_z * hip_damp
    radial_x = np.abs(verts[:, 0] - center_x)
    shoulder_focus = np.exp(-((y_norm - 0.84) / 0.07) ** 2)
    upper_torso_focus = np.exp(-((y_norm - 0.70) / 0.18) ** 2)
    hip_back_focus = np.exp(-((y_norm - 0.46) / 0.15) ** 2)
    lower_torso_focus = np.exp(-((y_norm - 0.40) / 0.14) ** 2)
    leg_focus = np.exp(-((y_norm - 0.20) / 0.16) ** 2)
    outer_shoulder_bias = np.clip(
        radial_x / max(np.percentile(radial_x, 85), 1e-6),
        0.0,
        1.0,
    )
    shoulder_cap_ease = shoulder_focus * (0.35 + 0.65 * outer_shoulder_bias)
    combined_x_scale = 1.0 + ((scale * scale_x) - 1.0) * 0.95
    combined_z_scale = 1.0 + ((scale * scale_z) - 1.0) * 0.80
    lower_torso_ease = lower_torso_focus * (0.45 + 0.55 * np.clip(radial_x / max(np.percentile(radial_x, 75), 1e-6), 0.0, 1.0))
    leg_side_ease = leg_focus * np.clip(radial_x / max(np.percentile(radial_x, 72), 1e-6), 0.0, 1.0)
    combined_x_scale = combined_x_scale * (
        1.0 + 0.010 * shoulder_cap_ease + 0.014 * lower_torso_ease + 0.010 * leg_side_ease
    )
    combined_z_scale = combined_z_scale * (
        1.0 + 0.032 * shoulder_cap_ease + 0.018 * lower_torso_ease + 0.014 * leg_side_ease
    )
    verts[:, 0] = center_x + (verts[:, 0] - center_x) * combined_x_scale + shift_x * 0.08
    verts[:, 2] = center_z + (verts[:, 2] - center_z) * combined_z_scale + shift_z * 0.06
    back_span = max(center_z - mins[2], 1e-6)
    depth_span = max(maxs[2] - mins[2], 1e-6)
    backness = np.clip((center_z - verts[:, 2]) / back_span, 0.0, 1.0)
    verts[:, 2] = verts[:, 2] - depth_span * (
        0.034 * backness * upper_torso_focus
        + 0.030 * backness * hip_back_focus
        + 0.012 * backness * shoulder_focus
        + 0.014 * backness * lower_torso_focus
        + 0.010 * backness * leg_focus
    )
    shoulder_lift = depth_span * 0.022 * shoulder_cap_ease
    verts[:, 1] = verts[:, 1] + shoulder_lift
    verts[:, 1] = verts[:, 1] + delta_y
    mesh.vertices = verts
    return mesh


def _apply_clearance_to_suit(
    suit_mesh: trimesh.Trimesh,
    body_ref_vertices: np.ndarray,
    chunk_size: int,
) -> tuple[trimesh.Trimesh, float, int]:
    mesh = suit_mesh.copy()
    fitted_vertices = mesh.vertices.copy()
    s2b_idx, s2b_dist2 = _knn_indices(
        fitted_vertices, body_ref_vertices, k=1, chunk_size=chunk_size
    )
    nearest_body = body_ref_vertices[s2b_idx[:, 0]]
    vec = fitted_vertices - nearest_body
    dist = np.sqrt(np.maximum(s2b_dist2[:, 0], 1e-10))
    # Keep a visible garment gap so the fitted suit reads as tailored rather than skinned-on.
    min_clearance = float(np.clip(np.percentile(dist, 20) * 0.30, 2.0, 12.0))
    mins = fitted_vertices.min(axis=0)
    maxs = fitted_vertices.max(axis=0)
    height = max(maxs[1] - mins[1], 1e-6)
    y_norm = np.clip((fitted_vertices[:, 1] - mins[1]) / height, 0.0, 1.0)
    radial_x = np.abs(fitted_vertices[:, 0] - (mins[0] + maxs[0]) * 0.5)
    radial_threshold = np.percentile(radial_x, 68)
    arm_like = (radial_x >= radial_threshold) & (y_norm >= 0.34) & (y_norm <= 0.78)
    arm_min_clearance = min_clearance * 1.8
    too_close = dist < min_clearance
    too_close = too_close | (arm_like & (dist < arm_min_clearance))
    adjusted = int(np.sum(too_close))
    if adjusted:
        push_dir = vec[too_close]
        norms = np.linalg.norm(push_dir, axis=1, keepdims=True)
        push_dir = push_dir / np.maximum(norms, 1e-8)
        clearance_target = np.where(
            arm_like[too_close],
            arm_min_clearance,
            min_clearance,
        )
        push_amt = (clearance_target - dist[too_close])[:, None]
        fitted_vertices[too_close] += push_dir * push_amt
        mesh.vertices = fitted_vertices
    return mesh, min_clearance, adjusted


def fit_suit_to_body_mesh(
    body_mesh_path: Path,
    output_suit_path: Path,
    measurements_mm: Optional[Dict[str, float]] = None,
) -> SuitFitResult:
    warnings: List[str] = []
    template_env = os.environ.get("SUIT_TEMPLATE_GLB")
    template_path = Path(template_env) if template_env else _default_suit_template_path()
    avatar_template_env = os.environ.get("AVATAR_TEMPLATE_GLB")
    avatar_template_path = (
        Path(avatar_template_env) if avatar_template_env else _default_avatar_template_path()
    )

    debug_aligned_path = output_suit_path.with_name(
        f"{output_suit_path.stem}_debug_alignment.glb"
    )
    debug_warped_avatar_path = output_suit_path.with_name(
        f"{output_suit_path.stem}_debug_avatar_warp.glb"
    )
    debug_overlay_path = output_suit_path.with_name(
        f"{output_suit_path.stem}_debug_overlay.glb"
    )

    fit_meta: Dict[str, object] = {
        "status": "pending",
        "solver": "avatar_warp_region_scale_transfer",
        "version": "v2",
        "quality_score": None,
        "template_suit_path": str(template_path),
        "template_avatar_path": str(avatar_template_path),
        "body_mesh_path": str(body_mesh_path),
        "measurement_snapshot_mm": measurements_mm or {},
        "debug_alignment_path": str(debug_aligned_path),
        "debug_warped_avatar_path": str(debug_warped_avatar_path),
        "debug_overlay_path": str(debug_overlay_path),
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
        knn_chunk_size = int(os.environ.get("SUIT_FIT_KNN_CHUNK_SIZE", "256"))
        max_body_ref_verts = int(os.environ.get("SUIT_FIT_MAX_BODY_REF_VERTS", "5000"))
        max_quality_suit_verts = int(os.environ.get("SUIT_FIT_MAX_QUALITY_SUIT_VERTS", "6000"))

        body_mesh = _as_mesh(body_mesh_path)
        avatar_template = _load_scene_as_single_mesh(avatar_template_path)
        suit_template = _load_scene_as_single_mesh(template_path)

        # 1) Load and align scanned body mesh and avatar template.
        avatar_aligned, alignment_meta, avatar_alignment_transform = _align_template_to_body(
            avatar_template,
            body_mesh,
        )
        _save_debug_scene(
            body_mesh,
            avatar_aligned,
            debug_aligned_path,
            "body_mesh",
            "avatar_aligned",
        )

        avatar_v = np.asarray(avatar_aligned.vertices)
        body_v = np.asarray(body_mesh.vertices)
        body_ref_v = _subsample_vertices(body_v, max_body_ref_verts)

        # 2) Warp avatar template with smooth region-scale transfer instead of
        # raw nearest-neighbor surface snapping, which tears the mesh.
        avatar_region_warp = _derive_avatar_region_warp(avatar_v, body_v)
        warped_avatar, _ = _apply_region_warp_to_mesh(
            avatar_aligned,
            avatar_region_warp,
        )
        warped_avatar_v = np.asarray(warped_avatar.vertices)
        _save_debug_scene(
            body_mesh,
            warped_avatar,
            debug_warped_avatar_path,
            "body_mesh",
            "avatar_warped",
        )
        # 3) Transfer region-scale changes to suit while preserving suit silhouette.
        region_scales = _derive_suit_region_scales(
            avatar_v,
            warped_avatar_v,
            measurements_mm,
        )
        aligned_suit = suit_template.copy()
        aligned_suit.apply_transform(avatar_alignment_transform)
        fitted_suit = _apply_region_scales_to_suit(aligned_suit, region_scales)
        fitted_suit, min_clearance, adjusted_vertices = _apply_clearance_to_suit(
            fitted_suit,
            body_ref_v,
            chunk_size=knn_chunk_size,
        )
        if adjusted_vertices:
            warnings.append(
                f"Applied anti-penetration pass to {adjusted_vertices} suit vertices."
            )

        output_suit_path.parent.mkdir(parents=True, exist_ok=True)
        fitted_suit.export(output_suit_path)

        # 4) Output debugging GLB with suit overlayed onto body mesh.
        _save_debug_scene(
            body_mesh,
            fitted_suit,
            debug_overlay_path,
            "body_mesh",
            "suit_fitted",
        )

        suit_quality_v = _subsample_vertices(
            np.asarray(fitted_suit.vertices), max_quality_suit_verts
        )
        _, final_dist2 = _knn_indices(
            suit_quality_v, body_ref_v, k=1, chunk_size=knn_chunk_size
        )
        median_clearance = float(np.median(np.sqrt(np.maximum(final_dist2[:, 0], 0.0))))

        fit_meta["status"] = "success"
        fit_meta["quality_score"] = median_clearance
        fit_meta["num_body_vertices"] = int(body_v.shape[0])
        fit_meta["num_avatar_vertices"] = int(avatar_v.shape[0])
        fit_meta["num_suit_vertices"] = int(np.asarray(fitted_suit.vertices).shape[0])
        fit_meta["num_body_ref_vertices"] = int(body_ref_v.shape[0])
        fit_meta["num_suit_quality_vertices"] = int(suit_quality_v.shape[0])
        fit_meta["min_clearance"] = min_clearance
        fit_meta["alignment"] = alignment_meta
        fit_meta["suit_alignment"] = {
            "strategy": "avatar_alignment_transform_plus_avatar_warp_transfer",
            "source_height_scale": alignment_meta["height_scale"],
            "source_body_yaw_deg": alignment_meta["body_yaw_deg"],
            "source_refined_yaw_delta_deg": alignment_meta["refined_yaw_delta_deg"],
            "source_icp_yaw_delta_deg": alignment_meta["icp_yaw_delta_deg"],
        }

        return SuitFitResult("success", warnings, output_suit_path, fit_meta)
    except Exception as exc:
        warnings.append(f"Suit fit failed: {exc}")
        fit_meta["status"] = "failed"
        return SuitFitResult("failed", warnings, None, fit_meta)
