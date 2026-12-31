import ts from 'typescript';
import { AtlasNode, BASE_CLASS_KIND, CORE_CLASS_KIND, NodeKind } from '../domain/model';
import { lineOf, SourceFile } from './source-files';

export interface DeclaredClass {
  name: string;
  extendsName?: string;
  file: SourceFile;
  declaration: ts.ClassDeclaration;
}

/** Every class the suite declares, and the Saturday layer each one belongs to. */
export class ClassIndex {
  private readonly declared = new Map<ts.ClassDeclaration, DeclaredClass>();
  private readonly declaredByName = new Map<string, DeclaredClass>();
  readonly nodes = new Map<string, AtlasNode>();

  constructor(
    files: SourceFile[],
    private readonly checker: ts.TypeChecker,
  ) {
    files.forEach((file) => this.collect(file));
    this.declared.forEach((declared) => this.addModelNode(declared));
  }

  /**
   * The node id a reference node actually means: the checker's symbol at that location,
   * following an import alias or barrel re-export to its declaring class. Falls back to the
   * bare identifier text only for a saturday-core class, which has no declaration in the suite.
   */
  resolve(node: ts.Identifier): string | undefined {
    const declared = this.declaredClassAt(node);
    return declared ? this.idOf(declared) : this.resolveExternal(node.text);
  }

  /** The node id for a class you already hold a declaration for — no checker lookup needed. */
  idOf(declared: DeclaredClass): string {
    return declaredClassId(declared.file.path, declared.name);
  }

  modelClasses(): DeclaredClass[] {
    return [...this.declared.values()].filter((declared) => this.nodes.has(this.idOf(declared)));
  }

  classesIn(file: SourceFile): DeclaredClass[] {
    return this.modelClasses().filter((declared) => declared.file === file);
  }

  kindOf(name: string, seen = new Set<string>()): NodeKind | undefined {
    const known = BASE_CLASS_KIND[name] ?? CORE_CLASS_KIND[name];
    if (known) return known;
    const declared = this.declaredByName.get(name);
    if (!declared?.extendsName || seen.has(name)) return undefined;
    seen.add(name);
    return this.kindOf(declared.extendsName, seen);
  }

  /** The node id for a saturday-core class by its bare name, adding its node on first use. */
  private resolveExternal(name: string): string | undefined {
    if (this.nodes.has(classId(name))) return classId(name);
    const coreKind = CORE_CLASS_KIND[name];
    if (!coreKind) return undefined;
    this.nodes.set(classId(name), externalNode(name, coreKind));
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

  private collect(file: SourceFile): void {
    file.ast.forEachChild((statement) => {
      if (!ts.isClassDeclaration(statement) || !statement.name) return;
      const name = statement.name.text;
      const declared: DeclaredClass = { name, extendsName: extendsNameOf(statement), file, declaration: statement };
      this.declared.set(statement, declared);
      this.declaredByName.set(name, declared);
    });
  }

  private addModelNode(declared: DeclaredClass): void {
    const kind = this.kindOf(declared.name);
    if (!kind) return;
    const { declaration, file } = declared;
    const start = lineOf(file, declaration);
    const end = file.ast.getLineAndCharacterOfPosition(declaration.getEnd()).line + 1;
    const id = this.idOf(declared);
    this.nodes.set(id, {
      id,
      name: declared.name,
      kind,
      file: file.path,
      line: start,
      isExternal: false,
      elements: [],
      lineCount: end - start + 1,
      publicMemberCount: countPublicMembers(declaration),
    });
  }
}

/** The id for a saturday-core class, which has no declaring file in the scanned suite. */
export function classId(name: string): string {
  return `class:${name}`;
}

/** The id for a class the scanned suite declares: scoped to its file, so two files can each declare a class with the same name. */
export function declaredClassId(filePath: string, name: string): string {
  return `class:${filePath}#${name}`;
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
