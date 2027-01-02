#!/usr/bin/env bash
# Fails below the framework-wide 85% coverage floor (testing-conventions.md)
# on Go lines this feature added or modified, using a go test -coverprofile
# profile plus the line ranges `git diff` reports against a base ref. Skips
# (exit 0, loud stderr note) rather than failing when it cannot establish a
# merge-base -- a missing base commit is a CI/checkout configuration problem,
# not evidence the diff is under-covered, and failing the build on that
# ambiguity would teach the job to always fail-open anyway. See
# architecture-notes.md's coverage fitness function and
# docs/features/saturday-cli-plugins/devops-report.md for the reasoning.
set -euo pipefail

cd "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

COVERAGE_PROFILE="${COVERAGE_PROFILE:-coverage.out}"
BASE_REF="${BASE_REF:-origin/main}"
THRESHOLD="${THRESHOLD:-85}"

if [ ! -f "$COVERAGE_PROFILE" ]; then
  echo "diff-coverage: $COVERAGE_PROFILE not found; run 'go test ./... -coverprofile=$COVERAGE_PROFILE' first" >&2
  exit 1
fi

module_path="$(awk '$1 == "module" { print $2; exit }' go.mod)"
if [ -z "$module_path" ]; then
  echo "diff-coverage: could not read module path from go.mod" >&2
  exit 1
fi

repo_root="$(git rev-parse --show-toplevel)"
# --show-prefix (not stripping $(pwd) of --show-toplevel) because the two can
# disagree after symlink resolution (e.g. macOS /tmp -> /private/tmp), which
# silently produces a module_rel that never matches a real path.
module_rel="$(git rev-parse --show-prefix)"
module_rel="${module_rel%/}"

merge_base="$(git -C "$repo_root" merge-base HEAD "$BASE_REF" 2>/dev/null || true)"
if [ -z "$merge_base" ]; then
  echo "diff-coverage: cannot resolve a merge-base against $BASE_REF (shallow checkout or missing ref?); skipping changed-line coverage check. Run with fetch-depth: 0 in CI to enable it." >&2
  exit 0
fi

changed_lines_file="$(mktemp)"
trap 'rm -f "$changed_lines_file"' EXIT

git -C "$repo_root" --no-pager diff --no-color --unified=0 "$merge_base" HEAD -- "$module_rel" | awk -v prefix="$module_rel/" '
  /^\+\+\+ b\// {
    file = substr($0, 7)
    sub("^" prefix, "", file)
    # internal/testsupport is a test-only fixture with no independent tests of
    # its own -- it is exercised indirectly by every test that builds a fake
    # plugin, the same accepted exception qa-report.md already records for
    # its 0% package coverage. Counting its lines here would make the floor
    # unreachable for a file this project has already decided never gets its
    # own tests, not surface a real gap.
    track = (file ~ /\.go$/ && file !~ /_test\.go$/ && file !~ /^internal\/testsupport\//)
    next
  }
  /^@@/ {
    if (!track) next
    if (!match($0, /\+[0-9]+(,[0-9]+)?/)) next
    spec = substr($0, RSTART + 1, RLENGTH - 1)
    split(spec, parts, ",")
    start = parts[1] + 0
    count = (length(parts) > 1) ? parts[2] + 0 : 1
    if (count == 0) next
    for (i = 0; i < count; i++) print file, start + i
    next
  }
' > "$changed_lines_file"

if [ ! -s "$changed_lines_file" ]; then
  echo "diff-coverage: no changed non-test Go lines under $module_rel since $merge_base; nothing to check"
  exit 0
fi

total=0
covered=0

while read -r file line; do
  [ -z "${file:-}" ] && continue

  hit_counts="$(awk -v f="$module_path/$file" -v l="$line" '
    $0 !~ "^mode:" {
      split($1, loc, ":")
      if (loc[1] != f) next
      split(loc[2], range, ",")
      split(range[1], startpos, ".")
      split(range[2], endpos, ".")
      startline = startpos[1] + 0
      endline = endpos[1] + 0
      if (l >= startline && l <= endline) print $3
    }
  ' "$COVERAGE_PROFILE")"

  # A changed line with no coverage-profile entry is not an instrumented
  # statement (blank line, comment, brace-only line) -- excluded from the
  # denominator rather than counted as uncovered.
  [ -z "$hit_counts" ] && continue

  total=$((total + 1))
  is_covered=0
  for count in $hit_counts; do
    if [ "$count" -gt 0 ]; then
      is_covered=1
    fi
  done
  if [ "$is_covered" -eq 1 ]; then
    covered=$((covered + 1))
  fi
done < "$changed_lines_file"

if [ "$total" -eq 0 ]; then
  echo "diff-coverage: no changed line mapped to an instrumented statement; nothing to check"
  exit 0
fi

pct=$((covered * 100 / total))
echo "diff-coverage: ${covered}/${total} changed statement lines covered (${pct}%, threshold ${THRESHOLD}%)"

if [ "$pct" -lt "$THRESHOLD" ]; then
  echo "diff-coverage: FAIL -- changed-line coverage ${pct}% is below the ${THRESHOLD}% floor" >&2
  exit 1
fi

echo "diff-coverage: PASS"
