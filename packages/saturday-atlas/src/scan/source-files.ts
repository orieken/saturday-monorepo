import { lstatSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import ts from 'typescript';

const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', 'build', '.git', 'coverage', 'reports', 'test-results', 'playwright-report']);
/** Skipped only immediately under a `cypress/` parent — a top-level `videos/` is not this. */
const SKIPPED_CYPRESS_SUBDIRECTORIES = new Set(['downloads', 'videos', 'screenshots']);
const SOURCE_EXTENSIONS = ['.ts', '.mjs', '.cjs', '.js'];
const DECLARATION_SUFFIXES = ['.d.ts', '.d.mts', '.d.cts'];
const TEST_FILE_PATTERN = /\.(spec|test|steps|cy|e2e)\.(ts|mjs|cjs|js)$|(^|\/)step_definitions\/|(^|\/)features\/support\/|(^|\/)cypress\/e2e\//;

export interface SourceFile {
  /** Path relative to the scanned root, with forward slashes. */
  path: string;
  isTest: boolean;
  text: string;
  lines: string[];
  ast: ts.SourceFile;
}

export function isTestPath(path: string): boolean {
  return TEST_FILE_PATTERN.test(path);
}

export function readSourceFiles(root: string): SourceFile[] {
  const realRoot = realpathSync(root);
  return listSourceFiles(root, realRoot).map((absolute) => {
    const path = relative(root, absolute).split(sep).join('/');
    const text = readFileSync(absolute, 'utf8');
    return parseSource(path, text);
  });
}

export function parseSource(path: string, text: string): SourceFile {
  const ast = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, scriptKindOf(path));
  return { path, isTest: isTestPath(path), text, lines: text.split(/\r?\n/), ast };
}

function scriptKindOf(path: string): ts.ScriptKind {
  return path.endsWith('.ts') ? ts.ScriptKind.TS : ts.ScriptKind.JS;
}

function listSourceFiles(directory: string, realRoot: string, relativeDir = ''): string[] {
  return readdirSync(directory).flatMap((entry) => {
    if (isSkippedDirectory(entry, relativeDir)) return [];
    const absolute = join(directory, entry);
    if (escapesRoot(absolute, realRoot)) return [];
    if (statSync(absolute).isDirectory()) return listSourceFiles(absolute, realRoot, relativeDir ? `${relativeDir}/${entry}` : entry);
    return isSourceFile(entry) ? [absolute] : [];
  });
}

/** `relativeDir` is the directory being listed, so its last segment is `entry`'s immediate parent. */
function isSkippedDirectory(entry: string, relativeDir: string): boolean {
  if (SKIPPED_DIRECTORIES.has(entry)) return true;
  const parent = relativeDir.split('/').pop();
  return parent === 'cypress' && SKIPPED_CYPRESS_SUBDIRECTORIES.has(entry);
}

function isSourceFile(entry: string): boolean {
  if (DECLARATION_SUFFIXES.some((suffix) => entry.endsWith(suffix))) return false;
  return SOURCE_EXTENSIONS.some((extension) => entry.endsWith(extension));
}

/** True only for a symbolic link whose target resolves outside the scanned root; such a link is never followed. */
function escapesRoot(absolute: string, realRoot: string): boolean {
  if (!lstatSync(absolute).isSymbolicLink()) return false;
  const real = realpathSync(absolute);
  return real !== realRoot && !real.startsWith(realRoot + sep);
}

export function lineOf(file: SourceFile, node: ts.Node): number {
  return file.ast.getLineAndCharacterOfPosition(node.getStart(file.ast)).line + 1;
}
