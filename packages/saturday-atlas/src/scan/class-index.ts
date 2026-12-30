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
  private readonly declared = new Map<string, DeclaredClass>();
  readonly nodes = new Map<string, AtlasNode>();

  constructor(files: SourceFile[]) {
    files.forEach((file) => this.collect(file));
    this.declared.forEach((declared) => this.addModelNode(declared));
  }

  /** The node id for a class name, adding a node for a saturday-core class on first use. */
  resolve(name: string): string | undefined {
    if (this.nodes.has(classId(name))) return classId(name);
    const coreKind = CORE_CLASS_KIND[name];
    if (!coreKind) return undefined;
    this.nodes.set(classId(name), externalNode(name, coreKind));
    return classId(name);
  }

  modelClasses(): DeclaredClass[] {
    return [...this.declared.values()].filter((declared) => this.nodes.has(classId(declared.name)));
  }

  classesIn(file: SourceFile): DeclaredClass[] {
    return this.modelClasses().filter((declared) => declared.file === file);
  }

  kindOf(name: string, seen = new Set<string>()): NodeKind | undefined {
    const known = BASE_CLASS_KIND[name] ?? CORE_CLASS_KIND[name];
    if (known) return known;
    const declared = this.declared.get(name);
    if (!declared?.extendsName || seen.has(name)) return undefined;
    seen.add(name);
    return this.kindOf(declared.extendsName, seen);
  }

  private collect(file: SourceFile): void {
    file.ast.forEachChild((statement) => {
      if (!ts.isClassDeclaration(statement) || !statement.name) return;
      const name = statement.name.text;
      this.declared.set(name, { name, extendsName: extendsNameOf(statement), file, declaration: statement });
    });
  }

  private addModelNode(declared: DeclaredClass): void {
    const kind = this.kindOf(declared.name);
    if (!kind) return;
    const { declaration, file } = declared;
    const start = lineOf(file, declaration);
    const end = file.ast.getLineAndCharacterOfPosition(declaration.getEnd()).line + 1;
    this.nodes.set(classId(declared.name), {
      id: classId(declared.name),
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

export function classId(name: string): string {
  return `class:${name}`;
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
