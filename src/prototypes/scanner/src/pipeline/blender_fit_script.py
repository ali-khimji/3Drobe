from __future__ import annotations

from pathlib import Path
import math
import sys

import bpy  # type: ignore[reportMissingImports]
from mathutils import Vector  # type: ignore[reportMissingImports]


DEFAULT_FRAME_END = 110


def _args() -> tuple[Path, Path, Path, bool, Path, Path, Path, Path, str, list[Path]]:
    if "--" not in sys.argv:
        raise RuntimeError("Missing '--' argument separator for Blender fit script.")
    raw = sys.argv[sys.argv.index("--") + 1 :]
    if len(raw) < 10:
        raise RuntimeError(
            "Expected arguments: <body_path> <output_path> <avatar_path> "
            "<debug_enabled> <debug_avatar_body_path> <debug_garments_body_path> "
            "<debug_pre_shrinkwrap_path> <debug_shrinkwrap_path> "
            "<fit_mode> <garment_path> [<garment_path> ...]"
        )
    body_path = Path(raw[0])
    output_path = Path(raw[1])
    avatar_path = Path(raw[2])
    debug_enabled = raw[3].strip() == "1"
    debug_avatar_body_path = Path(raw[4])
    debug_garments_body_path = Path(raw[5])
    debug_pre_shrinkwrap_path = Path(raw[6])
    debug_shrinkwrap_path = Path(raw[7])
    fit_mode = raw[8].strip().lower()
    garment_paths = [Path(value) for value in raw[9:]]
    return (
        body_path,
        output_path,
        avatar_path,
        debug_enabled,
        debug_avatar_body_path,
        debug_garments_body_path,
        debug_pre_shrinkwrap_path,
        debug_shrinkwrap_path,
        fit_mode,
        garment_paths,
    )


def _log(message: str) -> None:
    print(f"[blender-fit-script] {message}")


def _ensure_object_mode() -> None:
    if bpy.context.object and bpy.context.object.mode != "OBJECT":
        bpy.ops.object.mode_set(mode="OBJECT")


def _clear_scene() -> None:
    _ensure_object_mode()
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete(use_global=False)
    for collection in (
        bpy.data.meshes,
        bpy.data.materials,
        bpy.data.images,
        bpy.data.cameras,
        bpy.data.lights,
        bpy.data.armatures,
    ):
        for item in list(collection):
            if item.users == 0:
                collection.remove(item)


def _import_mesh(path: Path) -> list[bpy.types.Object]:
    existing_names = {obj.name for obj in bpy.data.objects}
    suffix = path.suffix.lower()
    if suffix == ".obj":
        bpy.ops.wm.obj_import(filepath=str(path))
    elif suffix in {".glb", ".gltf"}:
        bpy.ops.import_scene.gltf(filepath=str(path))
    else:
        raise RuntimeError(f"Unsupported mesh format: {path}")

    imported = [
        obj for obj in bpy.data.objects if obj.name not in existing_names and obj.type == "MESH"
    ]
    if not imported:
        raise RuntimeError(f"No mesh objects were imported from {path}")
    return imported


def _select_only(objects: list[bpy.types.Object]) -> None:
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def _join_meshes(objects: list[bpy.types.Object], name: str) -> bpy.types.Object:
    if len(objects) == 1:
        obj = objects[0]
        obj.name = name
        return obj

    _select_only(objects)
    bpy.ops.object.join()
    joined = bpy.context.view_layer.objects.active
    if joined is None:
        raise RuntimeError(f"Failed to join imported mesh objects for {name}")
    joined.name = name
    return joined


def _activate(obj: bpy.types.Object) -> None:
    _select_only([obj])


def _duplicate_mesh_object(obj: bpy.types.Object, name: str) -> bpy.types.Object:
    duplicate = obj.copy()
    duplicate.data = obj.data.copy()
    duplicate.name = name
    bpy.context.collection.objects.link(duplicate)
    duplicate.matrix_world = obj.matrix_world.copy()
    return duplicate


def _apply_transforms(obj: bpy.types.Object) -> None:
    _activate(obj)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)


def _clean_mesh(obj: bpy.types.Object, remove_doubles_threshold: float = 0.000001) -> None:
    _activate(obj)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    if remove_doubles_threshold > 0.0:
        bpy.ops.mesh.remove_doubles(threshold=remove_doubles_threshold)
    bpy.ops.mesh.delete_loose()
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")


def _orient_body_mesh(body_obj: bpy.types.Object, body_path: Path) -> None:
    if body_path.suffix.lower() != ".obj":
        return
    body_obj.rotation_euler[0] = math.radians(90.0)
    _apply_transforms(body_obj)


def _orient_obj_import(obj: bpy.types.Object, source_path: Path) -> None:
    if source_path.suffix.lower() != ".obj":
        return
    obj.rotation_euler[0] = math.radians(90.0)
    _apply_transforms(obj)


def _bounds(obj: bpy.types.Object) -> tuple[tuple[float, float, float], tuple[float, float, float]]:
    coords = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    xs = [c.x for c in coords]
    ys = [c.y for c in coords]
    zs = [c.z for c in coords]
    return (min(xs), min(ys), min(zs)), (max(xs), max(ys), max(zs))


def _translate(obj: bpy.types.Object, delta: tuple[float, float, float]) -> None:
    obj.location.x += delta[0]
    obj.location.y += delta[1]
    obj.location.z += delta[2]
    _apply_transforms(obj)


def _scale_uniform(obj: bpy.types.Object, factor: float) -> None:
    obj.scale = (factor, factor, factor)
    _apply_transforms(obj)


def _scale_non_uniform(obj: bpy.types.Object, scale_xyz: tuple[float, float, float]) -> None:
    obj.scale = scale_xyz
    _apply_transforms(obj)


def _center_x(bounds_min: tuple[float, float, float], bounds_max: tuple[float, float, float]) -> float:
    return (bounds_min[0] + bounds_max[0]) * 0.5


def _center_y(bounds_min: tuple[float, float, float], bounds_max: tuple[float, float, float]) -> float:
    return (bounds_min[1] + bounds_max[1]) * 0.5


def _bottom_z(bounds_min: tuple[float, float, float]) -> float:
    return bounds_min[2]


def _height(bounds_min: tuple[float, float, float], bounds_max: tuple[float, float, float]) -> float:
    return max(bounds_max[2] - bounds_min[2], 1e-6)


def _width(bounds_min: tuple[float, float, float], bounds_max: tuple[float, float, float]) -> float:
    return max(bounds_max[0] - bounds_min[0], 1e-6)


def _depth(bounds_min: tuple[float, float, float], bounds_max: tuple[float, float, float]) -> float:
    return max(bounds_max[1] - bounds_min[1], 1e-6)


def _vertex_bounds_for_z_band(
    obj: bpy.types.Object,
    z_band: tuple[float, float],
) -> tuple[tuple[float, float, float], tuple[float, float, float]]:
    world_vertices = [obj.matrix_world @ vert.co for vert in obj.data.vertices]
    if not world_vertices:
        return _bounds(obj)

    zs = [vert.z for vert in world_vertices]
    min_z = min(zs)
    max_z = max(zs)
    height = max(max_z - min_z, 1e-6)
    selected = [
        vert
        for vert in world_vertices
        if z_band[0] <= ((vert.z - min_z) / height) <= z_band[1]
    ]
    if not selected:
        return _bounds(obj)

    xs = [vert.x for vert in selected]
    ys = [vert.y for vert in selected]
    zs = [vert.z for vert in selected]
    return (min(xs), min(ys), min(zs)), (max(xs), max(ys), max(zs))


def _uniform_align_reference_to_body(
    reference_obj: bpy.types.Object,
    body_obj: bpy.types.Object,
) -> tuple[float, tuple[float, float, float]]:
    ref_min, ref_max = _bounds(reference_obj)
    body_min, body_max = _bounds(body_obj)

    height_scale = _height(body_min, body_max) / _height(ref_min, ref_max)
    width_scale = _width(body_min, body_max) / _width(ref_min, ref_max)
    depth_scale = _depth(body_min, body_max) / _depth(ref_min, ref_max)
    scale_factor = min(height_scale, width_scale, depth_scale)

    target_tx = _center_x(body_min, body_max) - _center_x(ref_min, ref_max) * scale_factor
    target_ty = _center_y(body_min, body_max) - _center_y(ref_min, ref_max) * scale_factor
    target_tz = _bottom_z(body_min) - _bottom_z(ref_min) * scale_factor
    return scale_factor, (target_tx, target_ty, target_tz)


def _apply_alignment_to_object(
    obj: bpy.types.Object,
    scale_factor: float,
    translation: tuple[float, float, float],
) -> None:
    _scale_uniform(obj, scale_factor)
    _translate(obj, translation)


def _prealign_garments_with_avatar_reference(
    body_obj: bpy.types.Object,
    avatar_obj: bpy.types.Object,
    garment_specs: list[tuple[Path, str, str]],
) -> tuple[bpy.types.Object, list[bpy.types.Object]]:
    scale_factor, translation = _uniform_align_reference_to_body(avatar_obj, body_obj)
    avatar_debug_obj = avatar_obj.copy()
    avatar_debug_obj.data = avatar_obj.data.copy()
    avatar_debug_obj.name = "AvatarAlignedDebug"
    bpy.context.collection.objects.link(avatar_debug_obj)
    _apply_alignment_to_object(avatar_debug_obj, scale_factor, translation)

    fitted: list[bpy.types.Object] = []
    for garment_path, garment_name, _preset in garment_specs:
        garment_obj = _join_meshes(_import_mesh(garment_path), garment_name)
        _orient_obj_import(garment_obj, garment_path)
        _clean_mesh(garment_obj, remove_doubles_threshold=0.0)
        _apply_alignment_to_object(garment_obj, scale_factor, translation)
        fitted.append(garment_obj)
    return avatar_debug_obj, fitted


def _configure_body_collision(body_obj: bpy.types.Object) -> None:
    _activate(body_obj)
    collision = body_obj.modifiers.new(name="BodyCollision", type="COLLISION")
    collision.settings.thickness_outer = 0.014
    collision.settings.thickness_inner = 0.004
    collision.settings.cloth_friction = 12.0


def _configure_collision_object(collider_obj: bpy.types.Object, thickness_outer: float) -> None:
    _activate(collider_obj)
    collision = collider_obj.modifiers.new(name="GarmentCollision", type="COLLISION")
    collision.settings.thickness_outer = thickness_outer
    collision.settings.thickness_inner = 0.0015
    collision.settings.cloth_friction = 8.0


def _clearance_for_preset(preset: str) -> float:
    if preset == "jacket":
        return 0.014
    return 0.010


def _configure_shrinkwrap(
    suit_obj: bpy.types.Object,
    target_obj: bpy.types.Object,
    offset: float,
    modifier_name: str = "BodyShrinkwrap",
    vertex_group: str | None = None,
) -> None:
    shrinkwrap = suit_obj.modifiers.new(name=modifier_name, type="SHRINKWRAP")
    shrinkwrap.target = target_obj
    shrinkwrap.wrap_method = "NEAREST_SURFACEPOINT"
    shrinkwrap.wrap_mode = "OUTSIDE"
    shrinkwrap.offset = offset
    if vertex_group:
        shrinkwrap.vertex_group = vertex_group


def _prealign_jacket_torso_volume(
    jacket_obj: bpy.types.Object,
    body_obj: bpy.types.Object,
) -> None:
    body_shoulder_min, body_shoulder_max = _vertex_bounds_for_z_band(body_obj, (0.74, 0.90))
    body_chest_min, body_chest_max = _vertex_bounds_for_z_band(body_obj, (0.58, 0.74))
    body_waist_min, body_waist_max = _vertex_bounds_for_z_band(body_obj, (0.42, 0.58))

    jacket_shoulder_min, jacket_shoulder_max = _vertex_bounds_for_z_band(jacket_obj, (0.72, 0.90))
    jacket_chest_min, jacket_chest_max = _vertex_bounds_for_z_band(jacket_obj, (0.54, 0.72))
    jacket_waist_min, jacket_waist_max = _vertex_bounds_for_z_band(jacket_obj, (0.32, 0.52))

    target_width = max(_width(body_chest_min, body_chest_max), _width(body_waist_min, body_waist_max)) * 1.05
    target_depth = max(_depth(body_chest_min, body_chest_max), _depth(body_waist_min, body_waist_max)) * 1.05
    target_height = (
        (body_shoulder_min[2] + body_shoulder_max[2]) * 0.5
        - (body_waist_min[2] + body_waist_max[2]) * 0.5
    ) * 1.00
    jacket_width = max(_width(jacket_chest_min, jacket_chest_max), _width(jacket_waist_min, jacket_waist_max))
    jacket_depth = max(_depth(jacket_chest_min, jacket_chest_max), _depth(jacket_waist_min, jacket_waist_max))
    jacket_height = (
        (jacket_shoulder_min[2] + jacket_shoulder_max[2]) * 0.5
        - (jacket_waist_min[2] + jacket_waist_max[2]) * 0.5
    )

    scale_x = min(max(target_width / max(jacket_width, 1e-6), 0.98), 1.10)
    scale_y = min(max(target_depth / max(jacket_depth, 1e-6), 0.98), 1.10)
    scale_z = min(max(target_height / max(jacket_height, 1e-6), 0.98), 1.06)

    if abs(scale_x - 1.0) > 0.0001 or abs(scale_y - 1.0) > 0.0001 or abs(scale_z - 1.0) > 0.0001:
        _scale_non_uniform(jacket_obj, (scale_x, scale_y, scale_z))

    body_shoulder_min, body_shoulder_max = _vertex_bounds_for_z_band(body_obj, (0.74, 0.90))
    body_chest_min, body_chest_max = _vertex_bounds_for_z_band(body_obj, (0.58, 0.74))
    body_waist_min, body_waist_max = _vertex_bounds_for_z_band(body_obj, (0.42, 0.58))
    jacket_shoulder_min, jacket_shoulder_max = _vertex_bounds_for_z_band(jacket_obj, (0.72, 0.90))
    jacket_chest_min, jacket_chest_max = _vertex_bounds_for_z_band(jacket_obj, (0.54, 0.72))
    jacket_waist_min, jacket_waist_max = _vertex_bounds_for_z_band(jacket_obj, (0.32, 0.52))

    body_shoulder_center_x = _center_x(body_shoulder_min, body_shoulder_max)
    body_shoulder_center_y = _center_y(body_shoulder_min, body_shoulder_max)
    body_chest_center_y = _center_y(body_chest_min, body_chest_max)
    body_chest_center_z = (body_chest_min[2] + body_chest_max[2]) * 0.5
    body_shoulder_center_z = (body_shoulder_min[2] + body_shoulder_max[2]) * 0.5

    jacket_shoulder_center_x = _center_x(jacket_shoulder_min, jacket_shoulder_max)
    jacket_shoulder_center_y = _center_y(jacket_shoulder_min, jacket_shoulder_max)
    jacket_chest_center_y = _center_y(jacket_chest_min, jacket_chest_max)
    jacket_chest_center_z = (jacket_chest_min[2] + jacket_chest_max[2]) * 0.5
    jacket_shoulder_center_z = (jacket_shoulder_min[2] + jacket_shoulder_max[2]) * 0.5

    body_depth = _depth(body_chest_min, body_chest_max)
    shoulder_delta_z = body_shoulder_center_z - jacket_shoulder_center_z
    chest_delta_z = body_chest_center_z - jacket_chest_center_z
    shoulder_delta_y = body_shoulder_center_y - jacket_shoulder_center_y
    chest_delta_y = body_chest_center_y - jacket_chest_center_y
    backward_bias = body_depth * -0.06
    _translate(
        jacket_obj,
        (
            body_shoulder_center_x - jacket_shoulder_center_x,
            (shoulder_delta_y * 0.55) + (chest_delta_y * 0.45) - backward_bias,
            (shoulder_delta_z * 0.78) + (chest_delta_z * 0.22),
        ),
    )


def _ensure_vertex_group(obj: bpy.types.Object, name: str) -> bpy.types.VertexGroup:
    existing = obj.vertex_groups.get(name)
    if existing is not None:
        obj.vertex_groups.remove(existing)
    return obj.vertex_groups.new(name=name)


def _vertex_group_weight(vertex: bpy.types.MeshVertex, group_index: int | None) -> float:
    if group_index is None:
        return 0.0
    for group in vertex.groups:
        if group.group == group_index:
            return group.weight
    return 0.0


def _build_jacket_fit_groups(jacket_obj: bpy.types.Object) -> None:
    mesh = jacket_obj.data
    if not mesh.vertices:
        return

    world_vertices = [jacket_obj.matrix_world @ vert.co for vert in mesh.vertices]
    xs = [vert.x for vert in world_vertices]
    ys = [vert.y for vert in world_vertices]
    zs = [vert.z for vert in world_vertices]
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    min_z, max_z = min(zs), max(zs)
    center_x = (min_x + max_x) * 0.5
    center_y = (min_y + max_y) * 0.5
    half_width = max((max_x - min_x) * 0.5, 1e-6)
    front_span = max(center_y - min_y, 1e-6)
    back_span = max(max_y - center_y, 1e-6)
    height = max(max_z - min_z, 1e-6)

    groups = {
        "JacketUpperTorso": _ensure_vertex_group(jacket_obj, "JacketUpperTorso"),
        "JacketChest": _ensure_vertex_group(jacket_obj, "JacketChest"),
        "JacketBack": _ensure_vertex_group(jacket_obj, "JacketBack"),
        "JacketArms": _ensure_vertex_group(jacket_obj, "JacketArms"),
        "JacketSmoothTorso": _ensure_vertex_group(jacket_obj, "JacketSmoothTorso"),
        "JacketSmoothBack": _ensure_vertex_group(jacket_obj, "JacketSmoothBack"),
        "JacketShoulders": _ensure_vertex_group(jacket_obj, "JacketShoulders"),
        "JacketLowerFrontOutside": _ensure_vertex_group(jacket_obj, "JacketLowerFrontOutside"),
        "JacketLowerBackOutside": _ensure_vertex_group(jacket_obj, "JacketLowerBackOutside"),
    }

    for index, world in enumerate(world_vertices):
        z_norm = (world.z - min_z) / height
        x_norm = abs(world.x - center_x) / half_width
        frontness = min(max((center_y - world.y) / front_span, 0.0), 1.0)
        backness = min(max((world.y - center_y) / back_span, 0.0), 1.0)
        center_strip = max(0.0, 1.0 - x_norm / 0.12)

        upper_torso = 0.0
        if 0.48 <= z_norm <= 0.82 and x_norm <= 0.62:
            upper_torso = (1.0 - max(0.0, x_norm - 0.20) / 0.42) * (1.0 - 0.70 * center_strip * frontness)
        if upper_torso > 0.0:
            groups["JacketUpperTorso"].add([index], min(upper_torso, 1.0), "REPLACE")

        chest_weight = 0.0
        if 0.58 <= z_norm <= 0.76 and x_norm <= 0.54:
            chest_weight = (1.0 - max(0.0, x_norm - 0.16) / 0.38) * (1.0 - 0.88 * center_strip * frontness)
        if chest_weight > 0.0:
            groups["JacketChest"].add([index], min(chest_weight, 1.0), "REPLACE")

        back_weight = 0.0
        if 0.46 <= z_norm <= 0.84 and x_norm <= 0.62 and backness > 0.06:
            back_weight = backness * (1.0 - max(0.0, x_norm - 0.18) / 0.44)
        if back_weight > 0.0:
            groups["JacketBack"].add([index], min(back_weight, 1.0), "REPLACE")

        arm_weight = 0.0
        if 0.32 <= z_norm <= 0.82 and x_norm >= 0.54:
            arm_weight = min((x_norm - 0.54) / 0.26, 1.0)
        if arm_weight > 0.0:
            groups["JacketArms"].add([index], arm_weight, "REPLACE")

        smooth_torso_weight = 0.0
        if 0.32 <= z_norm <= 0.76 and x_norm <= 0.78:
            smooth_torso_weight = (
                (1.0 - max(0.0, x_norm - 0.18) / 0.60)
                * (1.0 - 0.88 * center_strip * frontness)
            )
        if smooth_torso_weight > 0.0:
            groups["JacketSmoothTorso"].add([index], min(smooth_torso_weight, 1.0), "REPLACE")

        smooth_back_weight = 0.0
        if 0.30 <= z_norm <= 0.86 and x_norm <= 0.80 and backness > 0.04:
            smooth_back_weight = backness * (1.0 - max(0.0, x_norm - 0.16) / 0.64)
        if smooth_back_weight > 0.0:
            groups["JacketSmoothBack"].add([index], min(smooth_back_weight, 1.0), "REPLACE")

        shoulder_weight = 0.0
        if 0.68 <= z_norm <= 0.94 and 0.12 <= x_norm <= 0.86:
            height_focus = 1.0 - abs(z_norm - 0.80) / 0.14
            lateral_focus = 1.0 - abs(x_norm - 0.52) / 0.34
            shoulder_weight = max(height_focus, 0.0) * max(lateral_focus, 0.0)
        if shoulder_weight > 0.0:
            groups["JacketShoulders"].add([index], min(shoulder_weight, 1.0), "REPLACE")

        lower_front_weight = 0.0
        if 0.06 <= z_norm <= 0.52 and x_norm <= 0.94 and frontness > 0.03:
            lower_front_weight = frontness * (1.0 - max(0.0, z_norm - 0.24) / 0.30)
        if lower_front_weight > 0.0:
            groups["JacketLowerFrontOutside"].add([index], min(lower_front_weight, 1.0), "REPLACE")

        lower_back_weight = 0.0
        if 0.06 <= z_norm <= 0.56 and x_norm <= 0.96 and backness > 0.03:
            lower_back_weight = backness * (1.0 - max(0.0, z_norm - 0.24) / 0.34)
        if lower_back_weight > 0.0:
            groups["JacketLowerBackOutside"].add([index], min(lower_back_weight, 1.0), "REPLACE")


def _configure_triangulate(suit_obj: bpy.types.Object) -> None:
    triangulate = suit_obj.modifiers.new(name="SuitTriangulate", type="TRIANGULATE")
    triangulate.quad_method = "LONGEST_DIAGONAL"
    triangulate.ngon_method = "BEAUTY"


def _configure_smooth_modifier(
    suit_obj: bpy.types.Object,
    factor: float,
    iterations: int,
    modifier_name: str,
    vertex_group: str,
) -> None:
    smooth = suit_obj.modifiers.new(name=modifier_name, type="SMOOTH")
    smooth.factor = factor
    smooth.iterations = iterations
    smooth.vertex_group = vertex_group
    smooth.use_x = True
    smooth.use_y = True
    smooth.use_z = True


def _configure_jacket_surface_smoothing(jacket_obj: bpy.types.Object) -> None:
    _configure_smooth_modifier(
        jacket_obj,
        factor=0.10,
        iterations=5,
        modifier_name="JacketSmoothTorsoPass",
        vertex_group="JacketSmoothTorso",
    )
    _configure_smooth_modifier(
        jacket_obj,
        factor=0.14,
        iterations=7,
        modifier_name="JacketSmoothBackPass",
        vertex_group="JacketSmoothBack",
    )
    _configure_smooth_modifier(
        jacket_obj,
        factor=0.09,
        iterations=4,
        modifier_name="JacketSmoothShouldersPass",
        vertex_group="JacketShoulders",
    )


def _configure_solidify(suit_obj: bpy.types.Object, thickness: float, offset: float) -> None:
    solidify = suit_obj.modifiers.new(name="SuitSolidify", type="SOLIDIFY")
    solidify.thickness = thickness
    solidify.offset = offset
    solidify.use_rim = True


def _set_scene_timeline(fit_mode: str) -> None:
    bpy.context.scene.frame_start = 1
    bpy.context.scene.frame_end = DEFAULT_FRAME_END if fit_mode == "cloth" else 12
    bpy.context.scene.gravity = (0.0, 0.0, -2.0)


def _configure_cloth(
    suit_obj: bpy.types.Object,
    fit_mode: str,
    preset: str,
) -> None:
    cloth = suit_obj.modifiers.new(name="SuitCloth", type="CLOTH")
    settings = cloth.settings
    collision_settings = cloth.collision_settings

    if preset == "pants":
        settings.quality = 10 if fit_mode == "cloth" else 4
        settings.time_scale = 0.75
        settings.mass = 0.24
        settings.air_damping = 6.0
        settings.tension_stiffness = 70.0
        settings.compression_stiffness = 70.0
        settings.shear_stiffness = 45.0
        settings.bending_stiffness = 0.55
        settings.tension_damping = 12.0
        settings.compression_damping = 12.0
        settings.shear_damping = 9.0
        settings.bending_damping = 2.0
    else:
        settings.quality = 11 if fit_mode == "cloth" else 4
        settings.time_scale = 0.72
        settings.mass = 0.22
        settings.air_damping = 6.0
        settings.tension_stiffness = 24.0
        settings.compression_stiffness = 24.0
        settings.shear_stiffness = 16.0
        settings.bending_stiffness = 0.24
        settings.tension_damping = 10.0
        settings.compression_damping = 10.0
        settings.shear_damping = 7.0
        settings.bending_damping = 1.3

    collision_settings.use_collision = True
    collision_settings.distance_min = _clearance_for_preset(preset)
    collision_settings.use_self_collision = True
    collision_settings.self_distance_min = 0.004 if preset == "jacket" else 0.0025
    collision_settings.collision_quality = 6 if fit_mode == "cloth" else 2

    cloth.point_cache.frame_start = bpy.context.scene.frame_start
    cloth.point_cache.frame_end = bpy.context.scene.frame_end


def _bake_cloth() -> None:
    bpy.ops.ptcache.free_bake_all()
    bpy.ops.ptcache.bake_all(bake=True)


def _apply_all_modifiers(obj: bpy.types.Object) -> None:
    _activate(obj)
    for modifier in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=modifier.name)


def _resolve_penetration_against_collider(
    garment_obj: bpy.types.Object,
    collider_obj: bpy.types.Object,
    clearance: float,
    max_push: float = 0.010,
    z_band: tuple[float, float] | None = None,
    label: str = "collider",
) -> None:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    collider_eval = collider_obj.evaluated_get(depsgraph)
    garment_mesh = garment_obj.data
    if not garment_mesh.vertices:
        return

    collider_min, collider_max = _bounds(collider_obj)
    collider_height = max(collider_max[2] - collider_min[2], 1e-6)
    collider_matrix = collider_eval.matrix_world
    collider_matrix_inv = collider_matrix.inverted()
    garment_basis_inv = garment_obj.matrix_world.inverted().to_3x3()

    moved = 0
    for vert in garment_mesh.vertices:
        world_co = garment_obj.matrix_world @ vert.co
        if z_band is not None:
            z_norm = (world_co.z - collider_min[2]) / collider_height
            if z_norm < z_band[0] or z_norm > z_band[1]:
                continue

        local_collider_co = collider_matrix_inv @ world_co
        hit, nearest_local, normal_local, _ = collider_eval.closest_point_on_mesh(local_collider_co)
        if not hit:
            continue

        nearest_world = collider_matrix @ nearest_local
        normal_world = (collider_matrix.to_3x3() @ normal_local).normalized()
        signed_distance = (world_co - nearest_world).dot(normal_world)
        if signed_distance >= clearance:
            continue

        push_amount = min(clearance - signed_distance, max_push)
        delta_world = normal_world * push_amount
        vert.co += garment_basis_inv @ delta_world
        moved += 1

    if moved:
        garment_mesh.update()
        _log(f"Resolved {label} penetration for {garment_obj.name}: adjusted {moved} vertices")


def _refine_jacket_lower_layering_after_fit(
    jacket_obj: bpy.types.Object,
    pants_obj: bpy.types.Object,
) -> None:
    depsgraph = bpy.context.evaluated_depsgraph_get()
    pants_eval = pants_obj.evaluated_get(depsgraph)
    jacket_mesh = jacket_obj.data
    if not jacket_mesh.vertices:
        return

    pants_min, pants_max = _bounds(pants_obj)
    pants_height = max(pants_max[2] - pants_min[2], 1e-6)
    pants_center_y = _center_y(pants_min, pants_max)
    front_span = max(pants_center_y - pants_min[1], 1e-6)
    back_span = max(pants_max[1] - pants_center_y, 1e-6)

    front_group = jacket_obj.vertex_groups.get("JacketLowerFrontOutside")
    back_group = jacket_obj.vertex_groups.get("JacketLowerBackOutside")
    front_group_index = front_group.index if front_group is not None else None
    back_group_index = back_group.index if back_group is not None else None

    pants_matrix = pants_eval.matrix_world
    pants_matrix_inv = pants_matrix.inverted()
    jacket_basis_inv = jacket_obj.matrix_world.inverted().to_3x3()

    moved = 0
    for vert in jacket_mesh.vertices:
        world_co = jacket_obj.matrix_world @ vert.co
        front_weight = _vertex_group_weight(vert, front_group_index)
        back_weight = _vertex_group_weight(vert, back_group_index)
        lower_weight = max(front_weight, back_weight)
        if lower_weight < 0.05:
            continue

        local_pants_co = pants_matrix_inv @ world_co
        hit, nearest_local, normal_local, _ = pants_eval.closest_point_on_mesh(local_pants_co)
        if not hit:
            continue

        nearest_world = pants_matrix @ nearest_local
        pants_z_norm = (nearest_world.z - pants_min[2]) / pants_height
        if pants_z_norm < 0.68:
            continue

        normal_world = (pants_matrix.to_3x3() @ normal_local).normalized()
        signed_distance = (world_co - nearest_world).dot(normal_world)

        frontness = min(max((pants_center_y - world_co.y) / front_span, 0.0), 1.0)
        backness = min(max((world_co.y - pants_center_y) / back_span, 0.0), 1.0)

        desired_clearance = 0.011 + (0.005 * lower_weight)
        delta_world = Vector((0.0, 0.0, 0.0))
        if signed_distance < desired_clearance:
            delta_world += normal_world * min(desired_clearance - signed_distance, 0.010)

        predicted_y = world_co.y + delta_world.y
        if back_weight >= front_weight:
            directional_clearance = 0.014 + (0.008 * back_weight) + (0.003 * backness)
            target_y = nearest_world.y + directional_clearance
            if predicted_y < target_y:
                delta_world.y += target_y - predicted_y
            delta_world.z += min(0.0035 * max(back_weight, backness), 0.0028)
        else:
            directional_clearance = 0.012 + (0.007 * front_weight) + (0.0025 * frontness)
            target_y = nearest_world.y - directional_clearance
            if predicted_y > target_y:
                delta_world.y += target_y - predicted_y
            delta_world.z += min(0.0025 * max(front_weight, frontness), 0.0018)

        delta_world.y = max(min(delta_world.y, 0.020), -0.020)
        vert.co += jacket_basis_inv @ delta_world
        moved += 1

    if moved:
        jacket_mesh.update()
        _log(f"Enforced lower-jacket outside layering for {jacket_obj.name}: adjusted {moved} vertices")


def _penetration_max_push_for_preset(preset: str) -> float:
    if preset == "jacket":
        return 0.006
    return 0.004


def _export_glb(path: Path, suit_objects: list[bpy.types.Object]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    _select_only(suit_objects)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
    )


def _assign_export_materials(objects: list[bpy.types.Object]) -> None:
    for obj in objects:
        if obj.type != "MESH":
            continue

        material = bpy.data.materials.new(name=f"{obj.name}_ExportMaterial")
        material.use_nodes = True
        nodes = material.node_tree.nodes
        links = material.node_tree.links
        for node in list(nodes):
            nodes.remove(node)

        output = nodes.new(type="ShaderNodeOutputMaterial")
        output.location = (300, 0)
        principled = nodes.new(type="ShaderNodeBsdfPrincipled")
        principled.location = (0, 0)

        if "Jacket" in obj.name:
            principled.inputs["Base Color"].default_value = (0.12, 0.16, 0.22, 1.0)
            principled.inputs["Roughness"].default_value = 0.72
            principled.inputs["Metallic"].default_value = 0.05
        else:
            principled.inputs["Base Color"].default_value = (0.10, 0.12, 0.16, 1.0)
            principled.inputs["Roughness"].default_value = 0.68
            principled.inputs["Metallic"].default_value = 0.03

        links.new(principled.outputs["BSDF"], output.inputs["Surface"])

        obj.data.materials.clear()
        obj.data.materials.append(material)


def _export_debug_glb(path: Path, objects: list[bpy.types.Object]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    _select_only(objects)
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        use_selection=True,
        export_apply=True,
    )


def _prepare_single_garment(
    garment_obj: bpy.types.Object,
    body_obj: bpy.types.Object,
    preset: str,
) -> bpy.types.Object:
    _apply_transforms(garment_obj)
    _configure_triangulate(garment_obj)

    if preset == "jacket":
        _prealign_jacket_torso_volume(garment_obj, body_obj)
        _build_jacket_fit_groups(garment_obj)

        # Only shrinkwrap upper jacket regions to the body.
        # The lower jacket is intentionally left freer so it can layer over pants.
        _configure_shrinkwrap(
            garment_obj,
            body_obj,
            offset=0.010,
            modifier_name="BodyShrinkwrapUpperTorso",
            vertex_group="JacketUpperTorso",
        )
        _configure_shrinkwrap(
            garment_obj,
            body_obj,
            offset=0.009,
            modifier_name="BodyShrinkwrapChest",
            vertex_group="JacketChest",
        )
        _configure_shrinkwrap(
            garment_obj,
            body_obj,
            offset=0.010,
            modifier_name="BodyShrinkwrapUpperBack",
            vertex_group="JacketBack",
        )
        _configure_shrinkwrap(
            garment_obj,
            body_obj,
            offset=0.011,
            modifier_name="BodyShrinkwrapArms",
            vertex_group="JacketArms",
        )
        _configure_jacket_surface_smoothing(garment_obj)
    else:
        _configure_shrinkwrap(
            garment_obj,
            body_obj,
            offset=0.009,
            modifier_name="BodyShrinkwrapPants",
        )

    return garment_obj


def _prepare_debug_pre_shrinkwrap_objects(
    body_obj: bpy.types.Object,
    garments: list[bpy.types.Object],
) -> list[bpy.types.Object]:
    exports: list[bpy.types.Object] = [body_obj]
    exports.extend(garments)
    return exports


def _configure_simultaneous_multi_garment_setup(
    body_obj: bpy.types.Object,
    garments: list[tuple[bpy.types.Object, str]],
    fit_mode: str,
) -> None:
    _set_scene_timeline(fit_mode)

    for garment_obj, preset in garments:
        if fit_mode == "cloth":
            # Make both garments collision objects so they can interact.
            _configure_collision_object(
                garment_obj,
                thickness_outer=(0.010 if preset == "jacket" else 0.008),
            )

    for garment_obj, preset in garments:
        if fit_mode == "cloth":
            _configure_cloth(garment_obj, fit_mode, preset)
            if preset == "jacket":
                _configure_solidify(garment_obj, thickness=0.0022, offset=1.0)
            else:
                _configure_solidify(garment_obj, thickness=0.0030, offset=1.0)


def _finalize_post_sim(
    garments: list[tuple[bpy.types.Object, str]],
    body_obj: bpy.types.Object,
    pants_obj: bpy.types.Object | None,
) -> list[bpy.types.Object]:
    fitted_objects: list[bpy.types.Object] = []

    for garment_obj, preset in garments:
        _apply_all_modifiers(garment_obj)

        body_z_band = (0.44, 1.08) if preset == "jacket" else None
        _resolve_penetration_against_collider(
            garment_obj,
            body_obj,
            clearance=_clearance_for_preset(preset),
            max_push=_penetration_max_push_for_preset(preset),
            z_band=body_z_band,
            label="body",
        )

        if preset == "jacket" and pants_obj is not None:
            _refine_jacket_lower_layering_after_fit(garment_obj, pants_obj)
            _resolve_penetration_against_collider(
                garment_obj,
                pants_obj,
                clearance=0.012,
                max_push=0.010,
                z_band=(0.62, 1.08),
                label="pants",
            )

        fitted_objects.append(garment_obj)

    return fitted_objects


def _fit_single_garment_legacy(
    garment_obj: bpy.types.Object,
    body_obj: bpy.types.Object,
    fit_mode: str,
    preset: str,
    debug_pre_shrinkwrap_path: Path | None = None,
) -> bpy.types.Object:
    garment_obj = _prepare_single_garment(garment_obj, body_obj, preset)

    if debug_pre_shrinkwrap_path is not None:
        _export_debug_glb(debug_pre_shrinkwrap_path, [body_obj, garment_obj])

    _set_scene_timeline(fit_mode)
    if fit_mode == "cloth":
        _configure_cloth(garment_obj, fit_mode, preset)
        if preset == "jacket":
            _configure_solidify(garment_obj, thickness=0.0022, offset=1.0)
        else:
            _configure_solidify(garment_obj, thickness=0.0030, offset=1.0)
        _bake_cloth()
        bpy.context.scene.frame_set(bpy.context.scene.frame_end)
    else:
        _log(f"Fast mode enabled for {garment_obj.name}; using shrinkwrap only.")

    _apply_all_modifiers(garment_obj)
    _resolve_penetration_against_collider(
        garment_obj,
        body_obj,
        clearance=_clearance_for_preset(preset),
        max_push=_penetration_max_push_for_preset(preset),
        label="body",
    )
    return garment_obj


def main() -> int:
    (
        body_path,
        output_path,
        avatar_path,
        debug_enabled,
        debug_avatar_body_path,
        debug_garments_body_path,
        debug_pre_shrinkwrap_path,
        debug_shrinkwrap_path,
        fit_mode,
        garment_paths,
    ) = _args()

    if fit_mode not in {"cloth", "fast"}:
        fit_mode = "cloth"

    _log(f"Body mesh: {body_path}")
    _log(f"Avatar template: {avatar_path}")
    _log(f"Debug exports enabled: {debug_enabled}")
    if debug_enabled:
        _log(f"Debug avatar/body: {debug_avatar_body_path}")
        _log(f"Debug garments/body: {debug_garments_body_path}")
        _log(f"Debug pre-shrinkwrap: {debug_pre_shrinkwrap_path}")
        _log(f"Debug shrinkwrap/final-stage: {debug_shrinkwrap_path}")
    _log(f"Garments: {[str(path) for path in garment_paths]}")
    _log(f"Mode: {fit_mode}")

    _clear_scene()

    body_obj = _join_meshes(_import_mesh(body_path), "BodyMesh")
    avatar_obj = _join_meshes(_import_mesh(avatar_path), "AvatarTemplate")
    _orient_body_mesh(body_obj, body_path)
    _orient_obj_import(avatar_obj, avatar_path)
    _clean_mesh(body_obj)
    _clean_mesh(avatar_obj)
    _apply_transforms(body_obj)
    _apply_transforms(avatar_obj)
    _configure_body_collision(body_obj)

    garment_specs: list[tuple[Path, str, str]]
    if len(garment_paths) == 1:
        garment_specs = [(garment_paths[0], "SuitTemplate", "jacket")]
    else:
        garment_specs = [
            (garment_paths[0], "SuitPants", "pants"),
            (garment_paths[1], "SuitJacket", "jacket"),
        ]

    avatar_debug_obj, aligned_garments = _prealign_garments_with_avatar_reference(
        body_obj,
        avatar_obj,
        garment_specs,
    )

    if debug_enabled:
        _export_debug_glb(debug_avatar_body_path, [body_obj, avatar_debug_obj])
        _export_debug_glb(debug_garments_body_path, [body_obj, *aligned_garments])

    avatar_obj.hide_viewport = True
    avatar_obj.hide_render = True
    avatar_debug_obj.hide_viewport = True
    avatar_debug_obj.hide_render = True

    fitted_objects: list[bpy.types.Object] = []

    # Single-garment path preserved.
    if len(aligned_garments) == 1:
        fitted_objects.append(
            _fit_single_garment_legacy(
                aligned_garments[0],
                body_obj,
                fit_mode,
                preset="jacket",
                debug_pre_shrinkwrap_path=(debug_pre_shrinkwrap_path if debug_enabled else None),
            )
        )
    else:
        pants_obj = aligned_garments[0]
        jacket_obj = aligned_garments[1]

        pants_obj = _prepare_single_garment(pants_obj, body_obj, preset="pants")
        jacket_obj = _prepare_single_garment(jacket_obj, body_obj, preset="jacket")

        if debug_enabled:
            _export_debug_glb(
                debug_pre_shrinkwrap_path,
                _prepare_debug_pre_shrinkwrap_objects(body_obj, [pants_obj, jacket_obj]),
            )

        if fit_mode == "cloth":
            _configure_simultaneous_multi_garment_setup(
                body_obj,
                [
                    (pants_obj, "pants"),
                    (jacket_obj, "jacket"),
                ],
                fit_mode,
            )
            _bake_cloth()
            bpy.context.scene.frame_set(bpy.context.scene.frame_end)
        else:
            _log("Fast mode enabled for multi-garment fit; using shrinkwrap-only prefit.")

        fitted_objects = _finalize_post_sim(
            [
                (pants_obj, "pants"),
                (jacket_obj, "jacket"),
            ],
            body_obj,
            pants_obj,
        )

    if debug_enabled:
        _export_debug_glb(debug_shrinkwrap_path, [body_obj, *fitted_objects])

    _assign_export_materials(fitted_objects)
    _export_glb(output_path, fitted_objects)
    _log(f"Exported fitted suit: {output_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
