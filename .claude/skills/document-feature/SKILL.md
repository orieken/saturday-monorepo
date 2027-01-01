---
name: document-feature
description: Writes the documentation and a recorded demo for a feature that changes a package or app — the README and docs pages in the repo's style, a demo script or tape, and the media after a person reviews it. Runs as part of every feature delivery, in the tech-writer stage.
triggers:
  keywords: [document the feature, feature docs, add a demo, record the feature, docs and demo, tech-writer]
  intentPatterns: ["document * and record a demo", "write the docs for *", "add a demo for *", "wire up the documentation for *"]
standalone: true
---

## When To Use
Use this skill for every feature that changes what a person can run, see or configure in a package
or an app: a command, an option, a page, a report, an exit code. The tech-writer stage of
`deliver-feature` (and of a loom factory order) runs it. A person can also run it on a shipped
feature that has no docs or demo yet.

Do NOT use it for an internal refactor, a test-only change or a CI-only change: those need no demo.
Say so in the docs report and stop. Do NOT use it to record an Atlas review with a live provider:
use `record-demo`, which checks the provider and the credits first.

## Context To Load First
1. `docs/writing-docs.md`: where each document lives and the style rules. It is the style source.
   If this skill and that page disagree, the page wins.
2. `docs/recording-demos.md`: the recording tools, the rules for every recording, and the
   "A demo for a new feature" section.
3. The feature spec (`features/<name>.md`), its "Documentation and demo" section if it has one,
   and the implementation notes in `.claude/feature-workspace/<name>/`.
4. The README of every package or app the feature changed.
If `docs/writing-docs.md` or `docs/recording-demos.md` does not exist, stop and tell the user.

## Process
1. **List what a person can now do.** From the spec and the diff, list each new or changed command,
   option, exit code, page or output. This list drives steps 2 and 3. If it is empty, stop (see
   When To Use).
2. **Write the docs.**
   - Update `packages/<name>/README.md` or `apps/<name>/README.md`: what it does, how to run it (a
     copyable code block), options, exit codes, and what it sends over a network.
   - Add or update a `docs/<topic>.md` page only for how to work in the repo (setup, factory,
     recording).
   - Record a decision and its reason in the spec's Decisions section or an ADR, not in a README.
   - Run `loom docs check <each changed .md file>`. Fix every long sentence and vocabulary
     finding, or leave a `docstyle-ignore` comment with the reason.
3. **Write the demo source.** Choose one medium per item from step 1:

   | The feature is | Demo source | Output |
   |---|---|---|
   | A command line command | a VHS tape `<package>/demo/<command>.tape` | `demo/out/<command>.gif` |
   | A UI page or flow | a Playwright script `<package>/scripts/demo-<name>.mjs` that records video | `.mp4` and a `.gif` |
   | A generated report | a Playwright screenshot script | a `.png` at 2x scale |

   - Add one target that records every demo of the package: `make demo` in a Go module, or a
     `demo` script in `package.json`. Given a missing tool, it exits 2 and prints the install
     command from `docs/recording-demos.md`.
   - A tape or script uses the demo shop (`apps/ye-olde-magic-shop`) or a fixture, a temporary home
     folder, and no credential. It types no key and no token.
4. **Record, when the tools are installed.** Run the demo target. If a tool is missing, do not
   install it. Write "demo pending: <tool> missing" in the docs report, with the command a person
   runs to record it.
5. **Check every recording.** Search each output for a key-shaped string (`sk-ant-`, `ghp_`,
   `Bearer `). Delete any file that has one. Keep a GIF under about 5 MB. Watch the GIF frames, or
   read the tape's output, to confirm it shows the feature working, not an error.
6. **Stop for review before media goes in the repo.** Demo sources (tapes, scripts, targets) are
   committed with the feature. GIF, MP4 and PNG files are committed only after a person has looked
   at them. Put them under `<package>/docs/` and show them in the README.
7. **Report.** In the docs report (`docs-report.md`), add a "Documentation and demo" section.

## Output Format
`docs-report.md` gets this section:

```markdown
## Documentation and demo
| Item | Docs | Demo source | Media |
|---|---|---|---|
| `saturday plugin add` | apps/saturday-go-cli/README.md#plugin-add | demo/plugin-add.tape | pending review: demo/out/plugin-add.gif |

- loom docs check: <N findings fixed, N ignored with reason>
- Demo pending: <none, or the tool that is missing and the command to record>
```

## Guardrails
- Never type, print or record a credential. Delete a recording that contains one.
- Record only the demo shop or a fixture, never private code.
- Never install a tool without the user's yes.
- Never commit GIF, MP4 or PNG media before a person has reviewed it.
- Follow the style in `docs/writing-docs.md` (STE base plus its Google-derived list), and no
  other guide.

## Standalone Mode
The skill needs no MCP server. Without `loom`, check the rules in `docs/writing-docs.md` by hand
and say that the check did not run. Without VHS or Playwright's Chromium, write the demo source
and mark the demo pending (step 4).
