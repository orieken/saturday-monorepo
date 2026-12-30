#!/usr/bin/env bash
# Regenerates docs/atlas-demo.mp4 and docs/atlas-demo.gif from the tangled fixture.
# Needs ffmpeg and Playwright's Chromium (`pnpm exec playwright install chromium ffmpeg`).
# Set CHROMIUM_PATH to use a browser that is already installed.
# The GIF is 8 fps at 800 px so it stays near 5 MB: the flowing edges change every frame.
set -euo pipefail
cd "$(dirname "$0")/.."
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

pnpm atlas scan fixtures/tangled-suite --out "$work/atlas.html"
node scripts/record-demo.mjs "$work/atlas.html" "$work"

ffmpeg -loglevel error -y -i "$work/atlas-demo.webm" -c:v libx264 -pix_fmt yuv420p -crf 26 -preset slow -movflags +faststart -an docs/atlas-demo.mp4
ffmpeg -loglevel error -y -i "$work/atlas-demo.webm" -vf "fps=8,scale=800:-1:flags=lanczos,palettegen=max_colors=64:stats_mode=diff" "$work/palette.png"
ffmpeg -loglevel error -y -i "$work/atlas-demo.webm" -i "$work/palette.png" \
  -lavfi "fps=8,scale=800:-1:flags=lanczos[v];[v][1:v]paletteuse=dither=none:diff_mode=rectangle" docs/atlas-demo.gif
ls -lh docs/atlas-demo.mp4 docs/atlas-demo.gif
