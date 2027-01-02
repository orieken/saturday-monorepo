import ts from 'typescript';
import { AtlasNode, isRanked, NodeKind } from '../domain/model';
import { LayerMap, Resolution, ResolutionSubject } from '../config/layer-map';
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

/** The id every test file's node carries — shared by ClassIndex's test-file redirect and the scanner's own test node, so the two never drift apart. */
export function testNodeId(filePath: string): string {
  return `test:${filePath}`;
}

/** Why a locally declared class gets no node of its own. */
type Exclusion = 'test-file' | 'base-class';

/**
 * Resolves every declared class's layer, then decides which ones get folded out of the graph —
 * a class declared inside a test file, or a base class that 2+ same-layer siblings directly
 * extend. Split out of ClassIndex so that class's own body stays under the Sandi Metz line limit;
 * ClassIndex queries this collaborator instead of holding the bookkeeping itself.
 */
class ClassExclusions {
  private readonly excluded = new Map<DeclaredClass, Exclusion>();
  readonly resolutions: Map<DeclaredClass, Resolution>;

  constructor(
    private readonly declared: Map<ts.ClassDeclaration, DeclaredClass>,
    private readonly declaredByName: Map<string, DeclaredClass>,
    private readonly layerMap: LayerMap,
  ) {
    this.resolutions = this.resolveLayers();
    this.markTestFileExclusions();
    this.markBaseClassExclusions();
  }

  has(declared: DeclaredClass): boolean {
    return this.excluded.has(declared);
  }

  /** The excluded base class this declared class directly extends, named for the detail panel. */
  excludedBaseNameOf(declared: DeclaredClass): string | undefined {
    const base = declared.extendsName ? this.declaredByName.get(declared.extendsName) : undefined;
    return base && this.excluded.get(base) === 'base-class' ? base.name : undefined;
  }

  /** Every declared class's layer, resolved up front — exclusion decisions below depend on it. */
  private resolveLayers(): Map<DeclaredClass, Resolution> {
    const resolutions = new Map<DeclaredClass, Resolution>();
    this.declared.forEach((declared) => resolutions.set(declared, this.resolveLayer(declared)));
    return resolutions;
  }

  private resolveLayer(declared: DeclaredClass): Resolution {
    const subject: ResolutionSubject = { name: declared.name, path: declared.file.path, extendsChain: extendsChainOf(declared.name, this.declaredByName) };
    return this.layerMap.resolve(subject);
  }

  /** A class declared inside a test file is folded into that file's test node, never its own. */
  private markTestFileExclusions(): void {
    this.declared.forEach((declared) => {
      if (declared.file.isTest) this.excluded.set(declared, 'test-file');
    });
  }

  /** A class that 2+ non-excluded, same-layer sibling classes directly extend gets no node of its own. */
  private markBaseClassExclusions(): void {
    this.declared.forEach((candidate) => {
      if (this.excluded.has(candidate)) return;
      if (this.hasTwoSameLayerSubclasses(candidate)) this.excluded.set(candidate, 'base-class');
    });
  }

  /** Counts only ranked (mapped) siblings — two unmapped siblings sharing 'unmapped' must never count as "the same layer". */
  private hasTwoSameLayerSubclasses(candidate: DeclaredClass): boolean {
    const counts = new Map<NodeKind, number>();
    this.declared.forEach((declared) => {
      const layer = this.resolutions.get(declared)!.layer;
      if (this.excluded.has(declared) || declared.extendsName !== candidate.name || !isRanked(layer)) return;
      counts.set(layer, (counts.get(layer) ?? 0) + 1);
    });
    return [...counts.values()].some((count) => count >= 2);
  }
}

/** Every class the suite declares, and the layer the active LayerMap assigns each one. */
export class ClassIndex {
  private readonly declared = new Map<ts.ClassDeclaration, DeclaredClass>();
  private readonly declaredByName = new Map<string, DeclaredClass>();
  private readonly exclusions: ClassExclusions;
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
    this.exclusions = new ClassExclusions(this.declared, this.declaredByName, this.layerMap);
    this.declared.forEach((declared) => {
      if (!this.exclusions.has(declared)) this.addModelNode(declared, this.exclusions.resolutions.get(declared)!);
    });
  }

  /**
   * The node id a reference node actually means: the checker's symbol at that location,
   * following an import alias, a barrel re-export, or an instance export's `new` expression to
   * the class it instantiates. A reference to a class declared inside a test file redirects to
   * that file's test node, since such a class is never a node of its own. Falls back to the bare
   * identifier text only for an external class, which has no declaration in the suite.
   */
  resolve(node: ts.Identifier): string | undefined {
    const declared = this.declaredClassAt(node);
    if (!declared) return this.resolveExternal(node.text);
    return declared.file.isTest ? testNodeId(declared.file.path) : this.idOf(declared);
  }

  /** The node id for a class you already hold a declaration for — no checker lookup needed. */
  idOf(declared: DeclaredClass): string {
    return declaredClassId(declared.file.path, declared.name);
  }

  /** Every class the suite declares, including one excluded from the graph (no node of its own). */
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
    const classDeclaration = resolved.declarations?.find(ts.isClassDeclaration);
    if (classDeclaration) return this.declared.get(classDeclaration);
    return this.instanceExportClassAt(resolved);
  }

  /** `export default new X()` or `export const x = new X()`: resolves to X, not the export itself. */
  private instanceExportClassAt(symbol: ts.Symbol): DeclaredClass | undefined {
    const classIdentifier = symbol.declarations?.map(instanceExpressionOf).find((expression): expression is ts.Identifier => expression !== undefined);
    return classIdentifier && this.declaredClassAt(classIdentifier);
  }

  private addModelNode(declared: DeclaredClass, resolution: Resolution): void {
    const { declaration, file, name } = declared;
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
      extends: this.exclusions.excludedBaseNameOf(declared),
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

/** The class identifier inside a `new X()` initializer, for an `export default new X()` or `export const x = new X()` declaration. */
function instanceExpressionOf(declaration: ts.Declaration): ts.Identifier | undefined {
  const initializer = initializerOf(declaration);
  return initializer && ts.isNewExpression(initializer) && ts.isIdentifier(initializer.expression) ? initializer.expression : undefined;
}

function initializerOf(declaration: ts.Declaration): ts.Expression | undefined {
  if (ts.isExportAssignment(declaration)) return declaration.expression;
  if (ts.isVariableDeclaration(declaration)) return declaration.initializer;
  return undefined;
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
