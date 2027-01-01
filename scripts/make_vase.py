"""Export a fluted, hollow stoneware vase in millimeters, Y up."""
from math import cos, sin, tau
from pathlib import Path
from struct import pack

profile = [(0, 0), (52, 0), (57, 5), (59, 13), (71, 33), (79, 65),
           (78, 94), (70, 126), (50, 160), (33, 182), (29, 201),
           (30, 230), (34, 235), (33, 239), (26, 239), (23, 233),
           (22, 192), (40, 160), (60, 122), (69, 85), (65, 50),
           (49, 12), (0, 12)]
steps = 48

def point(index, step):
    radius, y = profile[index]
    angle = tau * step / steps
    if 3 <= index <= 9:
        radius += 3 * cos(angle * 12)
    return radius * cos(angle), y, radius * sin(angle)

facets = []
for index in range(len(profile) - 1):
    for step in range(steps):
        a, b = point(index, step), point(index, step + 1)
        c, d = point(index + 1, step), point(index + 1, step + 1)
        if a != b:
            facets.append((a, c, b))
        if c != d:
            facets.append((b, c, d))

path = Path(__file__).resolve().parents[1] / 'examples/nordic_dining/assets/fluted.stl'
with path.open('wb') as output:
    output.write(pack('<80sI', b'Vein | Fluted stoneware | millimeters | Y up', len(facets)))
    for a, b, c in facets:
        output.write(pack('<12fH', 0, 0, 0, *a, *b, *c, 0))
