import { dirname, join, normalize } from 'node:path';
import ts from 'typescript';
import { AtlasNode, RawEdge } from '../domain/model';
import { ClassIndex, DeclaredClass } from './class-index';
import { lineOf, SourceFile } from './source-files';

const REGISTER_CALLS = new Set(['registerPage', 'registerFlow']);
const LOOKUP_CALLS = new Set(['getPage', 'getFlow']);
const EXTEND_CALLS = new Set(['extend']);

/**
 * Names a site gives its pages and flows: `registerPage('cartPage', CartPage)` and the
 * accessor `get cartPage()`. Flows and tests reach classes through these names. Both maps
 * hold resolved node ids, not raw class-name text, so an aliased or re-exported registration
 * target still resolves to the class it actually names.
 */
export interface SiteRegistry {
  byRegisteredName: Map<string, string>;
  byAccessor: Map<string, string>;
}

export function readSiteRegistry(index: ClassIndex): SiteRegistry {
  const registry: SiteRegistry = { byRegisteredName: new Map(), byAccessor: new Map() };
  const sites = index.modelClasses().filter((declared) => index.kindOf(declared.name) === 'site');
  sites.forEach((site) => walk(site.declaration, (node) => recordRegistration(node, registry, index)));
  sites.forEach((site) => recordAccessors(site, index, registry));
  return registry;
}

function recordRegistration(node: ts.Node, registry: SiteRegistry, index: ClassIndex): void {
  const call = callNamed(node, REGISTER_CALLS);
  const [nameArgument, classArgument] = call?.arguments ?? [];
  if (!nameArgument || !classArgument) return;
  if (!ts.isStringLiteralLike(nameArgument) || !ts.isIdentifier(classArgument)) return;
  const id = index.resolve(classArgument);
  if (id) registry.byRegisteredName.set(nameArgument.text, id);
}

function recordAccessors(site: DeclaredClass, index: ClassIndex, registry: SiteRegistry): void {
  for (const member of site.declaration.members) {
    if (!ts.isGetAccessorDeclaration(member) || !ts.isIdentifier(member.name)) continue;
    const target = accessorTarget(member, registry) ?? typeReferenceId(member.type, index);
    if (target) registry.byAccessor.set(member.name.text, target);
  }
}

function accessorTarget(member: ts.GetAccessorDeclaration, registry: SiteRegistry): string | undefined {
  let target: string | undefined;
  walk(member, (node) => {
    const literal = lookupName(node);
    if (literal) target = registry.byRegisteredName.get(literal);
  });
  return target;
}

/** Every reference from a site-model class to another site-model class. */
export function classEdges(declared: DeclaredClass, index: ClassIndex, registry: SiteRegistry): RawEdge[] {
  const from = index.idOf(declared);
  const edges: RawEdge[] = [];
  const add = (to: string | undefined, node: ts.Node, via: string) => {
    if (to) edges.push({ from, to, file: declared.file.path, line: lineOf(declared.file, node), via });
  };
  declared.declaration.members.forEach((member) =>
    walk(member, (node) => {
      if (ts.isIdentifier(node) && !isPropertyName(node)) add(index.resolve(node), node, referenceKind(node));
      const looked = lookupName(node);
      if (looked) add(resolveRegistered(looked, registry), node, 'lookup');
    }),
  );
  return edges;
}

/** Every reference from a test file to the site model, including `site.cartPage` accessors. */
export function testEdges(file: SourceFile, testNodeId: string, index: ClassIndex, registry: SiteRegistry): RawEdge[] {
  const edges: RawEdge[] = [];
  const add = (to: string | undefined, node: ts.Node, via: string) => {
    if (to) edges.push({ from: testNodeId, to, file: file.path, line: lineOf(file, node), via });
  };
  file.ast.statements
    .filter((statement) => !ts.isImportDeclaration(statement))
    .forEach((statement) =>
      walk(statement, (node) => {
        if (ts.isIdentifier(node) && !isPropertyName(node)) add(index.resolve(node), node, referenceKind(node));
        if (ts.isPropertyAccessExpression(node)) add(accessorTargetId(node.name.text, registry), node, `site.${node.name.text}`);
      }),
    );
  return edges;
}

/** A site-model file that imports a test file depends on the test layer. */
export function importsOfTests(file: SourceFile, index: ClassIndex, testIds: Map<string, string>): RawEdge[] {
  const classes = index.classesIn(file);
  return file.ast.statements.filter(ts.isImportDeclaration).flatMap((statement) => {
    const target = resolveImport(file.path, statement.moduleSpecifier, testIds);
    if (!target) return [];
    const line = lineOf(file, statement);
    return classes.map((declared) => ({ from: index.idOf(declared), to: target, file: file.path, line, via: 'import' }));
  });
}

function resolveImport(fromPath: string, specifier: ts.Expression, testIds: Map<string, string>): string | undefined {
  if (!ts.isStringLiteralLike(specifier) || !specifier.text.startsWith('.')) return undefined;
  const base = normalize(join(dirname(fromPath), specifier.text)).split('\\').join('/');
  return testIds.get(base) ?? testIds.get(`${base}.ts`);
}

/** Records each `registerElement(name, Class, selector)` on the page that makes it. */
export function registeredElements(declared: DeclaredClass, node: AtlasNode): void {
  walk(declared.declaration, (candidate) => {
    const call = callNamed(candidate, new Set(['registerElement']));
    const [name, elementClass, selector] = call?.arguments ?? [];
    if (!name || !elementClass || !selector) return;
    node.elements.push({
      name: ts.isStringLiteralLike(name) ? name.text : name.getText(),
      className: elementClass.getText(),
      selector: ts.isStringLiteralLike(selector) ? selector.text : selector.getText(),
      line: lineOf(declared.file, candidate),
    });
  });
}

export interface FixtureDeclaration {
  name: string;
  line: number;
}

/** True if the file calls `<anything>.extend({...})` — the playwright-fixtures preset's detection signal. */
export function callsTestExtend(file: SourceFile): boolean {
  let found = false;
  walk(file.ast, (node) => {
    if (!found && callNamed(node, EXTEND_CALLS)) found = true;
  });
  return found;
}

/** Every fixture entry a `test.extend({ name: ... })` call declares in this file, by its key. */
export function fixtureDeclarations(file: SourceFile): FixtureDeclaration[] {
  const declarations: FixtureDeclaration[] = [];
  walk(file.ast, (node) => {
    const call = callNamed(node, EXTEND_CALLS);
    const [argument] = call?.arguments ?? [];
    if (!argument || !ts.isObjectLiteralExpression(argument)) return;
    argument.properties.forEach((property) => {
      const name = fixturePropertyName(property);
      if (name) declarations.push({ name, line: lineOf(file, property) });
    });
  });
  return declarations;
}

function fixturePropertyName(property: ts.ObjectLiteralElementLike): string | undefined {
  const hasUsableName = ts.isPropertyAssignment(property) || ts.isShorthandPropertyAssignment(property) || ts.isMethodDeclaration(property);
  return hasUsableName && property.name && ts.isIdentifier(property.name) ? property.name.text : undefined;
}

function accessorTargetId(accessor: string, registry: SiteRegistry): string | undefined {
  return registry.byAccessor.get(accessor);
}

function resolveRegistered(name: string, registry: SiteRegistry): string | undefined {
  return registry.byRegisteredName.get(name);
}

function lookupName(node: ts.Node): string | undefined {
  const call = callNamed(node, LOOKUP_CALLS);
  const [argument] = call?.arguments ?? [];
  return argument && ts.isStringLiteralLike(argument) ? argument.text : undefined;
}

function callNamed(node: ts.Node, names: Set<string>): ts.CallExpression | undefined {
  if (!ts.isCallExpression(node)) return undefined;
  const callee = node.expression;
  const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : ts.isIdentifier(callee) ? callee.text : '';
  return names.has(name) ? node : undefined;
}

function typeReferenceId(type: ts.TypeNode | undefined, index: ClassIndex): string | undefined {
  if (!type || !ts.isTypeReferenceNode(type)) return undefined;
  return ts.isIdentifier(type.typeName) ? index.resolve(type.typeName) : undefined;
}

function referenceKind(node: ts.Identifier): string {
  if (ts.isNewExpression(node.parent)) return 'new';
  if (ts.isTypeReferenceNode(node.parent)) return 'type';
  return 'reference';
}

/** `site.cartPage` — the `cartPage` part is a property name, not a class reference. */
function isPropertyName(node: ts.Identifier): boolean {
  const parent = node.parent;
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return true;
  return (ts.isPropertyDeclaration(parent) || ts.isMethodDeclaration(parent) || ts.isPropertyAssignment(parent)) && parent.name === node;
}

function walk(node: ts.Node, visit: (node: ts.Node) => void): void {
  visit(node);
  node.forEachChild((child) => walk(child, visit));
}
