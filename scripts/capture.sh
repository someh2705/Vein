#!/usr/bin/env bash
# Capture raw frames from a release build at the simulation clock rate.
set -euo pipefail
cd "$(dirname "$0")/.."
case "$1" in
    coin_cascade) flag=coin_cascade_video; size=1280x720; fps=60; frames=360; name=cascade ;;
    ocean_balls) flag=ocean_clip; size=768x432; fps=30; frames=180; name=buoyancy ;;
    nordic_dining) flag=nordic_dining_video; size=768x432; fps=30; frames=120; name=interior ;;
    *) exit 2 ;;
esac
marker=/tmp/vein_$flag.flag
work=$(mktemp -d)
if [[ -n ${2:-} ]]; then
    binary=$2
else
    binary=$work/scene
    blood build --release "$1.main" -o "$binary"
fi
(set -C; : > "$marker")
trap 'unlink "$marker"' EXIT
"$binary" | ffmpeg -v error -f rawvideo -pix_fmt rgb24 -s "$size" -r "$fps" -i - \
    -an -c:v libx264 -threads 2 -crf 16 -preset fast -pix_fmt yuv420p -movflags +faststart "$work/clip.mp4"
count=$(ffprobe -v error -select_streams v:0 -show_entries stream=nb_frames -of csv=p=0 "$work/clip.mp4")
[[ "$count" == "$frames" ]]
mv "$work/clip.mp4" "site/assets/$name.mp4"
if [[ "$binary" == "$work/scene" ]]; then unlink "$binary"; fi
rmdir "$work"
