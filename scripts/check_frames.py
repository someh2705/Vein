"""Check the default CPU renders against the gallery at low spatial frequency."""
from pathlib import Path
from statistics import mean
import subprocess
import sys

ASSETS = Path(__file__).resolve().parents[1] / "site" / "assets"
SIZES = {
    "coin_cascade": (1280, 720),
    "glass_room": (768, 432),
    "ocean_balls": (640, 360),
    "nordic_dining": (960, 540),
    "infinite_city": (640, 360),
}


def thumbnail(path):
    # Average blocks before differencing. Small rounding differences and changes
    # to individual rigid body contacts should not fail a scene-level check.
    return subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(path), "-vf", "scale=32:18:flags=area",
        "-frames:v", "1", "-pix_fmt", "rgb24", "-f", "rawvideo", "-"
    ])


def verify(name):
    path = Path("/tmp") / f"vein_{name}.ppm"
    width, height = SIZES[name]
    header = f"P6\n{width} {height}\n255\n".encode()
    frame = path.read_bytes()
    if not frame.startswith(header) or len(frame) != len(header) + 3 * width * height:
        raise ValueError(f"{name} has a malformed PPM or unexpected dimensions")
    actual = thumbnail(path)
    expected = thumbnail(ASSETS / f"{name}_render.png")
    error = mean(abs(a - b) for a, b in zip(actual, expected, strict=True))
    print(f"{name}  {width}x{height}  mean absolute RGB error {error:.2f}/255")
    if error > 8 or max(actual) - min(actual) < 60:
        raise ValueError(f"inspect {name} for a change in composition or exposure")


if __name__ == "__main__":
    for scene in sys.argv[1:] or SIZES:
        verify(scene)
