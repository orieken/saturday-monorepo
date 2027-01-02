# Domain Dictionary

This file is the single source of truth for the **Ubiquitous Language** in the ai-assistant-dot-files ecosystem. All agents, skills, rules, and documentation MUST use exactly these terms. Do not invent synonyms.

**Rule:** When a new concept is introduced (via a new agent, skill, or rule), it MUST be added here before merging.

---

## 1. Core Domains (Bounded Contexts)

- **Agent Orchestration**: Coordination of specialized AI agents (or personas, on lower-tier platforms) through a sequential delivery pipeline with human checkpoints. Canonical definitions live in `shared/`.
- **Craftsmanship Governance**: Enforcement of clean code, architecture, and testing standards across all AI assistants and generated code.
- **Test Automation**: Automated verification of software quality through the Saturday Framework (E2E/UI) and Sunday Framework (API).
- **Feature Delivery**: The end-to-end lifecycle of taking a feature spec through analysis, implementation, review, and deployment.
- **Documentation Knowledge Base**: Persistent, RAG-friendly documentation that serves as context for both agents and humans.

---

## 2. Entities (Identifiable Objects)

| Term | Domain | Description | Synonyms to AVOID |
|---|---|---|---|
| **Persona** | `Agent Orchestration` | A context frame that shapes an AI model's identity, tone, and focus areas. A persona has no tool access and no autonomous workflow. It is a component of an Agent. Used on Tier 2/3 platforms (Cursor, Copilot, Gemini) where native orchestration is unavailable. Canonical definitions live in `shared/agents/`. | `profile`, `role` (too generic), `character` |
| **Agent** | `Agent Orchestration` | A Persona enhanced with tool access, an autonomous process, and pipeline participation. An Agent can take actions, produce Artifacts, and hand off to the next Agent in a Pipeline. Used on Tier 1 platforms (Claude Code). Canonical definitions live in `shared/agents/`. | `bot`, `assistant`, `model` |
| **Capability Tier** | `Agent Orchestration` | Classification of an AI platform's support level. **Tier 1 (Full)**: agents, skills, rules, hooks, orchestration (Claude Code). **Tier 2 (Personas + Rules)**: persona-level context and rule files, no orchestration (Windsurf, GitHub Copilot — Copilot upgraded from Tier 3 in 2026-07 once its path-scoped `.github/instructions/*.instructions.md` support was confirmed). **Tier 3 (System Prompt)**: single instruction file only (OpenAI); Gemini/Antigravity is also Tier 3 by rules mechanism (single `AGENTS.md`, confirmed 2026-07-02 via live testing) but has real skill invocation on top, closer to Tier 1 on that one axis. **Cursor is a mixed profile, not a clean single tier** (confirmed 2026-07-06): `.cursor/agents/`/`.cursor/skills/` are genuinely Tier-1-equivalent (real subagent + skill loading, symlinked directly to `shared/`, zero drift) while `.cursor/rules/` remains Tier 2 (still fully inlined, no orchestration at that layer) — the granular `capabilities` object in `shared/platform-registry.json` is authoritative per capability; the single `tier` number is a rough label only. See `shared/platform-registry.json` for the full confirmed/unconfirmed breakdown. Defined in `shared/platform-registry.json`. | `level`, `grade` |
| **Skill** | `Agent Orchestration` | An executable, on-demand capability triggered by keywords or slash commands. Lives in `shared/skills/`. | `tool`, `command`, `action`, `plugin` |
| **Rule** | `Craftsmanship Governance` | A governance document that constrains agent behavior. Lives in `shared/rules/`. | `policy`, `guideline`, `standard` |
| **Team Type** | `Craftsmanship Governance` | Skelton & Pais's classification of a team's structural role: Stream-aligned, Platform, Enabling, or Complicated-subsystem. Registered per Bounded Context in `TEAM_TOPOLOGY.md`. | `team role` |
| **Interaction Mode** | `Craftsmanship Governance` | Skelton & Pais's classification of how two teams work together at a Bounded Context crossing: Collaboration, X-as-a-Service, or Facilitating. Registered per crossing in `TEAM_TOPOLOGY.md`; checked by `architect` and the `team-topology-check` skill. | `communication style` |
| **Agent Eval Case** | `Agent Orchestration` | A fixed input fixture plus a qualitative rubric used to check whether an agent's prompt still produces correct *reasoning* (not just the right section headings) after an edit. Lives in `tests/agents/<agent-name>/` (fixture + `expected-patterns.txt`, structural) and `eval-rubric.md` (qualitative), run via the `agent-eval` skill. Distinct from a unit test — the checker is an LLM reading the rubric, not a deterministic assertion. | `prompt test`, `golden file` (that term refers to the structural check only) |
| **Feature Spec** | `Feature Delivery` | A structured markdown document describing a work item. Lives in `features/`. | `ticket`, `story`, `issue`, `task` |
| **Pipeline** | `Feature Delivery` | The sequential chain of agents that processes a feature spec into shipped code. | `workflow`, `flow`, `process` |
| **Artifact** | `Feature Delivery` | A markdown document produced by an agent during pipeline execution. Persisted to `docs/features/<name>/`. Individual artifacts are legitimately named with a `-report.md` suffix per their content (`security-report.md`, `qa-report.md`, etc.) — that's a filename convention for a specific artifact type, not a synonym for the umbrella term "Artifact" itself. | `output`, `result` |
| **Feature Workspace** | `Feature Delivery` | The temporary working directory (`.claude/feature-workspace/`) used during pipeline execution. | `scratch`, `temp`, `staging` |
| **Context Manifest** | `Feature Delivery` | `context-engineer`'s output artifact: scope/boundaries, pinned files, global rules, KIs/ADRs, prior deliveries in the same Bounded Context, prune recommendations, and token budget. Lives at `.claude/feature-workspace/context-manifest.md`, structurally validated by `shared/contracts/context-manifest-contract.md`. | `context file`, `manifest` (too generic alone) |
| **Pipeline State** | `Feature Delivery` | The resumability checkpoint file (`.claude/feature-workspace/pipeline-state.json`) `deliver-feature` writes after every Checkpoint step — which agents completed, their artifact checksums, contract status. Read by `resume-pipeline` to continue an interrupted run. | `progress file`, `checkpoint` (too generic alone) |
| **Pipeline Trace** | `Feature Delivery` | The per-agent timing/status/iteration-count file (`pipeline-trace.json`, schema owned by the `pipeline-trace` skill) `deliver-feature` writes alongside `pipeline-state.json`. Read by `pipeline-retrospective` and `agent-scorecard` for cross-delivery trend analysis. Distinct from Pipeline State — one is for resuming a run, the other for analyzing many runs after the fact. | `log file`, `timing data` |
| **Feature Archive** | `Documentation Knowledge Base` | The permanent directory (`docs/features/<name>/`) where pipeline artifacts are persisted after delivery. | `output folder`, `results` |
| **Memory Registry** | `Documentation Knowledge Base` | The catalog of every durable memory source (KIs, ADRs, feature archive, lessons-learned, `DOMAIN_DICTIONARY.md`, `TEAM_TOPOLOGY.md`) with owner, portability, and retrieval-backend metadata. Lives at `shared/memory-registry.json`. Read by `search-ki`, `query-memory`, and `memory-engineer` before they act. | `memory index`, `knowledge catalog` |
| **Candidate Record** | `Documentation Knowledge Base` | A structured proposal (Source, Type, Evidence, Tags, Expiration condition) that a piece of captured knowledge should be promoted into a KI, ADR, rule change, living-doc update, or lesson. Produced by `promote-memory` (pipeline deliveries), `extract-lessons` (recurring cross-delivery patterns), or `documentation-manager` (ad-hoc sessions `promote-memory` never saw) — never written directly to `shared/knowledge/` without one. See `docs/runbooks/memory-engineering.md`'s Memory Contract. | `memory candidate`, `promotion candidate` |
| **Memory Sweep** | `Documentation Knowledge Base` | A periodic `memory-engineer` audit of the KI corpus for duplicates, overlaps, and expiration candidates, plus a `shared/memory-registry.json` accuracy check. Produces recommendations only — never deletes or merges a file without human approval. | `memory audit`, `KI cleanup` |
| **Blueprint Prompt** | `Test Automation` | A foundational prompt that establishes framework conventions for E2E or API test generation. | `template`, `boilerplate` |
| **Approval Gate** | `Craftsmanship Governance` | A mandatory human checkpoint before an irreversible action. Resets if the pending artifact is edited. | `confirmation`, `sign-off` |
| **Fitness Function** | `Craftsmanship Governance` | An automated, measurable check that verifies an architectural property in CI. | `lint rule`, `check`, `validation` |

---

## 3. Value Objects (Immutable Concepts)

| Term | Domain | Description | Example |
|---|---|---|---|
| **Delivery Summary** | `Feature Delivery` | The final synthesis artifact produced by the orchestrator after all agents complete. | `docs/features/<name>/delivery-summary.md` |
| **Readiness Critique** | `Feature Delivery` | The spec-writer's structured evaluation of whether a feature spec is ready for the pipeline. | Verdict: READY or NEEDS WORK |
| **Human Checkpoint** | `Feature Delivery` | A pause point in the pipeline where explicit user confirmation is required before proceeding. | After analyst, after architect RFC |
| **Cyclomatic Complexity Threshold** | `Craftsmanship Governance` | The maximum allowed cyclomatic complexity per function: 7. | `complexity < 7` |
| **Coverage Threshold** | `Craftsmanship Governance` | The minimum required unit test coverage: 85%. | `coverage >= 85%` |

---

## 4. Domain Events

| Event Name | Domain | Triggered When |
|---|---|---|
| **SpecReady** | `Feature Delivery` | The spec-writer's readiness critique verdict is READY. |
| **AnalysisComplete** | `Feature Delivery` | The analyst produces `analysis.md` and the user confirms scope. |
| **ArchitectureApproved** | `Feature Delivery` | The architect's structural decisions are confirmed by the user. |
| **CodeReviewApproved** | `Feature Delivery` | The code-reviewer's verdict is APPROVED (no more feedback loops). |
| **SecurityCleared** | `Feature Delivery` | The security-reviewer finds no Critical findings, or all Critical findings are resolved. |
| **PipelineComplete** | `Feature Delivery` | All agents have produced their artifacts and the delivery summary is written. |
| **ArtifactsPersisted** | `Documentation Knowledge Base` | All pipeline artifacts are copied from feature workspace to `docs/features/<name>/`. |
| **ShippedToFriday** | `Feature Delivery` | The Cucumber JSON summary is POSTed to the Friday dashboard after user approval. |

---

## 5. Operations / Actions

- **Deliver**: Execute the full agent pipeline for a feature spec. Do not use "build", "run", or "process" when referring to pipeline execution.
- **Scaffold**: Deploy template files into a target project directory. Do not use "copy", "install", or "bootstrap" for this operation.
- **Persist**: Copy pipeline artifacts from the feature workspace to the permanent feature archive in `docs/features/`. Do not use "save", "export", or "archive" as verbs for this operation.
- **Critique**: The spec-writer's evaluation of a feature spec against agent readiness criteria. Do not use "review" (reserved for code-reviewer) or "audit" (reserved for dependency-auditor).
- **Profile**: The performance-engineer's diagnostic analysis of a slow system. Do not use "benchmark" (which implies measurement only, not diagnosis).

---

## 6. Framework Terms

### Saturday Framework (E2E / UI Testing)

| Term | Description | Synonyms to AVOID |
|---|---|---|
| **BaseSite** | Root orchestrator for a web application under test. | `App`, `Application` |
| **BasePage** | Represents a single page within a BaseSite. | `PageObject`, `Screen`, `View` |
| **BaseElement** | A reusable UI component abstraction within a single BasePage. | `Component`, `Widget` |
| **BasePartial** | A shared UI section (header, footer, global nav) that appears across multiple BasePages. Lives in a `partials/` subdirectory; deliberately does NOT follow the `FooPage` naming convention. Fills the gap `BaseElement` doesn't cover (cross-page reuse). | `SharedComponent`, `LayoutFragment`, `PartialPage` |
| **BaseFlow** | A multi-step user journey that spans multiple pages. | `Workflow`, `Scenario`, `Journey` |
| **SiteManager** | Manages cross-application test contexts. | `AppManager`, `ContextManager` |
| **TabManager** | Manages multi-tab browser contexts within a test. | `WindowManager`, `BrowserManager` |

### Sunday Framework (API Testing)

| Term | Description | Synonyms to AVOID |
|---|---|---|
| **BaseApiClient** | Abstract base for all domain-specific API clients. | `HttpClient`, `RestClient` |
| **IHttpAdapter** | Interface hiding HTTP implementation details from test logic. | `HttpService`, `RequestHandler` |
| **api fixture** | The custom Playwright fixture providing fluent API testing. | `client`, `request` |

## 7. Product Domain: Expedition Planning (Ye Olde Magic Shop)

Terms from the reagent map (spec package `docs/specs/reagent-map-spec/`). They name things in the
demo app, not in the framework.

| Term | Description | Synonyms to AVOID |
|---|---|---|
| **Adventurer** | A shop customer who plans expeditions. Signed in to save one. | `user` (in scenarios), `player` |
| **Reagent Site** | A place on the planet where an ingredient is gathered, published by the shop with a name and a position. | `location`, `marker`, `pin` |
| **Expedition** | A saved plan drawn on the reagent map: in wave 1, a line between two points on the land, owned by an adventurer or by the shop. | `route`, `trip`, `shape`, `drawing` |
| **Seeded Expedition** | An expedition owned by the shop, shown to every adventurer. | `default route`, `sample` |
| **Aurelis** | The invented planet the reagent map shows: a perfect sphere of radius 6,000 km with one surface image. Distances on it use its radius, never Earth's. | `Earth`, `world`, `globe` (the globe is its picture) |

---

## 8. Product Domain: Saturday Atlas (Site Model Graph)

Terms from `features/saturday-atlas.md`. `@orieken/saturday-atlas` reads a Saturday suite's
TypeScript source and draws its site model as a map; these terms name the map's own domain, not the
Saturday Framework terms in section 6 that the map visualizes.

| Term | Description | Synonyms to AVOID |
|---|---|---|
| **Site Model** | The classes a Saturday suite builds on `@orieken/saturday-core` — sites, flows, pages, partials, elements and filters — that Saturday Atlas scans and graphs. | `page objects`, `test model` |
| **Layer** | One rank in the site model's hierarchy: Test, Site, Flow, Page, Partial, or Element/Filter. A higher rank is closer to the test. | `tier`, `level` (too generic) |
| **Dependency** (drawn as an **Edge**) | One class or test file that refers to another, drawn as a line on the Atlas map. | `link`, `connection`, `relationship` |
| **Verdict** | Saturday Atlas's judgement of one Dependency's direction: `good` (green), `sideways` (amber), or `wrong` (red). | `grade`, `rating`, `score` |
| **Smell** | A rule Saturday Atlas checks the graph or source text against: `wrong-direction`, `sideways`, `cycle`, `test-bypasses-model`, `raw-locator-in-page`, `assertion-in-model`, `hard-wait`, `unused-page`, or `god-page`. | `anti-pattern` (the general concept only, not a specific rule), `violation` |
| **Finding** | One reported occurrence of a Smell, carrying that rule's id, severity, file and line. | `issue`, `warning` (reserved for the `warning` Severity value only) |
| **Atlas** | The map Saturday Atlas generates for one suite: a self-contained HTML file, plus an optional JSON file with `meta`, `nodes`, `edges` and `findings`. | `graph`, `report` (too generic alone) |
| **Layer map** | The rules that assign a scanned class to a Layer: an optional `layers` list from `atlas.config.json`, then a Preset's rules, then the default test paths. First matching rule wins. | `config`, `mapping` (too generic alone) |
| **Preset** | A named Layer map Saturday Atlas ships so most teams need no configuration: `saturday`, `page-object`, `playwright-fixtures`. | `profile`, `template` |
| **Layer rule** | One entry of a Layer map: a Matcher and the Layer it assigns. | `mapping rule`, `entry` |
| **Matcher** | What a Layer rule tests a class against: `extends` (a base class name), `path` (a glob) or `name` (a class-name glob). | `pattern` (too generic alone) |
| **Unmapped node** | A class no Layer rule matches. Node kind `unmapped`; it carries no Verdict and creates no Finding. | `unknown node`, `orphan` |
| **Base class** | A class that two or more mapped classes in one Layer extend. It gets no node and no Finding; each subclass's node detail panel names it. A class only one subclass extends still gets its own node. | `superclass` (too generic alone), `parent class` |
| **Instance export** | `export default new LoginPage()` or `export const loginPage = new LoginPage()`. A Dependency on the export targets the instance's class, not the export statement. | `singleton export` |

---

## 9. Product Domain: eslint-plugin-saturday (Editor Lint Rules)

Terms from `features/eslint-plugin-saturday.md`. `@orieken/eslint-plugin-saturday` is an ESLint
flat-config plugin that reports per-file test smells line by line in the editor; it does not read
the whole suite or draw a graph, so its own **Layer** and **Preset** terms name a different thing
than Saturday Atlas's terms of the same name in section 8. Where ambiguous in prose, write "Atlas
Layer" or "lint Layer" to say which one.

| Term | Description | Synonyms to AVOID |
|---|---|---|
| **Layer** (lint) | Where one file sits for this plugin's rules: `test` (spec or step file), `model` (site, page, element, flow, partial) or `other` (matches no glob; layer rules skip it). Set per project by Layer globs, not inferred from a base class like Atlas's Layer. Distinct from Atlas's six-rank Layer (section 8). | `tier`, `level` (too generic), `Atlas Layer` (unless that's what is meant) |
| **Layer globs** | The `settings.saturday.layers` config mapping file-path globs to a lint Layer (`test`, `model`, `ignore`). | `layer map` (reserved for Atlas, section 8), `config` (too generic alone) |
| **Preset** (lint) | A named ESLint flat-config export this plugin ships — `recommended`, `page-object`, `cypress`, `webdriverio` — each setting default Layer globs and turning on every `saturday/*` rule. Distinct from Atlas's three Presets (`saturday`, `page-object`, `playwright-fixtures`, section 8); `page-object` is a name both tools use but each defines its own glob set. | `profile`, `template`, `Atlas Preset` (unless that's what is meant) |
| **Driver call** | A call whose receiver is `page`, `this.page`, `cy` or `browser`, or a bare `$`/`$$` call — the rule vocabulary `test-bypasses-model` and `assertion-in-model` match against. A call on `this.locator` or another element's locator is not a driver call. | `raw call`, `browser call` |
| **Suppression** | One entry in ESLint's `eslint-suppressions.json` (bulk suppressions, ESLint 9.24+) recording a violation that existed before a `saturday/*` rule was turned on, so lint passes today and fails only on new violations. | `baseline`, `ignore list`, `exemption` |

## 10. Product Domain: Saturday CLI (Plugin Runtime)

Terms from slice 1 of `features/saturday-cli.md`. `saturday` (and its alias `sat`) is a Go
dispatcher; these terms name its own domain, not a specific plugin's.

| Term | Description | Synonyms to AVOID |
|---|---|---|
| **Plugin** | An executable named `saturday-<name>` that answers the `__metadata` handshake and that `saturday <name>` can dispatch to. | `extension`, `addon`, `subcommand` (a built-in is a subcommand; a Plugin is not) |
| **Built-in command** | One of `saturday`'s own four commands — `help`, `version`, `plugin`, `doctor` — which a Plugin can never shadow. | `core command`, `native command` |
| **Dispatch** | Running a Plugin in place of an unrecognized subcommand: stdio connected straight through, exit code (or `128 + signal`) mirrored back. | `delegate`, `forward`, `proxy` |
| **Registry** | The persisted store of registered Plugins, `~/.saturday/plugins.json` (or `$SATURDAY_HOME/plugins.json`), written atomically with file mode `0600` in a directory with mode `0700`. | `config file`, `manifest` (too generic alone) |
| **`__metadata` handshake** | The `<path> __metadata` call a Plugin answers with one JSON object (`schemaVersion`, `name`, `version`, `description`, optional `checks`) on stdout, which `saturday plugin add`, `plugin list`, and `help` use to register and describe it. Bounded to a 2-second timeout and a 64 KiB stdout cap — limits that apply only to this call, never to a Dispatched command. | `health check`, `ping` |
| **Plugin status** | `saturday`'s classification of one Plugin in `plugin list`/`help`: `missing` (registry path no longer exists), `shadowed` (a `PATH` plugin shares a name with a registry entry), `no metadata` (didn't answer the handshake in time — still dispatches), `incompatible` (answered with an unsupported `schemaVersion` — still dispatches, but `plugin add` refuses it). | `state`, `health` |

---

*When designing a new agent, skill, or rule: if a new business concept is introduced, add it to this dictionary before merging.*
