import ts from 'typescript';
import { AtlasNode, NodeKind } from '../domain/model';
import { LayerMap, ResolutionSubject } from '../config/layer-map';
import { lineOf, SourceFile } from './source-files';

export interface DeclaredClass {
  name: string;
  extendsName?: string;
  file: SourceFile;
  declaration: ts.ClassDeclaration;
}

/** Every class declaration the suite's files hold, by name and by its ts.ClassDeclaration node. */
export function collectDeclaredClasses(files: SourceFile[]): DeclaredClass[] {
  return files.flatMap((file) => declarationsIn(file));
}

function declarationsIn(file: SourceFile): DeclaredClass[] {
  const declared: DeclaredClass[] = [];
  file.ast.forEachChild((statement) => {
    if (!ts.isClassDeclaration(statement) || !statement.name) return;
    declared.push({ name: statement.name.text, extendsName: extendsNameOf(statement), file, declaration: statement });
  });
  return declared;
}

/**
 * A class's ancestor names, nearest first, following the suite's own `extends` chain only as far
 * as each ancestor is itself declared locally. Stops at a cycle instead of recursing forever.
 */
export function extendsChainOf(name: string, byName: Map<string, DeclaredClass>, seen = new Set<string>()): string[] {
  const declared = byName.get(name);
  if (!declared?.extendsName || seen.has(name)) return [];
  seen.add(name);
  return [declared.extendsName, ...extendsChainOf(declared.extendsName, byName, seen)];
}

/** Every class the suite declares, and the layer the active LayerMap assigns each one. */
export class ClassIndex {
  private readonly declared = new Map<ts.ClassDeclaration, DeclaredClass>();
  private readonly declaredByName = new Map<string, DeclaredClass>();
  readonly nodes = new Map<string, AtlasNode>();

  constructor(
    files: SourceFile[],
    private readonly checker: ts.TypeChecker,
    private readonly layerMap: LayerMap,
  ) {
    collectDeclaredClasses(files).forEach((declared) => {
      this.declared.set(declared.declaration, declared);
      this.declaredByName.set(declared.name, declared);
    });
    this.declared.forEach((declared) => this.addModelNode(declared));
  }

  /**
   * The node id a reference node actually means: the checker's symbol at that location,
   * following an import alias or barrel re-export to its declaring class. Falls back to the
   * bare identifier text only for an external class, which has no declaration in the suite.
   */
  resolve(node: ts.Identifier): string | undefined {
    const declared = this.declaredClassAt(node);
    return declared ? this.idOf(declared) : this.resolveExternal(node.text);
  }

  /** The node id for a class you already hold a declaration for — no checker lookup needed. */
  idOf(declared: DeclaredClass): string {
    return declaredClassId(declared.file.path, declared.name);
  }

  /** Every class the suite declares — each one always has a node now, mapped or unmapped. */
  modelClasses(): DeclaredClass[] {
    return [...this.declared.values()];
  }

  classesIn(file: SourceFile): DeclaredClass[] {
    return this.modelClasses().filter((declared) => declared.file === file);
  }

  /** The layer a declared class's name, or an external class's bare name, currently resolves to. */
  kindOf(name: string): NodeKind {
    const declared = this.declaredByName.get(name);
    if (declared) return this.nodes.get(this.idOf(declared))?.kind ?? 'unmapped';
    return this.layerMap.externalClasses[name] ?? 'unmapped';
  }

  /** The node id for an external class by its bare name, adding its node on first use. */
  private resolveExternal(name: string): string | undefined {
    if (this.nodes.has(classId(name))) return classId(name);
    const kind = this.layerMap.externalClasses[name];
    if (!kind) return undefined;
    this.nodes.set(classId(name), externalNode(name, kind));
    return classId(name);
  }

  /** The suite-declared class a reference node's symbol resolves to, if any. */
  private declaredClassAt(node: ts.Node): DeclaredClass | undefined {
    const symbol = this.checker.getSymbolAtLocation(node);
    if (!symbol) return undefined;
    const resolved = hasAliasFlag(symbol) ? this.checker.getAliasedSymbol(symbol) : symbol;
    const declaration = resolved.declarations?.find(ts.isClassDeclaration);
    return declaration && this.declared.get(declaration);
  }

  private addModelNode(declared: DeclaredClass): void {
    const { declaration, file, name } = declared;
    const subject: ResolutionSubject = { name, path: file.path, extendsChain: extendsChainOf(name, this.declaredByName) };
    const resolution = this.layerMap.resolve(subject);
    const start = lineOf(file, declaration);
    const end = file.ast.getLineAndCharacterOfPosition(declaration.getEnd()).line + 1;
    const id = this.idOf(declared);
    this.nodes.set(id, {
      id,
      name,
      kind: resolution.layer,
      file: file.path,
      line: start,
      isExternal: false,
      elements: [],
      lineCount: end - start + 1,
      publicMemberCount: countPublicMembers(declaration),
      placedBy: resolution.placedBy,
    });
  }
}

/** The id for an external class, which has no declaring file in the scanned suite. */
export function classId(name: string): string {
  return `class:${name}`;
}

/** The id for a class the scanned suite declares: scoped to its file, so two files can each declare a class with the same name. */
export function declaredClassId(filePath: string, name: string): string {
  return `class:${filePath}#${name}`;
}

/** The id for a fixture entry a `test.extend({...})` call declares, scoped to its file. */
export function fixtureNodeId(filePath: string, name: string): string {
  return `fixture:${filePath}#${name}`;
}

function hasAliasFlag(symbol: ts.Symbol): boolean {
  return (symbol.flags & ts.SymbolFlags.Alias) !== 0;
}

function externalNode(name: string, kind: NodeKind): AtlasNode {
  return { id: classId(name), name, kind, file: '@orieken/saturday-core', line: 0, isExternal: true, elements: [], lineCount: 0, publicMemberCount: 0 };
}

function extendsNameOf(declaration: ts.ClassDeclaration): string | undefined {
  const clause = declaration.heritageClauses?.find((heritage) => heritage.token === ts.SyntaxKind.ExtendsKeyword);
  const expression = clause?.types[0]?.expression;
  return expression && ts.isIdentifier(expression) ? expression.text : undefined;
}

const HIDDEN_MODIFIERS = new Set([ts.SyntaxKind.PrivateKeyword, ts.SyntaxKind.ProtectedKeyword]);

function countPublicMembers(declaration: ts.ClassDeclaration): number {
  return declaration.members.filter((member) => {
    if (ts.isConstructorDeclaration(member)) return false;
    const modifiers = ts.canHaveModifiers(member) ? ts.getModifiers(member) ?? [] : [];
    const isHidden = modifiers.some((modifier) => HIDDEN_MODIFIERS.has(modifier.kind));
    const isPrivateName = member.name !== undefined && ts.isPrivateIdentifier(member.name);
    return !isHidden && !isPrivateName;
  }).length;
}
