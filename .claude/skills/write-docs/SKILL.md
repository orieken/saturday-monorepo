---
name: write-docs
description: Writes or revises documentation in this repo (a README, a guide in docs/, an ADR) by the repo's own rules in docs/writing-docs.md, and checks it with loom docs check before it is committed.
triggers:
  keywords: [write docs, update the docs, document this, readme, docs page]
  intentPatterns: ["update our docs with *", "document how to *", "write a README for *", "add a docs page for *"]
standalone: true
---

## When To Use
Use this skill when the user asks to write or change documentation by hand: a package or app README,
a guide in `docs/`, or a section of either.

Do NOT use it for:
- an architecture decision: use the `adr` skill.
- a feature spec: use the `spec-writer` skill or `/new-feature`.
- the record of a delivered feature in `docs/features/<name>/`: the pipeline writes it, and it is
  append-only.

## Context To Load First
1. `docs/writing-docs.md`. It is the source of truth for style, placement and content. This skill
   does not repeat its rules: read them every time.
2. `.claude/rules/writing-style.md`, the Simplified Technical English rule behind it.
3. `DOMAIN_DICTIONARY.md`, for the exact domain terms.
4. The document to change, and one nearby document of the same kind, for its shape.
5. If `docs/writing-docs.md` does not exist, use `.claude/rules/writing-style.md` alone and tell the
   user.

## Process
1. **Place it.** Find the right file from the table in `docs/writing-docs.md`. Prefer a change to an
   existing page over a new page. If a new page is needed, link it from `README.md`.
2. **Gather facts.** Read the code, scripts and output that the text describes. Run each command
   that you will document. Do not write a claim that no one has checked; mark it "not yet verified".
3. **Draft.** Follow the rules in `docs/writing-docs.md`, including its content rules: what a command
   sends over a network, measured numbers or "pending", placeholder secrets.
4. **Check the style.** Run `loom docs check <changed files>`. Fix each real finding. It is a report,
   not a gate; check active voice, noun clusters and one term for one thing yourself.
5. **Check the content.** Do the pre-merge checks in `docs/writing-docs.md`: run each new command from
   a clean worktree of `main`, and open each new link and path.
6. **Report.** List the changed files, what each change says, and what you ran to test it. Ask before
   you commit or open a pull request.

## Output Format
Markdown files at the places `docs/writing-docs.md` names, with:
- commands in fenced code blocks that run as they are
- options and exit codes in tables
- links as relative paths that resolve from the file

## Guardrails
- Never put a real key, token, password or email address in a document or an example.
- Do not edit `docs/features/<name>/` by hand.
- Do not commit or open a pull request without the user's approval.
- If `loom docs check` is missing, say so; do not claim the check passed.

## Standalone Mode
The skill needs no MCP server. Without `loom`, check sentence length and the rules in
`docs/writing-docs.md` by reading, and say in the report that the automated check did not run.
