#!/usr/bin/env node
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { Atlas, Severity } from './domain/model';
import { ReviewProvider, ReviewSourceFile, RulesPack } from './domain/review';
import { ConfigError } from './config/matchers';
import { writeStarterConfig } from './config/init';
import { PRESET_NAMES } from './config/presets';
import { renderAtlasPage } from './report/render';
import { scanDirectory } from './scan/scanner';
import { AnthropicReviewProvider, DEFAULT_MODEL, NO_CREDENTIAL_HINT } from './providers/anthropic-review-provider';
import { DEFAULT_OLLAMA_HOST, OllamaReviewProvider } from './providers/ollama-review-provider';
import { BuiltRulesPack, buildRulesPack, LoadedRulesFile } from './review/rules-pack';
import { buildReviewInput, selectSourceFilePaths } from './review/build-input';
import { redact } from './review/redact';
import { applyTokenBudget, DEFAULT_MAX_INPUT_TOKENS, TokenBudgetOk } from './review/token-budget';
import { runReview, RunReviewResult } from './review/run-review';

const USAGE = 'Usage: saturday-atlas scan <dir> [--out atlas.html] [--json atlas.json] [--fail-on error|warning] [--preset name]\n' +
  '       saturday-atlas init <dir>\n' +
  '       saturday-atlas review <dir> [--out atlas.html] [--rules path]... [--include-source] [--dry-run] [--max-input-tokens n] [--provider anthropic|ollama] [--model name]';
const METADATA_DESCRIPTION = "Maps a Saturday suite's site model (sites, flows, pages, elements, tests) and flags dependencies that point the wrong way.";
const FAILING: Record<string, Severity[]> = { error: ['error'], warning: ['error', 'warning'] };

function write(path: string, content: string): void {
  mkdirSync(dirname(resolve(path)), { recursive: true });
  writeFileSync(path, content);
}

function isDirectory(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}

/**
 * Answers the saturday CLI's plugin handshake: a saturday plugin is any
 * executable that prints exactly this JSON shape for `<plugin> __metadata`.
 * version is read from package.json so it never drifts from what's published.
 */
export function printMetadata(): number {
  const packageJsonPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json');
  const { version } = JSON.parse(readFileSync(packageJsonPath, 'utf8')) as { version: string };
  process.stdout.write(
    `${JSON.stringify({ schemaVersion: 1, name: 'atlas', version, description: METADATA_DESCRIPTION })}\n`,
  );
  return 0;
}

export function main(argv: string[]): number | Promise<number> {
  if (argv[0] === '__metadata') return printMetadata();
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      out: { type: 'string', default: 'atlas.html' },
      json: { type: 'string' },
      'fail-on': { type: 'string' },
      preset: { type: 'string' },
      rules: { type: 'string', multiple: true },
      'include-source': { type: 'boolean' },
      'dry-run': { type: 'boolean' },
      'max-input-tokens': { type: 'string' },
      model: { type: 'string' },
      provider: { type: 'string' },
    },
  });
  const [command, directory] = positionals;
  if (command === 'init') return runInit(directory);
  if (command === 'review') {
    const provider = selectReviewProvider(values, process.env.OLLAMA_HOST);
    if (typeof provider === 'string') {
      console.error(`${USAGE}\n${provider}`);
      return 2;
    }
    return runReviewCommand(directory, values, provider);
  }
  if (command !== 'scan') {
    console.error(USAGE);
    return 2;
  }
  return runScan(directory, values);
}

interface ScanFlags {
  out: string;
  json?: string;
  'fail-on'?: string;
  preset?: string;
}

function runScan(directory: string | undefined, values: ScanFlags): number {
  if (!directory || !isDirectory(directory)) {
    console.error(`${USAGE}\n'${directory}' is not a directory.`);
    return 2;
  }
  const failOn = values['fail-on'];
  if (failOn !== undefined && !(failOn in FAILING)) {
    console.error(`${USAGE}\n--fail-on must be 'error' or 'warning', not '${failOn}'.`);
    return 2;
  }
  if (values.preset !== undefined && !(PRESET_NAMES as string[]).includes(values.preset)) {
    console.error(`${USAGE}\n--preset must be one of ${PRESET_NAMES.join(', ')}, not '${values.preset}'.`);
    return 2;
  }
  let atlas;
  try {
    atlas = scanDirectory(directory, { presetOverride: values.preset });
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    console.error(error.message);
    return 2;
  }
  write(values.out!, renderAtlasPage(atlas));
  if (values.json) write(values.json, JSON.stringify(atlas, null, 2));
  const wrong = atlas.edges.filter((edge) => edge.verdict === 'wrong').length;
  console.log(`preset: ${atlas.meta.preset} (${atlas.meta.presetReason})`);
  console.log(`${atlas.nodes.length} nodes, ${atlas.edges.length} dependencies (${wrong} pointing back up), ${atlas.findings.length} findings → ${values.out}`);
  const failing = FAILING[failOn ?? ''] ?? [];
  return atlas.findings.some((finding) => failing.includes(finding.severity)) ? 1 : 0;
}

function runInit(directory: string | undefined): number {
  if (!directory || !isDirectory(directory)) {
    console.error(`${USAGE}\n'${directory}' is not a directory.`);
    return 2;
  }
  try {
    writeStarterConfig(directory);
  } catch (error) {
    if (!(error instanceof ConfigError)) throw error;
    console.error(error.message);
    return 2;
  }
  console.log(`Wrote atlas.config.json in '${directory}'.`);
  return 0;
}

interface ReviewFlags {
  out: string;
  rules?: string[];
  'include-source'?: boolean;
  'dry-run'?: boolean;
  'max-input-tokens'?: string;
  model?: string;
  provider?: string;
}

/**
 * Chooses the review provider from --provider. Returns a usage error message instead of a provider
 * when the flags cannot name one. A local model has no sensible default, so ollama requires --model.
 */
export function selectReviewProvider(values: ReviewFlags, ollamaHost: string | undefined): ReviewProvider | string {
  const providerName = values.provider ?? 'anthropic';
  if (providerName === 'anthropic') return new AnthropicReviewProvider(values.model ?? DEFAULT_MODEL);
  if (providerName !== 'ollama') return `--provider must be anthropic or ollama, not '${providerName}'.`;
  if (!values.model) return '--provider ollama needs --model, for example --model qwen3.5:9b.';
  return new OllamaReviewProvider(values.model, ollamaHost || DEFAULT_OLLAMA_HOST);
}

function parseMaxInputTokens(raw: string | undefined): number | undefined {
  if (raw === undefined) return DEFAULT_MAX_INPUT_TOKENS;
  const value = Number(raw);
  return Number.isInteger(value) && value > 0 ? value : undefined;
}

function loadRulesPack(paths: string[]): BuiltRulesPack | number {
  try {
    const files: LoadedRulesFile[] = paths.map((path) => ({ path, text: readFileSync(path, 'utf8') }));
    return buildRulesPack(files);
  } catch (error) {
    console.error(`${USAGE}\n${error instanceof Error ? error.message : 'Could not read a --rules file.'}`);
    return 2;
  }
}

function readIncludedSourceFiles(directory: string, atlas: Atlas): { sourceFiles: ReviewSourceFile[]; redactedCount: number } {
  let redactedCount = 0;
  const sourceFiles = selectSourceFilePaths(atlas).map((path) => {
    const { text, count } = redact(readFileSync(join(directory, path), 'utf8'));
    redactedCount += count;
    return { path, text };
  });
  return { sourceFiles, redactedCount };
}

function printPreSendSummary(budget: TokenBudgetOk, rulesPack: RulesPack, sourceFiles: ReviewSourceFile[], redactedCount: number): void {
  console.log(
    `${budget.input.atlas.nodes.length} nodes, ${budget.input.atlas.edges.length} dependencies, ` +
      `${budget.input.atlas.findings.length} findings, ${rulesPack.length} rules documents, ${sourceFiles.length} source files.`,
  );
  if (sourceFiles.length) console.log(`Source files: ${sourceFiles.map((file) => file.path).join(', ')}`);
  if (redactedCount) console.log(`Redacted ${redactedCount} token- or key-shaped string(s) from source.`);
  console.log(`Review input: ~${budget.tokenCount} tokens.`);
}

interface ReviewSetup {
  atlas: Atlas;
  rulesPack: RulesPack;
  sourceFiles: ReviewSourceFile[];
  redactedCount: number;
  maxInputTokens: number;
  dryRun: boolean;
}

async function prepareReview(directory: string | undefined, values: ReviewFlags, provider: ReviewProvider): Promise<ReviewSetup | number> {
  if (!directory || !isDirectory(directory)) {
    console.error(`${USAGE}\n'${directory}' is not a directory.`);
    return 2;
  }
  const maxInputTokens = parseMaxInputTokens(values['max-input-tokens']);
  if (maxInputTokens === undefined) {
    console.error(`${USAGE}\n--max-input-tokens must be a positive integer, not '${values['max-input-tokens']}'.`);
    return 2;
  }
  const dryRun = values['dry-run'] === true;
  if (!dryRun && !(await provider.hasCredential())) {
    console.error(NO_CREDENTIAL_HINT);
    return 3;
  }

  const atlas = scanDirectory(directory);
  const rulesResult = loadRulesPack(values.rules ?? []);
  if (typeof rulesResult === 'number') return rulesResult;
  rulesResult.warnings.forEach((warning) => console.error(warning));

  const { sourceFiles, redactedCount } = values['include-source'] ? readIncludedSourceFiles(directory, atlas) : { sourceFiles: [], redactedCount: 0 };
  return { atlas, rulesPack: rulesResult.rulesPack, sourceFiles, redactedCount, maxInputTokens, dryRun };
}

/**
 * The provider parameter defaults to the real Anthropic adapter — cli.ts remains the only file
 * that constructs it (tests/review-boundary.test.ts) — but every automated test overrides it with
 * a fake, which is what keeps the test suite network- and credential-free.
 */
export async function runReviewCommand(
  directory: string | undefined,
  values: ReviewFlags,
  provider: ReviewProvider = new AnthropicReviewProvider(values.model ?? DEFAULT_MODEL),
): Promise<number> {
  const setup = await prepareReview(directory, values, provider);
  if (typeof setup === 'number') return setup;
  const { atlas, rulesPack, sourceFiles, redactedCount, maxInputTokens, dryRun } = setup;

  const budget = applyTokenBudget(buildReviewInput(atlas, rulesPack, sourceFiles), maxInputTokens);
  if (budget.kind === 'exceeded') {
    console.error(`Review input is still over the ${maxInputTokens}-token ceiling after dropping green edges. Largest remaining part: ${budget.largestPart}.`);
    return 5;
  }
  printPreSendSummary(budget, rulesPack, sourceFiles, redactedCount);
  if (dryRun) return 0;

  const result = await runReview(budget.input, provider);
  return writeReviewResult(values.out, atlas, result);
}

function writeReviewResult(outPath: string, atlas: Atlas, result: RunReviewResult): number {
  switch (result.kind) {
    case 'reviewed':
      if (result.review.droppedClaimCount) {
        console.log(`Dropped ${result.review.droppedClaimCount} claim(s) citing a node id not on the map.`);
      }
      write(outPath, renderAtlasPage(atlas, result.review));
      return 0;
    case 'refused':
      console.error(`The review provider declined to answer (${result.reason}). Writing the Atlas report without a review panel.`);
      write(outPath, renderAtlasPage(atlas));
      return 4;
    case 'unavailable':
      console.error(`${result.reason} Writing the Atlas report without a review panel.`);
      write(outPath, renderAtlasPage(atlas));
      return 4;
    default:
      return assertNever(result);
  }
}

function assertNever(value: never): never {
  throw new Error(`Unhandled RunReviewResult: ${JSON.stringify(value)}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  Promise.resolve(main(process.argv.slice(2))).then((code) => {
    process.exitCode = code;
  });
}
