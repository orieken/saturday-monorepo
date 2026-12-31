import ts from 'typescript';
import { Finding } from '../domain/model';
import { ClassIndex, DeclaredClass } from './class-index';
import { lineOf, SourceFile } from './source-files';

/** A test that drives the browser itself instead of asking the site model. */
const TEST_BYPASS_PATTERN = /\bpage\s*[!?]?\s*\.\s*(locator|getBy[A-Za-z]+|\$\$?|\$eval|click|fill|goto|waitForSelector|evaluate|keyboard|mouse)\b|\.(locator|getByTestId|getByRole|getByText|getByLabel)\s*\(/;
const RAW_LOCATOR_PATTERN = /\bthis\.page\s*\.\s*(locator|getBy[A-Za-z]+|\$\$?)\s*\(/;
const HARD_WAIT_PATTERN = /\bwaitForTimeout\s*\(|\bsetTimeout\s*\(/;
const ASSERTION_MODULES = new Set(['assert', 'node:assert', 'node:assert/strict', 'chai']);

/**
 * `hasModelClasses` is whole-suite, not per-file: the layer map has placed at least one site,
 * flow or page class anywhere. `test-bypasses-model` only fires when that is true — a suite the
 * layer map hasn't mapped at all has nothing yet for a test to bypass.
 */
export function textFindings(file: SourceFile, index: ClassIndex, testNodeId: string | undefined, hasModelClasses: boolean): Finding[] {
  const classes = index.classesIn(file);
  return [
    ...(testNodeId && hasModelClasses ? testBypassFindings(file, testNodeId) : []),
    ...classes.flatMap((declared) => rawLocatorFindings(declared, index)),
    ...assertionFindings(file, classes, index),
    ...hardWaitFindings(file, ownerIds(file, classes, index, testNodeId)),
  ];
}

function ownerIds(file: SourceFile, classes: DeclaredClass[], index: ClassIndex, testNodeId?: string): string[] {
  if (testNodeId) return [testNodeId];
  return classes.filter((declared) => index.kindOf(declared.name) !== 'unmapped').map((declared) => index.idOf(declared));
}

function matchingLines(file: SourceFile, pattern: RegExp, from = 1, to = file.lines.length): { line: number; snippet: string }[] {
  const matches: { line: number; snippet: string }[] = [];
  for (let line = from; line <= to; line += 1) {
    const text = file.lines[line - 1] ?? '';
    const isComment = /^\s*(\/\/|\*|\/\*)/.test(text);
    if (!isComment && pattern.test(text)) matches.push({ line, snippet: text.trim() });
  }
  return matches;
}

function testBypassFindings(file: SourceFile, testNodeId: string): Finding[] {
  const matches = matchingLines(file, TEST_BYPASS_PATTERN);
  if (matches.length === 0) return [];
  return [{
    id: `test-bypasses-model:${file.path}`,
    rule: 'test-bypasses-model',
    severity: 'error',
    message: `The test drives the browser directly ${matches.length} time(s) (lines ${listLines(matches)}). Move each into a page method or a flow and call that.`,
    nodeIds: [testNodeId],
    file: file.path,
    line: matches[0].line,
    snippet: matches[0].snippet,
  }];
}

const LISTED_LINE_LIMIT = 8;

function listLines(matches: { line: number }[]): string {
  const shown = matches.slice(0, LISTED_LINE_LIMIT).map((match) => match.line).join(', ');
  return matches.length > LISTED_LINE_LIMIT ? `${shown} and ${matches.length - LISTED_LINE_LIMIT} more` : shown;
}

const PAGE_AND_PARTIAL = new Set(['page', 'partial']);

function rawLocatorFindings(declared: DeclaredClass, index: ClassIndex): Finding[] {
  if (!PAGE_AND_PARTIAL.has(index.kindOf(declared.name))) return [];
  const start = lineOf(declared.file, declared.declaration);
  const end = declared.file.ast.getLineAndCharacterOfPosition(declared.declaration.getEnd()).line + 1;
  const matches = matchingLines(declared.file, RAW_LOCATOR_PATTERN, start, end);
  if (matches.length === 0) return [];
  return [{
    id: `raw-locator-in-page:${declared.name}`,
    rule: 'raw-locator-in-page',
    severity: 'warning',
    message: `${declared.name} builds ${matches.length} locator(s) inline instead of registering elements (lines ${listLines(matches)}).`,
    nodeIds: [index.idOf(declared)],
    file: declared.file.path,
    line: matches[0].line,
    snippet: matches[0].snippet,
  }];
}

function assertionFindings(file: SourceFile, classes: DeclaredClass[], index: ClassIndex): Finding[] {
  const modelClasses = classes.filter((declared) => index.kindOf(declared.name) !== 'unmapped');
  if (file.isTest || modelClasses.length === 0) return [];
  return file.ast.statements.filter(ts.isImportDeclaration).filter(importsAssertion).map((statement) => ({
    id: `assertion-in-model:${file.path}:${lineOf(file, statement)}`,
    rule: 'assertion-in-model',
    severity: 'warning' as const,
    message: 'The site model imports an assertion library. Return values, and assert in the test.',
    nodeIds: modelClasses.map((declared) => index.idOf(declared)),
    file: file.path,
    line: lineOf(file, statement),
    snippet: statement.getText(file.ast),
  }));
}

function importsAssertion(statement: ts.ImportDeclaration): boolean {
  const specifier = (statement.moduleSpecifier as ts.StringLiteral).text;
  if (ASSERTION_MODULES.has(specifier)) return true;
  const bindings = statement.importClause?.namedBindings;
  const names = bindings && ts.isNamedImports(bindings) ? bindings.elements.map((element) => element.name.text) : [];
  return names.includes('expect');
}

function hardWaitFindings(file: SourceFile, nodeIds: string[]): Finding[] {
  if (nodeIds.length === 0) return [];
  return matchingLines(file, HARD_WAIT_PATTERN).map(({ line, snippet }) => ({
    id: `hard-wait:${file.path}:${line}`,
    rule: 'hard-wait',
    severity: 'warning' as const,
    message: 'A fixed wait. Wait for the condition you need instead.',
    nodeIds,
    file: file.path,
    line,
    snippet,
  }));
}
