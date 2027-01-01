---
name: record-demo
description: Records demo media of a Saturday package (a terminal GIF of a Saturday Atlas review, the browser walkthrough of the map, a screenshot of the review panel) without exposing a credential.
triggers:
  keywords: ["record a demo", "demo video", "make a gif", "record the review", "screenshot the review panel", "demo media"]
  intentPatterns: ["record the live run", "make a demo of atlas", "record a gif for the readme"]
standalone: true   # must work without MCP/external systems
---

## When To Use
Use this skill when a person asks for demo media of a package: a GIF or video for a README or a
talk, or a screenshot of the Atlas review panel.
Do NOT use when the person asks for test evidence from a UI suite run, or for a recording of
private code.

## Context To Load First
1. `docs/recording-demos.md` — the commands. This skill gives the order and the rules; that page
   is the one source of truth for the commands.
2. `packages/saturday-atlas/README.md` — the `review` options, "What leaves the machine", exit
   codes.
3. `docs/writing-docs.md` — for any text written around the media.

## Process
1. Prepare a clean build.
   - What to do: work from a clean worktree of main when the person's checkout has local
     changes (an untracked package there can break `pnpm install`). Build with
     `pnpm --filter @orieken/saturday-atlas build`.
   - What to check: the build passes.
2. Check the provider.
   - Anthropic: `ant auth status` shows an active credential. The person signs in themselves with
     `ant auth login`, outside the recording. An account with no API credits fails with "credit
     balance is too low" and exit 4; nothing is billed.
   - Local: Ollama answers at `http://localhost:11434` and has the model. Use
     `--provider ollama --model <name>`. Do not point the Anthropic provider at Ollama's
     `/v1/messages`: it ignores the review schema, and the panel never renders.
   - When to pause: installing a tool (asciinema, agg, ant, Chromium) needs the person's yes.
     A live Anthropic review is a billed call: run it only when the person asked for that run.
3. Dry run: `saturday-atlas review <dir> --dry-run [flags]`. Check the counts and the token
   estimate, and that the source file count is 0 unless the person asked for `--include-source`.
4. Keep earlier takes: rename `review.*` in the folder you record to before recording again, when the
   person may want the old take.
5. Record with the commands in `docs/recording-demos.md`:
   - terminal GIF of a review: `scripts/record-review-demo.sh`;
   - map walkthrough (GIF and MP4): `pnpm --filter @orieken/saturday-atlas demo:media`;
   - panel screenshot: `scripts/screenshot-review-panel.mjs`.
6. Check the result: the exit code, the duration, whether the panel rendered (or the exact error),
   and any "Dropped N claim(s)" line.
7. Report to the person, in the format below.

## Output Format
A short report: exit code and duration; whether the panel rendered or the exact error; dropped
claims and input tokens; the cost, or "free" for a local model; any slip in the model's own review,
stated plainly; and the path of every file written.

## Guardrails
- Never type, print, paste, log or handle a credential. A recording MUST NOT contain one.
- Delete a cast, log or GIF that contains a key-shaped string (`sk-ant-`).
  `record-review-demo.sh` does this; check by hand for any other recording.
- Record only the demo shop (`apps/ye-olde-magic-shop`) or a fixture, never private code.
- Commit media only when a README shows it, under `packages/<name>/docs/`, and keep a GIF under
  about 5 MB. Keep other takes outside the repo.
- A commit or a push follows `.claude/rules/approval-gates.md`.

## Standalone Mode
Needs no MCP server. With no recorder installed, run the same commands under
`script -q <file>` to get a plain terminal log, and say that no GIF was made.
