"""Capture the city's tick-aligned telemetry and raw RGB output."""
from pathlib import Path
import subprocess as sp
import sys

binary, directory = sys.argv[1:]
out = Path(directory)
out.mkdir(parents=True, exist_ok=True)
flag = Path('/tmp/vein_city_capture.flag')
flag.touch(exist_ok=False)
try:
    with (out / 'telemetry.txt').open('w', buffering=1) as log, sp.Popen([
        'ffmpeg', '-nostdin', '-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
        '-s', '640x360', '-r', '20', '-i', '-', '-threads', '2', '-preset', 'ultrafast',
        '-c:v', 'libx264rgb', '-crf', '0', '-pix_fmt', 'rgb24', str(out / 'city.mp4')
    ], stdin=sp.PIPE) as enc, sp.Popen([binary], stdout=sp.PIPE) as city:
        for tick in range(2560):
            line = city.stdout.readline(300).decode('ascii')
            fields = line.split()
            if len(fields) != 13 or int(fields[0]) != tick:
                raise ValueError((tick, line))
            frame = city.stdout.read(640 * 360 * 3)
            if len(frame) != 640 * 360 * 3:
                raise EOFError(tick)
            if tick in (0, 460, 1100, 1900):
                (out / f'{tick}.ppm').write_bytes(b'P6\n640 360\n255\n' + frame)
            enc.stdin.write(frame)
            log.write(line)
        enc.stdin.close()
        if city.wait() or enc.wait():
            raise RuntimeError('City capture failed')
finally:
    flag.unlink()
