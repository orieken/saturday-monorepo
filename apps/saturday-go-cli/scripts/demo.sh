#!/usr/bin/env bash
# Records every demo tape to demo/out/<name>.gif (`make demo`), or checks
# every tape with `vhs validate` and records nothing (`make demo-check`).
# Neither runs in CI. See docs/recording-demos.md.
set -euo pipefail

mode="${1:-record}"
module_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
repo_root="$(git -C "$module_dir" rev-parse --show-toplevel)"
tape_dir="$module_dir/demo"
# The order matters: plugin-list and plugin-remove need plugin-add's
# registration, and atlas registers its own plugin after the fake is gone.
tapes=(help version sat plugin-add plugin-list plugin-remove doctor atlas)
# Every tape sets this SATURDAY_HOME, so it is reset before each run.
demo_home="/tmp/saturday-demo"

if ! command -v vhs >/dev/null 2>&1; then
  echo "demo: vhs is not installed. Install it with: brew install vhs" >&2
  exit 2
fi

if [ "$mode" = "validate" ]; then
  for tape in "${tapes[@]}"; do
    vhs validate "$tape_dir/$tape.tape"
  done
  echo "demo-check: ${#tapes[@]} tapes are valid"
  exit 0
fi

dist_binary="$module_dir/dist/saturday-$(go env GOOS)-$(go env GOARCH)"
atlas_cli="$repo_root/packages/saturday-atlas/dist/cli.js"
for required in "$dist_binary" "$atlas_cli"; do
  if [ ! -x "$required" ]; then
    echo "demo: $required not found. Run 'make build' and 'pnpm --filter @orieken/saturday-atlas run build' first." >&2
    exit 1
  fi
done

bin_dir="$(mktemp -d)"
work_dir="$(mktemp -d)"
trap 'rm -rf "$bin_dir" "$work_dir" "$demo_home"' EXIT
rm -rf "$demo_home"

cp "$dist_binary" "$bin_dir/saturday"
ln -s saturday "$bin_dir/sat"
(cd "$module_dir" && go build -o "$bin_dir/fakeplugin" ./internal/testsupport/fakeplugin)
# A copy of the demo shop's tracked files, so `atlas init` never writes into
# the repository.
git -C "$repo_root" archive HEAD apps/ye-olde-magic-shop | tar -x -C "$work_dir" --strip-components=1

export PATH="$bin_dir:$PATH"
export FAKEPLUGIN_PATH="$bin_dir/fakeplugin"
export ATLAS_PLUGIN_PATH="$atlas_cli"

cd "$work_dir"
for tape in "${tapes[@]}"; do
  echo "demo: recording $tape.tape"
  vhs "$tape_dir/$tape.tape"
done

mkdir -p "$tape_dir/out"
cp out/*.gif "$tape_dir/out/"
echo "demo: wrote ${#tapes[@]} GIFs to demo/out/. Commit them only after a person reviews them."
