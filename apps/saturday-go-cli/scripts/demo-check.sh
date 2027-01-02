#!/usr/bin/env bash
# Records a VHS terminal demo for every slice-1 saturday command, or skips
# cleanly when vhs is not installed. Never fails the build on a missing
# demo-only tool, and never leaves a recording inside the repository -- see
# docs/recording-demos.md and architecture-notes.md's demo-check decisions.
set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if ! command -v vhs >/dev/null 2>&1; then
  echo "demo-check: vhs is not installed; skipping demo recording (see docs/recording-demos.md)"
  exit 0
fi

dist_binary="dist/saturday-$(go env GOOS)-$(go env GOARCH)"
if [ ! -x "$dist_binary" ]; then
  echo "demo-check: $dist_binary not found; run 'make build' first" >&2
  exit 1
fi

bin_dir="$(mktemp -d)"
saturday_home="$(mktemp -d)"
work_dir="$(mktemp -d)"
trap 'rm -rf "$bin_dir" "$saturday_home" "$work_dir"' EXIT

cp "$dist_binary" "$bin_dir/saturday"
chmod +x "$bin_dir/saturday"
ln -s saturday "$bin_dir/sat"
go build -o "$bin_dir/fakeplugin" ./internal/testsupport/fakeplugin

tape_dir="$(pwd)/demos"

export PATH="$bin_dir:$PATH"
export SATURDAY_HOME="$saturday_home"
export FAKEPLUGIN_PATH="$bin_dir/fakeplugin"

cd "$work_dir"

for tape in help version plugin-add plugin-list plugin-remove doctor; do
  echo "demo-check: recording ${tape}.tape"
  vhs "${tape_dir}/${tape}.tape"
done

echo "demo-check: recordings written under $work_dir (outside the repository; nothing committed)"
