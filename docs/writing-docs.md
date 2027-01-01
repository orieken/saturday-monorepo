# How we write documentation

This page says where documentation lives in this repo and how to write it. The base rule is
`.claude/rules/writing-style.md`: Simplified Technical English (ASD-STE100). For what that rule does
not cover (headings, steps, code, links), this page adds a short list taken from the
[Google developer documentation style guide](https://developers.google.com/style). This page is the
one guide to follow. When the two disagree, the STE rule wins.

Decisions: D-33 (2026-11) chose STE as the only rule. On 2027-01-01 Oscar chose a mix: STE stays
the base, plus the Google-derived list under "Headings, steps, code and links".

## Where each kind of document lives

| Document | Place | Notes |
|---|---|---|
| How to use a package | `packages/<name>/README.md` | Options, exit codes, examples, and what the package sends over a network. |
| How to work in the repo | `docs/<topic>.md` | Setup, the factory, recording demos, this page. |
| A decision and its reasons | `docs/ADR-<nnnn>-<topic>.md` or the spec's Decisions section | Write the reason with the decision. Record a later change as a new dated line; do not rewrite the old one. |
| A feature spec | `features/<name>.md` | Written before the code. The delivery pipeline reads it. |
| A delivered feature | `docs/features/<name>/` | The pipeline writes it. It is append-only: do not edit it by hand. |
| Demo media | `packages/<name>/docs/` | GIF and MP4 files that a README shows. See `docs/recording-demos.md`. |

## Every feature ships with docs and a demo

A feature that changes what a person can run, see or configure MUST update its README and add a
demo source (a VHS tape or a Playwright script). The tech-writer stage does this with the
`document-feature` skill. Media goes in the repo only after a person reviews it.

## Writing rules

- Keep procedural steps under 20 words and descriptive sentences under 25 words.
- Keep a paragraph to 3 or 4 sentences.
- Use active voice and imperative verbs: "Run the script", not "The script should be run".
- Use `MUST`, `SHOULD` and `MAY` only for requirements, and use them for every requirement.
<!-- docstyle-ignore: plain-vocabulary -->
- Use plain words: "use", not "utilize"; "before", not "prior to".
- Use one term for one thing, in every document. Take domain terms from `DOMAIN_DICTIONARY.md`.
- Write no more than 3 nouns in a row.
- Give a command as a code block that a reader can copy and run as it is.
- State a measured number with what was measured and where: "103 s for the demo shop on an M3
  Max", not "fast".
- Say when something is not yet verified. Do not write a claim that no one has checked.

- Say what a command sends over a network, to whom, and what it never sends.
- Write a number that no one has measured yet as **pending**, and say who must measure it.
- Use placeholders for secrets, for example `ANTHROPIC_API_KEY=sk-ant-...`. Never put a real key,
  token or password in a document, an example or a recording.
- In code, a comment that states a condition the code depends on MUST name what holds it:
  `PRECONDITION:`, then `ENFORCED-BY:` with a test, a script, or `judgment-only` and a reason.

Software terms such as `payload` or `idempotent`, and the terms in `DOMAIN_DICTIONARY.md`, keep
their own meaning. Do not replace them with plainer words.

## Headings, steps, code and links

These rules come from the Google developer documentation style guide. The STE rules above win any
conflict.

- Write headings in sentence case. Start a task heading with a verb: "Record a demo", not
  "Demo recording".
- Write to the reader as "you", in the present tense.
- Use a numbered list for steps that happen in order, and a bulleted list for the rest. Put one
  action in each step.
- Introduce a list or a table with a full sentence.
- Put commands, file names, paths, options, environment variables and code in code font.
- Write a placeholder in a code block as `<UPPER_SNAKE_CASE>` and say what to put in it.
- Write link text that says where the link goes. Never write "click here" or "this link".
- Use the serial comma: "tapes, scripts, and targets".
- Do not write "simply", "just", "easy" or "please".

## Diagrams

Add a Mermaid diagram when a relationship, a sequence or a state change is easier to see than to
read. Put a title and a one-paragraph explanation next to each diagram, so the point is clear
without the picture. Keep simple facts and linear steps in prose.

## Check a document before you commit it

Run the style check from the loom framework on the files you changed:

```sh
loom docs check docs/writing-docs.md packages/saturday-atlas/README.md
```

It reports long sentences, plain-vocabulary candidates, modal conflicts, an estimate of passive
voice, and synonyms that `DOMAIN_DICTIONARY.md` lists to avoid. It is a report, not a gate. A
person still checks active voice, noun clusters and one term for one thing, which the command does
not check.

Before you merge, also do these checks by hand:

- Run each command that you added, from a clean worktree of `main`.
- Open each link and each file path that you added.
- Add a delivered feature to `docs/features/README.md`.

## Documentation that agents write

The `tech-writer` stage of the delivery pipeline writes to these same rules. Read its README
changes at the ship gate: on 2027-01-01 it left out a note that the design gate had asked for. A
human adds what it misses on the pull request, before merge.
