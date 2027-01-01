"""Rebuild the example meshes as indexed glTF 2.0 binary assets in meters."""
from math import cos, sin, tau
from pathlib import Path
from struct import pack, unpack_from
import json

ROOT = Path(__file__).resolve().parents[1] / 'examples'


def export(path, triangles):
    vertices = {}
    indices = []
    for face in triangles:
        for p in face:
            indices.append(vertices.setdefault(p, len(vertices)))
    xyz = b''.join(pack('<3f', *p) for p in vertices)
    code, component = ('H', 5123) if len(vertices) < 65536 else ('I', 5125)
    ids = pack(f'<{len(indices)}{code}', *indices)
    binary = xyz + ids
    doc = {
        'asset': {'version': '2.0', 'generator': 'Vein'},
        'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
        'meshes': [{'name': path.stem, 'primitives': [{'attributes': {'POSITION': 0}, 'indices': 1}]}],
        'buffers': [{'byteLength': len(binary)}],
        'bufferViews': [{'buffer': 0, 'byteLength': len(xyz), 'target': 34962},
                        {'buffer': 0, 'byteOffset': len(xyz), 'byteLength': len(ids), 'target': 34963}],
        'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(vertices), 'type': 'VEC3',
                       'min': list(map(min, zip(*vertices))), 'max': list(map(max, zip(*vertices)))},
                      {'bufferView': 1, 'componentType': component, 'count': len(indices), 'type': 'SCALAR'}],
    }
    meta = json.dumps(doc, separators=(',', ':')).encode()
    meta += b' ' * (-len(meta) % 4)
    binary += bytes(-len(binary) % 4)
    path.parent.mkdir(exist_ok=True)
    path.write_bytes(pack('<4s4I', b'glTF', 2, 28+len(meta)+len(binary), len(meta), 0x4e4f534a)
                     + meta + pack('<II', len(binary), 0x004e4942) + binary)


def lathe(profile, steps=48):
    def point(i, j):
        r, y = profile[i]
        return r*cos(tau*j/steps), y, r*sin(tau*j/steps)
    for i in range(len(profile)-1):
        for j in range(steps):
            k = (j + 1) % steps
            a, b = point(i, j), point(i, k)
            c, d = point(i+1, j), point(i+1, k)
            yield a, c, b
            yield b, c, d


def blocks():
    for lo, hi in [((-3.16, 0, -2.45), (-1.28, 3.03, -.64)),
                   ((1.4, 0, -2.36), (3.14, 1.66, -.56))]:
        pts = [tuple((lo, hi)[(i >> axis) & 1][axis] for axis in range(3)) for i in range(8)]
        for a, b, c, d in [(0, 4, 6, 2), (1, 3, 7, 5), (0, 1, 5, 4),
                            (2, 6, 7, 3), (0, 2, 3, 1), (4, 5, 7, 6)]:
            yield pts[a], pts[b], pts[c]
            yield pts[a], pts[c], pts[d]


if __name__ == '__main__':
    dining = ROOT / 'nordic_dining/assets'
    raw = (dining / 'fluted.stl').read_bytes()
    export(dining / 'fluted.glb', [[tuple(x/1000 for x in unpack_from('<3f', raw, off+12*j))
                                    for j in range(3)] for off in range(96, len(raw), 50)])
    export(dining / 'pendant.glb', lathe([(.3, 0), (.3, .008), (.29, .025), (.082, .285),
                                          (.06, .31), (.052, .32), (.046, .32), (.074, .28),
                                          (.282, .021), (.292, .005), (.292, 0), (.3, 0)]))
    export(dining / 'saucer.glb', lathe([(.025, 0), (.065, 0), (.108, .01), (.114, .015),
                                        (.111, .018), (.065, .014), (.025, .014), (.025, 0)]))
    export(ROOT / 'glass_room/assets/blocks.glb', blocks())
