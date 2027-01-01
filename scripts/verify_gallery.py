"""Validate media metadata and example coverage without a browser."""
import json
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
ASSETS = SITE / 'assets'
SCENES = {path.parent.name for path in (ROOT / 'examples').glob('*/package.blood')}
links = set(re.findall(r'href="#([a-z_]+)"', (SITE / 'index.html').read_text()))
if links != SCENES:
    raise ValueError(f'gallery / workspace mismatch {links ^ SCENES}')
for scene in SCENES:
    if not (ASSETS / f'{scene}_render.png').is_file():
        raise FileNotFoundError(scene)

for clip, count, fps in [('cascade', 360, 60), ('buoyancy', 180, 30),
                         ('interior', 120, 30), ('authority', 2560, 20)]:
    streams = json.loads(subprocess.check_output([
        'ffprobe', '-v', 'error', '-of', 'json', '-show_streams',
        '-count_frames', str(ASSETS / f'{clip}.mp4')
    ]))['streams']
    video, = streams
    if (video['codec_name'] != 'h264' or int(video['nb_read_frames']) != count
            or video['avg_frame_rate'] != f'{fps}/1'):
        raise ValueError(f'Unexpected encoding for {clip}')
    print(f'{clip}  {count} frames at {fps} fps')
