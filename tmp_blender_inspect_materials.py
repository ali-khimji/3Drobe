import bpy
from pathlib import Path

path = Path(r"c:\Users\Ali Khimji\Documents\GitHub\3Drobe\src\backend\assets\FIT_PROFILES\Suit_Slim.glb")
existing = {obj.name for obj in bpy.data.objects}
bpy.ops.import_scene.gltf(filepath=str(path))
obj = [o for o in bpy.data.objects if o.name not in existing and o.type == 'MESH'][0]
mesh = obj.data
counts = {}
for poly in mesh.polygons:
    counts[poly.material_index] = counts.get(poly.material_index, 0) + 1
print('MATERIAL_FACE_COUNTS')
for idx, slot in enumerate(obj.material_slots):
    print(f'{idx}|{slot.material.name if slot.material else None}|faces={counts.get(idx, 0)}')
print('BOUNDS')
for idx, slot in enumerate(obj.material_slots):
    verts = set()
    for poly in mesh.polygons:
        if poly.material_index == idx:
            verts.update(poly.vertices)
    if not verts:
        print(f'{idx}|empty')
        continue
    coords = [obj.matrix_world @ mesh.vertices[v].co for v in verts]
    xs = [c.x for c in coords]; ys = [c.y for c in coords]; zs = [c.z for c in coords]
    print(f'{idx}|{slot.material.name if slot.material else None}|x=({min(xs):.4f},{max(xs):.4f}) y=({min(ys):.4f},{max(ys):.4f}) z=({min(zs):.4f},{max(zs):.4f})')
