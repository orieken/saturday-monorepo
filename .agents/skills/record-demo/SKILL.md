---
name: record-demo
description: Records demo media for a package in this repo (a terminal recording and GIF of saturday-atlas review, the Atlas map video, or a screenshot of the AI review panel) safely, with no credential in the output.
triggers:
  keywords: [record a demo, demo gif, terminal recording, asciinema, screenshot the review panel, demo media]
  intentPatterns: ["record a demo of *", "make a GIF of *", "record the * run", "screenshot the review panel", "regenerate the demo media"]
standalone: true
---

## When To Use
Use this skill when the user asks to record, re-record or regenerate demo media: a terminal recording,
a GIF or MP4, or a screenshot of a generated report.

Do NOT use it to write the text around the media. For that, follow `docs/writing-docs.md`.

## Context To Load First
1. `docs/recording-demos.md`. It is the source of truth for commands. If this skill and that page
   disagree, the page wins: tell the user about the difference.
2. The README of the package to record, for example `packages/saturday-atlas/README.md`.
3. If `docs/recording-demos.md` does not exist, stop and tell the user. Do not rebuild the commands
   from memory.

## Process
1. **Choose the media.** Ask which of these the user wants, if the request does not say:
   - a terminal recording and GIF of a review (`scripts/record-review-demo.sh`)
   - the Atlas map video and GIF (`pnpm demo:media`)
   - a screenshot of the review panel (`scripts/screenshot-review-panel.mjs`)
2. **Check the tools.** Run `command -v asciinema agg` for a terminal recording. Run
   `pnpm --filter @orieken/saturday-atlas exec playwright --version` for a video or a screenshot.
   If a tool is missing, show the install command from `docs/recording-demos.md`. Install it only
   after the user says yes.
3. **Use a clean worktree of `main`.** Do not record in the user's own checkout. An untracked
   package there can stop `pnpm install --frozen-lockfile`. Create a detached worktree, install
   the package with its dependencies, then build it.
4. **Check the provider before you record a review.**
   - Anthropic: run `ant auth status` and read all of its output. If no row is `(active)`, ask the
     user to run `ant auth login` in their own terminal. A sign-in does not prove API credits: the
     first real call shows that.
   - Ollama: check that `http://localhost:11434/api/version` answers and that `ollama list` shows
     the model. Use `--provider ollama`. Never point `ANTHROPIC_BASE_URL` at Ollama: its
     Anthropic-compatible endpoint ignores the review schema.
5. **Keep earlier takes.** The scripts overwrite their output files. If the target folder already
   holds a take, ask whether to keep it, and rename it before you record (for example
   `no-credits-review.cast`).
6. **Record.** Run the command from `docs/recording-demos.md`, with a local, free provider first
   when the user has no API credits.
7. **Check the result.** Read the recording, not only the exit code:
   - the exit code and the duration on the last line
   - `Dropped N claim(s)`, if shown
   - for exit 4, the reason that Atlas printed
8. **Take the panel screenshot**, if the review succeeded and the user wants one.
9. **Report** the exit code, the duration, the provider and model, whether the panel rendered, the
   dropped-claim count, and the full path of every file. Send the GIF and the PNG to the user.
10. **Update the measured runs.** If the run used a new provider, model or machine, offer to add a
    row to the "Measured" table in `docs/recording-demos.md`.

## Output Format
Files go to the target folder that the user names, outside the repo unless a README shows them:

| File | Made by |
|---|---|
| `review.cast`, `review.gif`, `review.html` | `scripts/record-review-demo.sh` |
| `panel.png` | `scripts/screenshot-review-panel.mjs` |
| `packages/saturday-atlas/docs/atlas-demo.mp4`, `atlas-demo.gif` | `pnpm demo:media` |

## Guardrails
- Never type, print, copy or ask for a key, a token or a login code. The user signs in in their own
  terminal.
- Never run `ant auth login` for the user.
- A recording that contains a key-shaped string (`sk-ant-`) MUST be deleted, with its GIF. The
  review script does this; check it yourself for any other recording before you share it.
- Record only the demo shop (`apps/ye-olde-magic-shop`) or a fixture, never private code.
- A real review against the Anthropic API spends the user's credits. Run it only after the user
  asks for it.
- Commit media only when a README shows it, under `packages/<name>/docs/`, and only after the user
  approves the commit.

## Standalone Mode
The skill needs no MCP server. Without asciinema or agg, fall back to `script -q <file>` for a plain
terminal log, and say that there is no GIF. Without Playwright's Chromium, tell the user to take the
screenshot by hand at 2x scale, as `docs/recording-demos.md` describes.
