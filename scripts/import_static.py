"""Bake a static FBX, glTF or GLB scene to one local-space GLB for Ichor.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 \
    --python scripts/import_static.py -- model.fbx model.glb
"""
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_models import export

source, destination = (Path(p).resolve() for p in sys.argv[sys.argv.index('--') + 1:])
if destination.suffix.lower() != '.glb' or source == destination:
    raise ValueError('Choose a separate .glb output file')
bpy.ops.wm.read_factory_settings(use_empty=True)
if source.suffix.lower() == '.fbx':
    bpy.ops.import_scene.fbx(filepath=str(source), use_anim=False, use_image_search=False)
elif source.suffix.lower() in ('.gltf', '.glb'):
    bpy.ops.import_scene.gltf(filepath=str(source))
else:
    raise ValueError('Expected an FBX, glTF or GLB file')


def triangles():
    graph = bpy.context.evaluated_depsgraph_get()
    count = 0
    for item in graph.object_instances:
        obj = item.object
        if obj.type != 'MESH' or obj.hide_render:
            continue
        mesh = obj.to_mesh()
        try:
            mesh.calc_loop_triangles()
            matrix = item.matrix_world
            reflected = matrix.to_3x3().determinant() < 0
            for tri in mesh.loop_triangles:
                points = [matrix @ mesh.vertices[i].co for i in tri.vertices]
                if reflected:
                    points.reverse()
                if (points[1]-points[0]).cross(points[2]-points[0]).length_squared == 0:
                    continue
                count += 1
                if count > 1_000_000:
                    raise ValueError('Too many triangles for a single Ichor asset')
                yield [(p.x, p.z, -p.y) for p in points]
        finally:
            obj.to_mesh_clear()
    if count == 0:
        raise ValueError('No non-degenerate mesh triangles found')


export(destination, triangles())
