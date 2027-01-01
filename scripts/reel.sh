#!/usr/bin/env bash
# Keep the live instrumentation and crop the original chapter captions.
set -euo pipefail
cd "$(dirname "$0")/.."
ffmpeg -nostdin -v error -ss 72 -i media/capillary_showcase_hd60.mp4 -t 12 -an \
    -vf 'crop=1280:608:0:0,setsar=1' -c:v libx264 -crf 18 -preset fast -threads 3 \
    -pix_fmt yuv420p -movflags +faststart -y site/assets/authority.mp4
