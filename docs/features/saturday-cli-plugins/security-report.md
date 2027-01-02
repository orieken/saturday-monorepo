---
feature: "saturday-cli-plugins"
bounded_context: ""
domain_terms: ["Plugin", "Registry", "Metadata"]
files_touched: ["apps/saturday-go-cli/internal/render/render.go", "apps/saturday-go-cli/internal/render/render_test.go"]
issue_refs: ["intake/saturday-cli-plugins (slice 1 of features/saturday-cli.md)"]
linked_adrs: []
linked_kis: []
---

# Security Review: saturday-cli-plugins

## Threat Model Summary

saturday-go-cli is a single-user, local-only plugin dispatcher (git/kubectl-style): no network service, no auth/session, no credentials. Trust boundaries are (1) ~/.saturday/plugins.json on disk, (2) any executable named saturday-<name> on PATH, and (3) the unauthenticated `__metadata` JSON a plugin prints. Boundaries 2 and 3 are the attacker-reachable surface: a plugin the user explicitly registered, or merely an executable someone else places on PATH, gets run automatically by `saturday help` / `saturday plugin list` (by design, matching the spec's PATH-discovery requirement). Reviewed dispatch.go, plugin.go, registry.go, metadata/fetch.go, domain/{entry,metadata}.go, render.go, cmd/saturday/main.go, the Atlas __metadata handshake (cli.ts), and this session's new demo-recording harness (demo-check.sh, *.tape). Command execution throughout uses exec.Command/exec.CommandContext with argument arrays (no shell interpolation); the metadata handshake is bounded by a 2s timeout and 64KiB read cap; the registry file is written atomically with 0600/0700 permissions; plugin names are regex-validated before being persisted or displayed. One real gap found and fixed: the handshake's Version/Description fields are free-form, unauthenticated plugin output that reached the terminal unsanitized, creating an ANSI/OSC escape-sequence injection path (terminal spoofing up to OSC52 clipboard poisoning) triggerable by an unprivileged `help`/`plugin list`. Fixed by stripping control characters before rendering. This session's other change (the VHS demo-recording harness) is dev-tooling only, writes exclusively to mktemp directories outside the repo, never commits output, and uses only an in-repo fake-plugin fixture with no real credential — no security surface beyond what code-reviewer already verified.

## Dependency Audit

- pnpm audit --prod: 37 findings (2 critical, 15 high, 17 moderate, 3 low), all tracing through apps/mock-api (express/qs/body-parser) and packages/saturday-cucumber-otel-formatter (protobufjs via @opentelemetry) — neither touched by this feature. `git diff --stat pnpm-lock.yaml` is empty: confirms no dependency changed. These are pre-existing, out of scope for this feature; flagging for separate dependency-update work, not blocking this delivery.
- go.mod/go.sum for apps/saturday-go-cli: unchanged this session (only charm.land/fang/v2, charm.land/lipgloss/v2, spf13/cobra, stretchr/testify, golang.org/x/sync and their transitive deps, all already present from the prior developer session). govulncheck is not installed in this environment, so no automated Go CVE scan could run — noting as a gap rather than a pass; `go list -m all` shows no floating/pseudo-version entries of concern on manual inspection.
- packages/saturday-atlas: this session's only change is the static `__metadata` handshake (cli.ts) — version read from its own package.json, description a hardcoded string constant. Adds no dependency; pnpm-lock.yaml confirmed unchanged.

## STRIDE Analysis

None

### Spoofing

No session/auth exists in this local CLI. Plugin identity comes only from the registry file or PATH name; a plugin cannot spoof another registered plugin's identity because `AddPlugin` resolves the caller's path to an absolute, symlink-free location independent of any name the plugin claims in its own metadata beyond the regex-validated `name` field, and a same-named registry entry requires `--force` to overwrite. No spoofing vector found in dispatch/registry logic itself; the rendering-layer finding below is spoofing of *displayed terminal output*, not of plugin identity.

### Tampering

Registry file (~/.saturday/plugins.json) is written atomically (temp file + rename) with 0600/0700 permissions, so no TOCTOU window leaves a partially-written file visible. The one real tampering vector: `__metadata`'s Version/Description fields are unauthenticated, attacker-controllable strings rendered verbatim to the terminal — found and fixed (see findings).

### Repudiation

No audit trail exists or is required by the spec for this local single-user tool; `plugin add`/`remove` mutate a local file the invoking user already controls. Not applicable — no multi-party action whose denial matters here.

### Information Disclosure

Checked for secrets in logs/output/registry: the registry stores only name/path/version/timestamp, no credentials. The metadata handshake's 64KiB cap prevents a plugin from exhausting memory by flooding stdout, which would otherwise be an information/resource disclosure-adjacent DoS. No PII or credential ever crosses into an OTel span or log (none of this code emits telemetry). The escape-sequence finding's OSC52-clipboard angle (silently placing attacker text into the user's clipboard) is catalogued under the Tampering finding below, since its effect is corrupting what the user sees/pastes next, not reading anything out.

### Denial of Service

The `__metadata` handshake — the only external command `saturday` runs for itself, per the spec's Safety section — has an explicit 2s timeout (metadata.Timeout) and 64KiB read cap (metadata.MaxBytes), confirmed in fetch.go. `ListPlugins` bounds concurrent handshakes to 8 (maxConcurrentMetadataFetches) so N plugins cost a small constant multiple of one timeout, not N timeouts serially. A *dispatched* plugin intentionally has no timeout — this is a documented spec decision (`A dispatched plugin runs without a timeout`), not a gap. PATH scanning iterates only the directories literally on PATH, no unbounded recursion.

### Elevation of Privilege

Every plugin runs with the invoking user's own OS privileges — no setuid, no privilege boundary crossed, no sudo. `AddPlugin` requires the target to already be executable and to answer a schema-validated handshake before it's persisted; `RemovePlugin` only deletes a registry entry, never touches a same-named PATH binary (explicit in the code comment, verified). No path allows a plugin to gain capability beyond what the user who placed the binary on disk already had.

## Findings

### [HIGH] — Unsanitized plugin-supplied metadata enables terminal escape-sequence injection
**Location**: `apps/saturday-go-cli/internal/render/render.go:40 (formatPluginLine) — fields sourced from apps/saturday-go-cli/internal/domain/metadata.go:20-22 (Version, Description)`
**Threat category**: Tampering
**Description**: `PluginMetadata.Version` and `.Description` are free-form strings from a plugin's own `__metadata` JSON response; `domain.ValidateMetadata` only checks `schemaVersion` and `name` (regex `^[a-z][a-z0-9-]{0,31}$`), leaving Version/Description completely unvalidated. `render.formatPluginLine` printed them directly into the terminal with `fmt.Sprintf`. Because `ListPlugins` auto-runs the handshake against every PATH-discovered `saturday-<name>` executable — not only registry-registered ones — an attacker who can place any appropriately-named file on the user's PATH gets it executed, and its Version/Description echoed raw to the terminal, merely by the user running the unprivileged `saturday help` or `saturday plugin list`. A crafted Description containing OSC 52 (`\x1b]52;c;<base64>\x07`) silently overwrites the user's system clipboard; other sequences can hide/spoof prior output or move the cursor to overwrite already-printed trusted text, setting up a later social-engineering or paste-and-run chain.
**Fix applied**: Added `sanitizeForTerminal` in render.go, which strips every `unicode.IsControl` rune (covering C0 controls including ESC 0x1B, DEL 0x7F, and C1 controls 0x80-0x9F) from Version and Description before they reach `formatPluginLine`'s human-readable output. The JSON output path (`writeJSON`) was already safe as-is: `encoding/json` escapes control bytes as `\u00XX` text rather than emitting raw bytes, so it cannot trigger terminal interpretation. Added `TestPluginList_HumanReadable_StripsControlCharactersFromPluginSuppliedFields` in render_test.go, which asserts a crafted ESC+CSI and ESC+OSC52 payload no longer appears as a live escape sequence in the rendered output while the benign surrounding text survives.
**Verification**: `go test ./internal/render/... -run StripsControlCharacters -v` in apps/saturday-go-cli passes. Coverage on the changed file is 93.8% (sanitizeForTerminal itself at 100%). Full `go test ./...`, `go vet ./...`, and `golangci-lint run ./...` all pass with 0 issues after the change.

## Files Modified

- apps/saturday-go-cli/internal/render/render.go
- apps/saturday-go-cli/internal/render/render_test.go

## Security Checklist

- [x] No hardcoded credentials, API keys, or tokens in new code
- [x] Every external process this tool starts for itself (the __metadata handshake) has an explicit timeout — 2s via metadata.Timeout, confirmed in fetch.go; dispatched plugin runs are intentionally unbounded per spec Safety (slice 1)
- [x] Registry file written with least-privilege permissions (not world/group readable) — 0600 file / 0700 dir, atomic write via temp-file+rename in registry.go
- [x] No shell interpolation of user- or plugin-supplied strings in any exec call — exec.Command/exec.CommandContext used with argument arrays throughout dispatch.go, plugin.go, metadata/fetch.go
- [x] Plugin name validated before being persisted to the registry or used in lookups — regexp-enforced in domain.ValidatePluginName
- [x] Plugin-supplied free-form strings sanitized before reaching the terminal — gap found and fixed this session (see findings)
- [x] No new third-party dependency introduced by this feature carries a known CVE — pnpm-lock.yaml and go.mod/go.sum both confirmed unchanged this session; all pnpm audit findings trace to pre-existing, untouched packages
- [x] Demo-recording harness (demo-check.sh, *.tape) never writes inside the repo tree or commits a credential — verified by reading the script: all paths are mktemp-created, trap-cleaned on exit, and the only plugin used is the in-repo fake-plugin fixture
- [ ] govulncheck run against the Go module — govulncheck is not installed in this environment; flagging as a DevOps follow-up rather than blocking — golangci-lint's staticcheck/unused/errcheck/depguard all passed with 0 issues as a partial substitute

## Notes for QA

- Re-run `go test ./internal/render/...` and confirm the new TestPluginList_HumanReadable_StripsControlCharactersFromPluginSuppliedFields test passes; it's the regression guard for the fix in this report.
- When exercising the QA smoke-test AC (`saturday plugin add .../dist/cli.js` then `saturday atlas --help`), also try registering (or placing on PATH as `saturday-fake`) a test plugin whose `__metadata` response contains a raw ESC byte in `description` or `version`, and confirm `saturday help` / `saturday plugin list` print it as harmless literal text with no cursor movement, color change, or clipboard side-effect.
- The pre-existing `saturday-atlas --help` crash (ERR_PARSE_ARGS_UNKNOWN_OPTION) noted in implementation-notes.md's Deviations is unrelated to this security pass — not re-verified here, already flagged to qa-report.md by the developer.

## Notes for Tech Writer

- If docs/recording-demos.md or any plugin-authoring guide documents the `__metadata` contract, consider adding a line noting that `version`/`description` are displayed as plain text by `saturday help`/`plugin list` and should not be relied on to carry formatting — avoids a future plugin author being surprised that escape sequences they intended for color get stripped.
