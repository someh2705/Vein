"""Check CPU renders against gallery frames, optionally requiring identical RGB bytes."""
from pathlib import Path
from statistics import mean, pstdev
import subprocess
import sys

ASSETS = Path(__file__).resolve().parents[1] / "site" / "assets"
SIZES = {
    "coin_cascade": (1280, 720),
    "glass_room": (1280, 720),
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


def check_glass(rgb, width):
    # Local residuals reject grain and larger blotches while allowing a light gradient.
    pitch = width * 3
    for x0 in (136, 1180):
        for radius, limit in [(1, 0.75), (8, 2.5)]:
            dx, dy = 3 * radius, pitch * radius
            deviation = mean(
                abs(rgb[k] - (rgb[k-dx] + rgb[k+dx] + rgb[k-dy] + rgb[k+dy]) / 4)
                for y in range(160, 340)
                for k in range(y * pitch + 3 * x0, y * pitch + 3 * (x0 + 60))
            )
            if deviation > limit:
                raise ValueError(f"Glass wall residual {deviation:.2f} at x={x0}, radius={radius}")

    # Read the native RGB buffer, including partially covered pixels.
    def brightness(x, y):
        k = y * pitch + 3 * x
        return sum(rgb[k:k+3]) / 3

    # The ceiling seam should be smooth along its tangent. Averaging the
    # whole wall hides a noisy single-pixel row.
    seam = max(pstdev(brightness(x, y) for x in range(600, 675))
               for y in range(130, 135))
    if seam > 3:
        raise ValueError(f"Ceiling seam flicker across a scanline: {seam:.2f}")

    # Convert the column of partial coverage on the tall block to a floating
    # edge position. Adjacent rows should advance by a fraction of a pixel.
    positions = []
    for y in range(252, 360):
        dark, light = brightness(529, y), brightness(545, y)
        if light - dark < 15:
            raise ValueError("Missing contrast on the tall block")
        positions.append(sum(max(0, min(1, (light - brightness(x, y)) / (light - dark)))
                             for x in range(530, 545)))
    largest = max(abs(a-b) for a, b in zip(positions, positions[1:]))
    if largest > 0.35:
        raise ValueError(f"Large step on the tall block: {largest:.2f} pixels")
    print(f"Glass seam deviation {seam:.2f}/255, largest edge step {largest:.2f} px")

    # Preserve the Cornell box color convention and the ceiling emitter.
    for x, channel in [(140, 0), (1140, 1)]:
        k = 330 * pitch + 3 * x
        if rgb[k + channel] < rgb[k + 1 - channel] + 60:
            raise ValueError(f"Missing colored wall at x={x}")
    k = 76 * pitch + 3 * (width // 2)
    if min(rgb[k:k+3]) < 225:
        raise ValueError("Ceiling panel is missing or underexposed")


def verify(name, exact=False):
    path = Path("/tmp") / f"vein_{name}.ppm"
    width, height = SIZES[name]
    header = f"P6\n{width} {height}\n255\n".encode()
    frame = path.read_bytes()
    if not frame.startswith(header) or len(frame) != len(header) + 3 * width * height:
        raise ValueError(f"{name} has a malformed PPM or unexpected dimensions")
    if name == "glass_room":
        check_glass(frame[len(header):], width)
    if exact:
        # Decode only. Compare the entire RGB payload before thumbnail generation.
        png = ASSETS / f"{name}_render.png"
        pixels = subprocess.check_output([
            "ffmpeg", "-v", "error", "-i", str(png), "-frames:v", "1",
            "-pix_fmt", "rgb24", "-f", "rawvideo", "-"
        ])
        if pixels != frame[len(header):]:
            raise ValueError(f"{name} differs from the engine frame")
        print(f"{name}  {width}x{height}  identical RGB bytes")
        return
    actual = thumbnail(path)
    expected = thumbnail(ASSETS / f"{name}_render.png")
    error = mean(abs(a - b) for a, b in zip(actual, expected, strict=True))
    print(f"{name}  {width}x{height}  mean absolute RGB error {error:.2f}/255")
    if error > 8 or max(actual) - min(actual) < 60:
        raise ValueError(f"inspect {name} for a change in composition or exposure")


if __name__ == "__main__":
    args = sys.argv[1:]
    exact = "--exact" in args
    for scene in [arg for arg in args if arg != "--exact"] or SIZES:
        verify(scene, exact)
