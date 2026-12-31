import { lstatSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import ts from 'typescript';

const SKIPPED_DIRECTORIES = new Set(['node_modules', 'dist', '.git', 'coverage', 'reports', 'test-results', 'playwright-report']);
const TEST_FILE_PATTERN = /(\.spec\.ts|\.test\.ts|\.steps\.ts)$|(^|\/)step_definitions\/|(^|\/)features\/support\//;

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
  return listTypeScriptFiles(root, realRoot).map((absolute) => {
    const path = relative(root, absolute).split(sep).join('/');
    const text = readFileSync(absolute, 'utf8');
    return parseSource(path, text);
  });
}

export function parseSource(path: string, text: string): SourceFile {
  const ast = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  return { path, isTest: isTestPath(path), text, lines: text.split(/\r?\n/), ast };
}

function listTypeScriptFiles(directory: string, realRoot: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    if (SKIPPED_DIRECTORIES.has(entry)) return [];
    const absolute = join(directory, entry);
    if (escapesRoot(absolute, realRoot)) return [];
    if (statSync(absolute).isDirectory()) return listTypeScriptFiles(absolute, realRoot);
    const isTypeScript = entry.endsWith('.ts') && !entry.endsWith('.d.ts');
    return isTypeScript ? [absolute] : [];
  });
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
