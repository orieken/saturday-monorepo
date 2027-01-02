# Saturday Go CLI

`saturday` is a thin dispatcher, modeled on `git <verb>`/`git-<verb>`: a subcommand it does not
recognize as one of its own runs `saturday-<name>`, found first in a registry and then on `PATH`,
with stdin/stdout/stderr connected and the plugin's exit code mirrored back. `sat` is the same
binary under a second name — every command behaves identically under either name.

This is slice 1 of the Saturday CLI: dispatch, the plugin registry, and the `__metadata` handshake.
`doctor` is a stub (see below); `run`, a TUI, `--fix`, network installs, and Windows support are
not built yet.

## Install

```sh
make build                    # writes dist/saturday-{darwin-arm64,darwin-amd64,linux-amd64}
make install PREFIX=/usr/local   # copies saturday to $PREFIX/bin, links sat to it
```

`make build` sets `CGO_ENABLED=0` for every target, so each binary is static.

## Built-in commands

| Command | Does |
|---|---|
| `saturday help` | Lists built-in commands and every plugin `saturday` can find, with its source and description. |
| `saturday version` | Prints `saturday <semver> (<commit>)`. `--json` prints the same two fields as JSON. |
| `saturday plugin add \| list \| remove` | Registers, lists, and removes plugin binaries — see Plugins below. |
| `saturday doctor` | Not available yet — prints `doctor is not available yet` and exits 2. Slice 2 will check plugin and environment health here. |

A plugin can never replace a built-in: if a registered or `PATH` plugin shares a name with
`help`, `version`, `plugin`, or `doctor`, `saturday` still runs the built-in and prints one warning
to stderr naming the shadowed plugin.

## Running a plugin

```sh
saturday atlas scan ../../apps/ye-olde-magic-shop --out atlas.html
```

`saturday <name> [args...]` runs `saturday-<name>` with `[args...]`, found first in the registry,
then on `PATH`, first match wins. Its stdin/stdout/stderr connect straight through, and its exit
code becomes `saturday`'s own exit code — except a plugin killed by a signal, where `saturday`
exits `128 + <signal number>`, the same convention a shell uses.

`saturday <name>` for an unregistered, not-on-`PATH` name exits 2, prints the plugins it does know
about, and suggests `saturday plugin add`. `saturday` never imposes a timeout or an output limit on
a command it dispatches — those two limits apply only to the `__metadata` handshake `saturday`
runs for itself (see below), never to the plugin the user asked to run.

## Plugins

A plugin registers itself by answering a `__metadata` handshake. `saturday plugin add` runs
`<path> __metadata` and expects exactly one JSON object on stdout:

```json
{"schemaVersion": 1, "name": "atlas", "version": "0.0.1", "description": "..."}
```

| Field | Rule |
|---|---|
| `schemaVersion` | Must be `1`. Any other value, or a response `saturday` can't parse, fails registration. |
| `name` | Must match `^[a-z][a-z0-9-]{0,31}$` — lowercase, starts with a letter, at most 32 characters. This is the name `saturday <name>` dispatches to. |
| `version`, `description` | Free text, shown by `plugin list` and `help`. Control characters (including the `ESC` that starts every ANSI/CSI/OSC escape sequence) are stripped before printing, so a plugin cannot use them to spoof terminal output or inject a clipboard write — don't rely on them to carry color or formatting. |
| `checks` | Optional, opaque in slice 1 — accepted but not read. |

```sh
saturday plugin add packages/saturday-atlas/dist/cli.js
saturday plugin list
saturday plugin remove atlas
```

- `plugin add <path>` resolves `<path>` to an absolute, symlink-free location, runs its
  `__metadata` handshake, and on success writes `{name, path, version, addedAt}` to the registry.
  It then prints `Added plugin <name> <version>`, with no path, because a path can show your home
  folder. It writes nothing on any failure: a path that isn't executable, a handshake that times out or
  answers the wrong `schemaVersion`, or a name already registered without `--force`.
- `plugin list` prints every plugin `saturday` can find — registered and on `PATH` — with its
  source (`registry` or `PATH`), version, and description. `--json` prints the same fields as
  JSON. A registry entry whose path no longer exists on disk is marked `missing`; a `PATH` plugin
  that shares a name with a registry entry is marked `shadowed`, since the registry entry always
  wins dispatch. A plugin that doesn't answer `__metadata` within the timeout is marked
  `no metadata` and still dispatches; one that answers with an unsupported `schemaVersion` is
  marked `incompatible` and still dispatches — only `plugin add` refuses those.
- `plugin remove <name>` deletes only that name's registry entry and prints
  `Removed plugin <name>`. Given a name that is not in the registry, it prints
  `plugin "<name>" is not registered`, exits 1, and writes nothing. It never touches a same-named
  `PATH` binary — remove a `PATH` plugin by deleting or renaming the binary itself.

### The registry

`saturday` keeps its registry at `~/.saturday/plugins.json`, or `$SATURDAY_HOME/plugins.json` when
`SATURDAY_HOME` is set (tests and demos use this to avoid touching a real home directory). The
file is written atomically — a temp file, then a rename — with file mode `0600` inside a directory
with mode `0700`, since every path it holds is one `saturday` will later execute. If the file
exists but isn't valid JSON, `saturday` prints its path and exits 2 rather than risk overwriting
it.

`saturday` only ever runs a plugin found in this registry or on `PATH` — never a binary from any
other directory.

### The `__metadata` handshake's limits

Every `__metadata` call `saturday` makes for itself — never a dispatched command — times out after
2 seconds and reads at most 64 KiB of the plugin's stdout, so a hung or oversized handshake can't
block `saturday` or exhaust its memory. `saturday help` and `plugin list` run these handshakes
concurrently, capped at 8 at once, so having many plugins installed costs a small constant number
of timeouts, never one timeout per plugin.

## Exit codes

| Code | When |
|---|---|
| `0` | The command completed normally. |
| `1` | A dispatched plugin exited `1`, or `plugin remove` failed, for example for a name that is not registered. |
| `2` | No plugin matches the dispatched name; `doctor` (stub); a registry write was refused (corrupt `plugins.json`, missing plugin path, failed `__metadata` validation, name already registered without `--force`). |
| `128 + N` | A dispatched plugin was killed by signal `N`. |

## Demos

Each command has a [VHS](https://github.com/charmbracelet/vhs) tape in `demo/`. `make demo`
records every tape to `demo/out/<name>.gif`.

| Command | Tape | GIF |
|---|---|---|
| `saturday help` | `demo/help.tape` | [demo/out/help.gif](demo/out/help.gif) |
| `saturday version` | `demo/version.tape` | [demo/out/version.gif](demo/out/version.gif) |
| `sat` | `demo/sat.tape` | [demo/out/sat.gif](demo/out/sat.gif) |
| `saturday plugin add` | `demo/plugin-add.tape` | [demo/out/plugin-add.gif](demo/out/plugin-add.gif) |
| `saturday plugin list` | `demo/plugin-list.tape` | [demo/out/plugin-list.gif](demo/out/plugin-list.gif) |
| `saturday plugin remove` | `demo/plugin-remove.tape` | [demo/out/plugin-remove.gif](demo/out/plugin-remove.gif) |
| `saturday doctor` | `demo/doctor.tape` | [demo/out/doctor.gif](demo/out/doctor.gif) |
| `saturday atlas init` and `scan` | `demo/atlas.tape` | [demo/out/atlas.gif](demo/out/atlas.gif) |

A person reviewed these GIFs on 2027-01-02. Record them again, and have them reviewed, whenever a
command's output changes. To record them, and for
`make demo-check`, see "Saturday CLI (VHS)" in [Recording demos](../../docs/recording-demos.md).

## Development

```sh
make test   # go test ./...
make lint   # golangci-lint run ./...
```

No test needs Node, Docker, or a network call. `.golangci.yml` enforces cyclomatic complexity
under 7 per function (`gocyclo`), along with `govet`, `errcheck`, `staticcheck`, `unused`, and
`depguard`.

See [`docs/ADR-0002-cli-plugin-architecture.md`](../../docs/ADR-0002-cli-plugin-architecture.md)
for why `saturday` is a Go dispatcher over a JSON handshake rather than a single monolithic CLI.
