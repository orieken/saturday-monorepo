#!/usr/bin/env bash
# Static structural tests for .github/workflows/packages.yml's saturday-atlas
# CI integration (feature: atlas-ci). There is no script under test here —
# the workflow YAML itself is the artifact — so these assertions read the
# real, checked-in file directly rather than exercising a stubbed copy, the
# same way a config/contract test reads the real config it ships.
#
# Each test maps to one acceptance-scenario Then-clause from
# .claude/feature-workspace/atlas-ci (acceptance-scenarios stage):
#   1. Playwright browsers install before any saturday-atlas test step.
#   2. The saturday-atlas `test` and `test:page` scripts run in build-and-test.
#   3. The atlas scan step carries no --fail-on flag and its output paths
#      match what the upload-artifact step uploads.
#   4. @orieken/saturday-atlas never appears in the publish job.
#   5. The new upload-artifact step is pinned to a full commit SHA with a
#      version comment, and the workflow declares a permissions: block.
#
# Usage: bash scripts/packages-workflow.test.sh   (run from the repo root)
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORKFLOW="$REPO_ROOT/.github/workflows/packages.yml"
FAILURES=0

assert_true() {
  local description="$1" condition="$2"
  if [[ "$condition" == "true" ]]; then
    echo "ok   - $description"
  else
    echo "FAIL - $description"
    FAILURES=$((FAILURES + 1))
  fi
}

assert_contains() {
  local description="$1" haystack="$2" needle="$3"
  if [[ "$haystack" == *"$needle"* ]]; then
    echo "ok   - $description"
  else
    echo "FAIL - $description (did not find: $needle)"
    FAILURES=$((FAILURES + 1))
  fi
}

assert_not_contains() {
  local description="$1" haystack="$2" needle="$3"
  if [[ "$haystack" != *"$needle"* ]]; then
    echo "ok   - $description"
  else
    echo "FAIL - $description (unexpectedly found: $needle)"
    FAILURES=$((FAILURES + 1))
  fi
}

line_of() {
  grep -n -F -- "$1" "$WORKFLOW" | head -1 | cut -d: -f1
}

line_of_regex() {
  grep -n -E -- "$1" "$WORKFLOW" | head -1 | cut -d: -f1
}

count_of_regex() {
  grep -c -E -- "$1" "$WORKFLOW"
}

slice_from_line() {
  tail -n "+$1" "$WORKFLOW"
}

test_workflow_triggers_on_push_and_pull_request_to_main() {
  local on_block
  on_block="$(sed -n '/^on:/,/^jobs:/p' "$WORKFLOW")"
  assert_contains "push trigger targets main" "$on_block" $'push:\n    branches: [ main ]'
  assert_contains "pull_request trigger targets main" "$on_block" $'pull_request:\n    branches: [ main ]'
}

test_playwright_browsers_install_before_any_atlas_test_step() {
  local install_line test_line page_line
  install_line="$(line_of 'pnpm --filter @orieken/saturday-atlas exec playwright install --with-deps chromium')"
  test_line="$(line_of_regex 'pnpm --filter @orieken/saturday-atlas run test$')"
  page_line="$(line_of_regex 'pnpm --filter @orieken/saturday-atlas run test:page$')"
  assert_true "Install Playwright browsers step exists" "$([[ -n "$install_line" ]] && echo true || echo false)"
  assert_true "install step precedes the saturday-atlas test step" \
    "$([[ "$install_line" -lt "$test_line" ]] && echo true || echo false)"
  assert_true "install step precedes the saturday-atlas test:page step" \
    "$([[ "$install_line" -lt "$page_line" ]] && echo true || echo false)"
}

test_atlas_scripts_run_exactly_once_inside_build_and_test() {
  local publish_line test_line page_line
  publish_line="$(line_of_regex '^  publish:')"
  test_line="$(line_of_regex 'pnpm --filter @orieken/saturday-atlas run test$')"
  page_line="$(line_of_regex 'pnpm --filter @orieken/saturday-atlas run test:page$')"
  assert_true "saturday-atlas 'test' script runs exactly once" \
    "$([[ "$(count_of_regex 'pnpm --filter @orieken/saturday-atlas run test$')" -eq 1 ]] && echo true || echo false)"
  assert_true "saturday-atlas 'test:page' script runs exactly once" \
    "$([[ "$(count_of_regex 'pnpm --filter @orieken/saturday-atlas run test:page$')" -eq 1 ]] && echo true || echo false)"
  assert_true "'test' step is inside build-and-test, before the publish job" \
    "$([[ "$test_line" -lt "$publish_line" ]] && echo true || echo false)"
  assert_true "'test:page' step is inside build-and-test, before the publish job" \
    "$([[ "$page_line" -lt "$publish_line" ]] && echo true || echo false)"
}

test_scan_step_has_no_fail_on_flag() {
  local name_line run_line run_text
  name_line="$(line_of 'Scan ye-olde-magic-shop with Saturday Atlas')"
  run_line=$((name_line + 1))
  run_text="$(sed -n "${run_line}p" "$WORKFLOW")"
  assert_contains "scan step runs the atlas CLI against ye-olde-magic-shop" "$run_text" 'atlas scan ../../apps/ye-olde-magic-shop'
  assert_not_contains "scan step carries no --fail-on flag" "$run_text" '--fail-on'
  assert_contains "scan step writes atlas.html" "$run_text" '--out atlas.html'
  assert_contains "scan step writes atlas.json" "$run_text" '--json atlas.json'
}

test_upload_step_follows_scan_and_uploads_both_scan_outputs() {
  local scan_line upload_line with_block
  scan_line="$(line_of 'Scan ye-olde-magic-shop with Saturday Atlas')"
  upload_line="$(line_of_regex 'uses: actions/upload-artifact@')"
  with_block="$(slice_from_line "$upload_line" | head -8)"
  assert_true "upload-artifact step comes after the scan step" \
    "$([[ "$scan_line" -lt "$upload_line" ]] && echo true || echo false)"
  assert_contains "uploaded path includes atlas.html" "$with_block" 'packages/saturday-atlas/atlas.html'
  assert_contains "uploaded path includes atlas.json" "$with_block" 'packages/saturday-atlas/atlas.json'
}

test_new_upload_artifact_step_is_pinned_to_a_full_sha_with_version_comment() {
  local uses_line
  uses_line="$(grep -E -- 'uses: actions/upload-artifact@' "$WORKFLOW")"
  assert_true "upload-artifact is pinned to a 40-character commit SHA with a version comment" \
    "$(echo "$uses_line" | grep -qE 'uses: actions/upload-artifact@[0-9a-f]{40} # v[0-9]+\.[0-9]+\.[0-9]+' && echo true || echo false)"
}

test_workflow_declares_an_explicit_permissions_block() {
  local permissions_block
  permissions_block="$(sed -n '/^permissions:/,/^$/p' "$WORKFLOW")"
  assert_true "a top-level permissions: block is declared before jobs:" \
    "$([[ "$(line_of_regex '^permissions:')" -lt "$(line_of_regex '^jobs:')" ]] && echo true || echo false)"
  assert_contains "permissions are scoped to read-only contents" "$permissions_block" 'contents: read'
}

test_saturday_atlas_absent_from_publish_job() {
  local publish_line publish_block
  publish_line="$(line_of_regex '^  publish:')"
  publish_block="$(slice_from_line "$publish_line")"
  assert_not_contains "saturday-atlas does not appear anywhere in the publish job" "$publish_block" 'saturday-atlas'
}

test_workflow_triggers_on_push_and_pull_request_to_main
test_playwright_browsers_install_before_any_atlas_test_step
test_atlas_scripts_run_exactly_once_inside_build_and_test
test_scan_step_has_no_fail_on_flag
test_upload_step_follows_scan_and_uploads_both_scan_outputs
test_new_upload_artifact_step_is_pinned_to_a_full_sha_with_version_comment
test_workflow_declares_an_explicit_permissions_block
test_saturday_atlas_absent_from_publish_job

if [[ "$FAILURES" -gt 0 ]]; then
  echo "$FAILURES failure(s)"
  exit 1
fi
echo "all packages-workflow tests passed"
