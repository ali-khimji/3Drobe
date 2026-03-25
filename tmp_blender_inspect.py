import sys
from pathlib import Path
import bpy

path = Path(r"c:\Users\Ali Khimji\Documents\GitHub\3Drobe\src\backend\assets\FIT_PROFILES\Suit_Slim.glb")
existing = {obj.name for obj in bpy.data.objects}
bpy.ops.import_scene.gltf(filepath=str(path))
imported = [obj for obj in bpy.data.objects if obj.name not in existing]
print('IMPORTED_OBJECTS')
for obj in imported:
    print(f'{obj.name}|{obj.type}|parent={obj.parent.name if obj.parent else None}')
    if obj.type == 'MESH':
        mesh = obj.data
        mats = [slot.material.name if slot.material else None for slot in obj.material_slots]
        print(f'  verts={len(mesh.vertices)} faces={len(mesh.polygons)} materials={mats}')
