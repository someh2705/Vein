#!/usr/bin/env bash
# Double each source pixel without interpolation. Reserve separate space for captions.
set -euo pipefail
cd "$(dirname "$0")/.."
work=${1:-$(mktemp -d)}
if [[ $# == 0 ]]; then
    blood build --release infinite_city.main -o "$work/city"
    python3 scripts/city_capture.py "$work/city" "$work"
fi
[[ $(wc -l < "$work/telemetry.txt") == 2560 ]]
python3 scripts/city_titles.py "$work/telemetry.txt" > "$work/titles.ass"
destination=$PWD/site/assets/authority.mp4
cd "$work"
ffmpeg -nostdin -v error -i city.mp4 -an -y \
    -vf 'scale=1280:720:flags=neighbor,pad=1280:900:0:72:color=0x101418,ass=titles.ass' \
    -c:v libx264 -crf 19 -preset veryfast -threads 3 -pix_fmt yuv420p -movflags +faststart reel.mp4
[[ $(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 reel.mp4) == 2560 ]]
mv reel.mp4 "$destination"
