import { RulesDocument, RulesPack } from '../domain/review';

const ACCEPTED_EXTENSIONS = ['.md', '.markdown', '.txt'];

/** A --rules path cli.ts already read, before it is folded into the rules pack. */
export interface LoadedRulesFile {
  path: string;
  text: string;
}

const SITE_CENTRIC_RULES: RulesDocument = {
  id: 'saturday-site-centric-rules',
  source: 'default',
  body: `# Saturday Site-Centric rules

Saturday's Site-Centric pattern places every class in one of six ranked layers, left to right:
Test, Site, Flow, Page, Partial, Element (Filter shares Element's rank).

- A dependency MUST point from a higher-ranked layer to a lower-ranked one (e.g. a flow may use a
  page; a page must not use a flow).
- A page depending on another page is a sideways dependency: move the hand-off into a flow instead.
- A test MUST reach the site model only through a Site, Flow or Page — never through a raw
  Playwright locator or \`getBy*\` call.
- Model code (sites, flows, pages, partials) MUST NOT import \`expect\` or an assertion library.
- Model code MUST NOT use a fixed wait (\`waitForTimeout\`, \`setTimeout\`) — wait for the condition.
- A page SHOULD register its elements rather than building locators inline.`,
};

const ATLAS_LAYERS_AND_SMELLS: RulesDocument = {
  id: 'atlas-layers-and-smells',
  source: 'default',
  body: `# Atlas layers and smells

| Layer | Rank |
|---|---:|
| test | 6 |
| site | 5 |
| flow | 4 |
| page | 3 |
| partial | 2 |
| element / filter | 1 |

| Rule | Severity | Meaning |
|---|---|---|
| wrong-direction | error | A lower layer depends on a higher one. |
| cycle | error | Model classes that depend on each other in a loop. |
| test-bypasses-model | error | A test uses \`page\`, \`locator(\`, or \`getBy*(\` itself. |
| sideways | warning | A page depends on another page. |
| raw-locator-in-page | warning | A page or partial builds locators inline instead of registering elements. |
| assertion-in-model | warning | Model code imports \`expect\` or \`assert\`. |
| hard-wait | warning | \`waitForTimeout(\` or \`setTimeout(\`. |
| god-page | warning | A page over 20 public members or 200 lines. |
| unused-page | info | A registered page that no test or flow reaches. |
| unmapped-classes | info | One or more classes matched no layer rule. |`,
};

export const DEFAULT_RULES_PACK: RulesPack = [SITE_CENTRIC_RULES, ATLAS_LAYERS_AND_SMELLS];

/** The first Markdown heading's text, trimmed of leading '#' marks and whitespace. */
function headingRuleId(text: string): string | undefined {
  const match = /^#+\s+(.+)$/m.exec(text);
  return match ? slugify(match[1]) : undefined;
}

function slugify(text: string): string {
  return text.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

function basenameWithoutExtension(path: string): string {
  const name = path.split('/').pop() ?? path;
  const dot = name.lastIndexOf('.');
  return dot > 0 ? name.slice(0, dot) : name;
}

function isAcceptedExtension(path: string): boolean {
  const lower = path.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((extension) => lower.endsWith(extension));
}

export interface BuiltRulesPack {
  rulesPack: RulesPack;
  warnings: string[];
}

/** Folds the shipped default rules pack together with every --rules document cli.ts read. */
export function buildRulesPack(userFiles: LoadedRulesFile[]): BuiltRulesPack {
  const warnings: string[] = [];
  const userDocuments = userFiles.flatMap((file) => {
    if (!isAcceptedExtension(file.path)) {
      warnings.push(`Skipping '${file.path}': --rules accepts only Markdown or text files.`);
      return [];
    }
    const id = headingRuleId(file.text) ?? basenameWithoutExtension(file.path);
    return [{ id, source: file.path, body: file.text }];
  });
  return { rulesPack: [...DEFAULT_RULES_PACK, ...userDocuments], warnings };
}
