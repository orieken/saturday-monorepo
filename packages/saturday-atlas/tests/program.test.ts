import { describe, expect, it } from 'vitest';
import ts from 'typescript';
import { buildProgram, createHost } from '../src/scan/program';
import { parseSource } from '../src/scan/source-files';

describe('buildProgram', () => {
  it('scopes the Program to exactly the given file list: no tsconfig lookup, no node_modules pull-in', () => {
    const files = [
      parseSource('lib/a.ts', `export class A {}`),
      parseSource('lib/b.ts', `import { A } from './a';\nexport class B extends A {}`),
    ];
    const { program } = buildProgram(files);
    expect(program.getRootFileNames().slice().sort()).toEqual(['lib/a.ts', 'lib/b.ts']);
    expect(program.getSourceFiles().map((f) => f.fileName).sort()).toEqual(['lib/a.ts', 'lib/b.ts']);
  });

  it('never re-parses a file: the Program serves the exact same AST object source-files.ts already parsed', () => {
    const a = parseSource('lib/a.ts', `export class A {}`);
    const b = parseSource('lib/b.ts', `export class B {}`);
    const { program } = buildProgram([a, b]);
    expect(program.getSourceFile('lib/a.ts')).toBe(a.ast);
    expect(program.getSourceFile('lib/b.ts')).toBe(b.ast);
  });

  it('resolves a relative import to the file it points at, and leaves a bare package specifier unresolved', () => {
    const files = [
      parseSource('lib/a.ts', `export class A {}`),
      parseSource('lib/b.ts', `import { A } from './a';\nimport { BasePage } from '@orieken/saturday-core';\nexport class B extends A {}`),
    ];
    const { checker, program } = buildProgram(files);
    const b = program.getSourceFile('lib/b.ts')!;
    const importedA = ((b.statements[0] as ts.ImportDeclaration).importClause!.namedBindings as ts.NamedImports).elements[0].name;
    const symbol = checker.getSymbolAtLocation(importedA)!;
    const aliased = checker.getAliasedSymbol(symbol);
    expect(aliased.getName()).toBe('A');
    expect(aliased.declarations?.[0]?.getSourceFile().fileName).toBe('lib/a.ts');
  });

  it.each([
    ['./b.js', 'lib/b.js', ts.Extension.Js],
    ['./b.mjs', 'lib/b.mjs', ts.Extension.Mjs],
    ['./b.cjs', 'lib/b.cjs', ts.Extension.Cjs],
    ['./b', 'lib/b/index.js', ts.Extension.Js],
  ] as const)('resolveModuleNames resolves %s to %s with extension %s', (specifier, resolvedPath, extension) => {
    const byPath = new Map([[resolvedPath, parseSource(resolvedPath, 'export class B {}')]]);
    const host = createHost(byPath);
    const [resolved] = host.resolveModuleNames!([specifier], 'lib/a.ts', undefined, undefined, {} as ts.CompilerOptions);
    expect(resolved).toEqual({ resolvedFileName: resolvedPath, extension });
  });

  it('resolves cross-file symbols through a .js import, not just .ts', () => {
    const a = parseSource('lib/a.js', `export class A {}`);
    const b = parseSource('lib/b.js', `import { A } from './a';\nexport class B extends A {}`);
    const { checker, program } = buildProgram([a, b]);
    const bFile = program.getSourceFile('lib/b.js')!;
    const importedA = ((bFile.statements[0] as ts.ImportDeclaration).importClause!.namedBindings as ts.NamedImports).elements[0].name;
    const symbol = checker.getSymbolAtLocation(importedA)!;
    const aliased = checker.getAliasedSymbol(symbol);
    expect(aliased.declarations?.[0]?.getSourceFile().fileName).toBe('lib/a.js');
  });

  it('leaves a relative import unresolved when it points at a file outside the scanned list', () => {
    const files = [parseSource('lib/a.ts', `import { Missing } from './missing';\nexport class A {}`)];
    const { checker, program } = buildProgram(files);
    const a = program.getSourceFile('lib/a.ts')!;
    const binding = ((a.statements[0] as ts.ImportDeclaration).importClause!.namedBindings as ts.NamedImports).elements[0].name;
    const symbol = checker.getSymbolAtLocation(binding)!;
    expect(checker.getAliasedSymbol(symbol).declarations).toBeUndefined();
  });
});

describe('createHost', () => {
  it('keys getSourceFile/fileExists/readFile off the same file list, tolerating a leading "./"', () => {
    const a = parseSource('lib/a.ts', 'export class A {}');
    const host = createHost(new Map([[a.path, a]]));
    expect(host.fileExists('lib/a.ts')).toBe(true);
    expect(host.fileExists('./lib/a.ts')).toBe(true);
    expect(host.fileExists('missing.ts')).toBe(false);
    expect(host.readFile('lib/a.ts')).toBe(a.text);
    expect(host.readFile('missing.ts')).toBeUndefined();
    expect(host.getSourceFile('lib/a.ts', ts.ScriptTarget.Latest)).toBe(a.ast);
  });

  it('satisfies the rest of the CompilerHost contract without touching the real file system', () => {
    const host = createHost(new Map());
    expect(host.writeFile('x.js', '', false)).toBeUndefined();
    expect(host.getNewLine()).toBe('\n');
    expect(host.getDefaultLibFileName({})).toBe('lib.d.ts');
    expect(host.getCurrentDirectory()).toBe('');
    expect(host.useCaseSensitiveFileNames()).toBe(true);
    expect(host.getCanonicalFileName('X.ts')).toBe('X.ts');
  });
});
