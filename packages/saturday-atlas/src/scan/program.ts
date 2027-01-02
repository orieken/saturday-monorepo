import { posix } from 'node:path';
import ts from 'typescript';
import { SourceFile } from './source-files';

export interface ProgramAndChecker {
  program: ts.Program;
  checker: ts.TypeChecker;
}

/**
 * No tsconfig, no node_modules: a suite's own imports, plus whatever satisfies the type
 * checker enough to resolve symbols. Emitting and full type-checking are never used.
 */
const COMPILER_OPTIONS: ts.CompilerOptions = {
  target: ts.ScriptTarget.Latest,
  module: ts.ModuleKind.ESNext,
  noLib: true,
  types: [],
  skipLibCheck: true,
  allowJs: true,
};

/**
 * One ts.Program over exactly the scanned file list. The host serves each file's
 * already-parsed AST and resolves relative imports against that same list, so nothing on
 * disk is read or parsed a second time, and no import reaches outside the scanned files.
 */
export function buildProgram(files: SourceFile[]): ProgramAndChecker {
  const byPath = new Map(files.map((file) => [file.path, file]));
  const program = ts.createProgram({
    rootNames: [...byPath.keys()],
    options: COMPILER_OPTIONS,
    host: createHost(byPath),
  });
  return { program, checker: program.getTypeChecker() };
}

export function createHost(byPath: Map<string, SourceFile>): ts.CompilerHost {
  return {
    getSourceFile: (fileName) => byPath.get(normalize(fileName))?.ast,
    getDefaultLibFileName: () => 'lib.d.ts',
    writeFile: () => undefined,
    getCurrentDirectory: () => '',
    getCanonicalFileName: (fileName) => fileName,
    useCaseSensitiveFileNames: () => true,
    getNewLine: () => '\n',
    fileExists: (fileName) => byPath.has(normalize(fileName)),
    readFile: (fileName) => byPath.get(normalize(fileName))?.text,
    resolveModuleNames: (moduleNames, containingFile) =>
      moduleNames.map((moduleName) => resolveRelative(moduleName, containingFile, byPath)),
  };
}

/** Strips a leading `./` or `/` that path-combining inside ts.Program may add back on. */
function normalize(fileName: string): string {
  return fileName.replace(/^(\.\/|\/)/, '');
}

const RELATIVE_SUFFIXES = ['', '.ts', '.js', '.mjs', '.cjs', '/index.ts', '/index.js'];

/** Resolves a relative import against the scanned file list only; a bare specifier (a package) is always unresolved. */
function resolveRelative(moduleName: string, containingFile: string, byPath: Map<string, SourceFile>): ts.ResolvedModuleFull | undefined {
  if (!moduleName.startsWith('.')) return undefined;
  const fromDirectory = posix.dirname(normalize(containingFile));
  const base = posix.normalize(posix.join(fromDirectory, moduleName));
  const candidate = RELATIVE_SUFFIXES.map((suffix) => normalize(`${base}${suffix}`)).find((path) => byPath.has(path));
  return candidate ? { resolvedFileName: candidate, extension: extensionOf(candidate) } : undefined;
}

/** The candidate's own suffix names its extension — an explicit `.js` import resolves to a `.js` file, never `.ts`. */
function extensionOf(path: string): ts.Extension {
  if (path.endsWith('.mjs')) return ts.Extension.Mjs;
  if (path.endsWith('.cjs')) return ts.Extension.Cjs;
  if (path.endsWith('.js')) return ts.Extension.Js;
  return ts.Extension.Ts;
}
