# Recording demos

This page says how to record a demo of a package for its README or for a talk. It covers the
Saturday Atlas map walkthrough, a terminal recording of an Atlas review, a screenshot of the
review panel, and the demo that every new feature ships with. Write the text around the media by the rules in `docs/writing-docs.md`.

## Rules for every recording

- A recording MUST NOT show a credential. Use `ant auth login`, or export a key before you start
  the recording. Never type or print a key inside it.
- The review script deletes a recording that contains a key-shaped string (`sk-ant-…`). If you
  record another way, search the file for one before you share it.
- Record against the demo shop (`apps/ye-olde-magic-shop`) or a fixture, never against private
  code.
- Keep a GIF under about 5 MB, so a README loads quickly. Link an MP4 for the full-quality version.
- Commit only media that a README shows, under `packages/<name>/docs/`. Keep other takes outside
  the repo.

## The Atlas map walkthrough (GIF and MP4)

This records a browser walking through the map of `fixtures/tangled-suite`. It regenerates
`packages/saturday-atlas/docs/atlas-demo.gif` and `atlas-demo.mp4`.

1. Install ffmpeg and Playwright's Chromium:

   ```sh
   pnpm --filter @orieken/saturday-atlas exec playwright install chromium ffmpeg
   ```

2. Run the script:

   ```sh
   pnpm --filter @orieken/saturday-atlas demo:media
   ```

Set `CHROMIUM_PATH` to use a browser that is already installed. `scripts/record-demo.mjs` moves a
visible pointer through the map, because a headless recording shows no cursor.

## A terminal recording of an Atlas review (cast and GIF)

This records a dry run and then a real review, with the exit code and the duration at the end.

1. Install the recorder and the GIF converter:

   ```sh
   brew install asciinema agg
   ```

2. Build the package:

   ```sh
   pnpm --filter @orieken/saturday-atlas build
   ```

3. Record a review with a local model. This is free, and nothing leaves the machine:

   ```sh
   cd packages/saturday-atlas
   scripts/record-review-demo.sh ../../apps/ye-olde-magic-shop ~/atlas-demo --provider ollama --model qwen3.5:9b
   ```

   Or record a review with your Anthropic account. Sign in first, outside the recording:

   ```sh
   ant auth login
   scripts/record-review-demo.sh ../../apps/ye-olde-magic-shop ~/atlas-demo
   ```

The script writes `review.cast`, `review.gif` and `review.html` to the folder you name, and replaces
the files of an earlier take. Rename a take before you record again if you want to keep it. Play a
cast back with `asciinema play review.cast`.

The Anthropic account needs API credits. With none, the review exits 4 with "credit balance is too
low", and the report has no review panel. That take still shows how Atlas handles a provider error.

## A screenshot of the review panel

This saves the AI review panel of a report as a PNG at 2x scale, and prints the panel's text.

1. Install Playwright's Chromium, if you have not:

   ```sh
   pnpm --filter @orieken/saturday-atlas exec playwright install chromium
   ```

2. Run the script on a report that has a panel:

   ```sh
   cd packages/saturday-atlas
   node scripts/screenshot-review-panel.mjs ~/atlas-demo/review.html ~/atlas-demo/panel.png
   ```

Set `CHROMIUM_PATH` to use a browser that is already installed. If the report has no panel, the
script fails after 15 seconds.

## A demo for a new feature

Every feature that a person can run or see ships with a demo source, and its media after review.
The `document-feature` skill does this in the tech-writer stage. This section gives the tools.

| The feature is | Tool | Source | Output |
|---|---|---|---|
| A command line command | [VHS](https://github.com/charmbracelet/vhs) 2.0.1 | `<package>/demo/<command>.tape` | `demo/out/<command>.gif` |
| A UI page or flow | Playwright video | `<package>/scripts/demo-<name>.mjs` | `.mp4` and `.gif` |
| A generated report | Playwright screenshot | a script beside the report code | `.png` at 2x scale |

Install VHS on macOS:

```sh
brew install vhs
```

VHS 2 needs `ffmpeg`, which Homebrew installs with it (measured 2027-01-01: about 1 GB with its
libraries). Put the `Output` path in quotes: VHS 2 rejects an unquoted absolute path. Check a tape
without recording it:

```sh
vhs validate demo/help.tape
```

A tape MUST set a temporary home folder, for example `Env SATURDAY_HOME "/tmp/saturday-demo"`,
so a demo never reads or changes your own settings. Each package has one target that records every
demo: `make demo` in a Go module, or `pnpm run demo` in a Node package.

Commit tapes and scripts with the feature. Commit the media only after a person reviews it.

## Go CLI (VHS)

`apps/saturday-go-cli` records its demos differently than the rest of this page: every take is
disposable, and **none of them is committed**. This is a deliberate exception to "Commit only
media that a README shows" above — the Go CLI's README links to this section instead of
embedding a GIF, because `make demo-check` exists to prove the recordings still work, not to
produce media for distribution yet.

`apps/saturday-go-cli/demos/*.tape` holds one [VHS](https://github.com/charmbracelet/vhs) tape
per slice-1 command: `help.tape`, `version.tape`, `plugin-add.tape`, `plugin-list.tape`,
`plugin-remove.tape`, `doctor.tape`. Each tape types the command a human would type; none hardcode
a path or a `SATURDAY_HOME`, reading the environment the check script sets up instead.

```sh
cd apps/saturday-go-cli
make demo-check
```

`make demo-check` depends on `build`, then:

1. Checks whether `vhs` is installed. If it isn't, it prints that and exits `0` without failing —
   `vhs` is a local nicety, never a CI requirement.
2. Stages the just-built native-OS `dist/` binary and a `sat` symlink into a temporary directory
   prepended to `PATH`, and builds the module's own no-op fake-plugin fixture
   (`internal/testsupport/fakeplugin`) alongside it — the tapes never touch a real plugin or a
   real credential.
3. Runs the six tapes, in the fixed order above, against one shared temporary `SATURDAY_HOME` —
   `plugin-list.tape` and `plugin-remove.tape` depend on `plugin-add.tape` having already
   registered the fake plugin in the same run.
4. Writes every recording to a temporary directory outside the repository, so `git status` shows
   nothing new afterward.

Run it yourself to see the recordings; nothing from that run persists. Install VHS as
[A demo for a new feature](#a-demo-for-a-new-feature) shows.

## Measured on 2027-01-01

| Take | Result |
|---|---|
| Anthropic, `claude-opus-5-6` | Exit 4 in 1 s: the account had no API credits. |
| Ollama, `qwen3.5:9b`, with the Anthropic-compatible endpoint | Exit 4 in 145 s: the model answered in Markdown, not the review schema. |
| Ollama, `qwen3.5:9b`, with `--provider ollama` | Exit 0 in 103 s on an M3 Max: the panel rendered, and Atlas dropped 1 claim. |
