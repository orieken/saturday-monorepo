---
intake: 1
id: atlas-baseline
type: feature
plan: deliver-feature
status: ready
priority: 2
created: 2027-01-01
requested-by: oscar
source: manual
trust: internal
base-branch: main
finish: pr
autonomy: inherit
depends-on: [atlas-candidate-pages]
budget:
  max-attempts: 2
  max-usd: 30
  max-hours: 3
scope:
  paths: [packages/saturday-atlas/**, apps/ye-olde-magic-shop/atlas-baseline.json, .github/workflows/packages.yml, docs/features/atlas-baseline/**]
---

# Fail CI only on new Saturday Atlas findings (baseline ratchet)

## Request

> what kind of tooling can we put in place or make to help finding the code smells

Quick win 2 of 2 from the tooling plan. The CI scan of `apps/ye-olde-magic-shop` is report-only
today, because the suite has known debt. A baseline lets CI fail on new findings without first
fixing the old ones. It waits for the four Atlas slices so the baseline holds their final findings
and the orders do not edit `cli.ts` at the same time.

## Summary

Add `--write-baseline <file>` and `--baseline <file>` to `saturday-atlas scan`. A finding already in
the baseline is "known" and does not count toward `--fail-on`; a new one does.

## Acceptance Criteria

- [ ] A finding's fingerprint is its rule, file and sorted node ids. It MUST NOT include the line,
      so an edit above a finding does not make it new.
- [ ] `--write-baseline <file>` writes JSON `{ "version": 1, "fingerprints": [{ rule, file, nodeIds,
      count }] }`, sorted, with no timestamp, so two runs on one tree give identical bytes. `count`
      is how many findings share the fingerprint.
- [ ] Given `--baseline <file>`, then a fingerprint is new when its current count exceeds the
      baseline count; only new findings count toward `--fail-on`.
- [ ] The summary line prints new, known and fixed counts. A fixed fingerprint (in the baseline, no
      longer found) is listed once, with a hint to rerun `--write-baseline`.
- [ ] The HTML page marks each finding `new` or `known`, and "Problems only" gains a "New only"
      option.
- [ ] The baseline file is untrusted data: validate its schema; given an invalid or unreadable
      file, exit 2 and name the field. It MUST NOT be able to name a path outside the scanned
      directory.
- [ ] Commit `apps/ye-olde-magic-shop/atlas-baseline.json` written from main, and change the CI scan
      to `--baseline ../../apps/ye-olde-magic-shop/atlas-baseline.json --fail-on warning`. This
      wires a fitness function, so the PR asks for approval gate 7.
- [ ] Given no `--baseline`, then every current behaviour and exit code is unchanged.
- [ ] Unit tests: fingerprint stability under line shifts, count comparison, fixed findings, schema
      errors. Cyclomatic complexity < 7 and ≥ 85% coverage on changed lines.
