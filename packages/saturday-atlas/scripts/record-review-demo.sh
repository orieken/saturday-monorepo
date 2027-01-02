#!/usr/bin/env bash
# Records `saturday-atlas review` in a terminal as an asciinema cast and a GIF.
# Usage: scripts/record-review-demo.sh <suite-dir> <out-dir> [review flags...]
#   e.g. scripts/record-review-demo.sh ../../apps/ye-olde-magic-shop ~/atlas-demo --provider ollama --model qwen3.5:9b
# Needs asciinema and agg (`brew install asciinema agg`), and a built package (`pnpm build`).
# Writes <out-dir>/review.cast, review.gif and review.html. Deletes the cast and the GIF if a
# key-shaped string appears in the recording, so a recording can never publish a credential.
set -euo pipefail
if [ $# -lt 2 ]; then
  sed -n '3,4p' "$0" >&2
  exit 2
fi
package_dir="$(cd "$(dirname "$0")/.." && pwd)"
suite="$(cd "$1" && pwd)"
out="$(mkdir -p "$2" && cd "$2" && pwd)"
shift 2
inner="$(mktemp)"
trap 'rm -f "$inner"' EXIT
# The recorded session runs this file, so no flag has to survive a second layer of quoting.
{
  printf 'set +e\nname=%q; suite=%q; out=%q; atlas=%q\nflags=(' "$(basename "$suite")" "$suite" "$out" "$package_dir/dist/cli.js"
  # With no flags, printf would still write one empty word, which the review would receive as "".
  if [ $# -gt 0 ]; then printf ' %q' "$@"; fi
  printf ')\n'
  cat <<'INNER'
echo "\$ saturday-atlas review $name --dry-run ${flags[*]}"
node "$atlas" review "$suite" --dry-run "${flags[@]}"
echo
echo "\$ saturday-atlas review $name --out review.html ${flags[*]}"
start=$(date +%s)
node "$atlas" review "$suite" --out "$out/review.html" "${flags[@]}"
code=$?
echo
echo "exit $code, $(( $(date +%s) - start ))s"
INNER
} > "$inner"

asciinema rec --overwrite --quiet "$out/review.cast" --command "bash $inner"

if grep -Eq 'sk-ant-[A-Za-z0-9_-]{8,}' "$out/review.cast"; then
  rm -f "$out/review.cast" "$out/review.gif"
  echo "A key-shaped string appeared in the recording. Deleted it; nothing was kept." >&2
  exit 1
fi
agg "$out/review.cast" "$out/review.gif"
ls -lh "$out/review.cast" "$out/review.gif" "$out/review.html"
