import { basename, resolve } from 'node:path';
import ts from 'typescript';
import { Atlas, AtlasNode, Finding, RawEdge } from '../domain/model';
import { buildEdges, graphFindings } from '../domain/rules';
import { ClassIndex } from './class-index';
import { classEdges, importsOfTests, readSiteRegistry, registeredElements, testEdges } from './dependencies';
import { buildProgram } from './program';
import { readSourceFiles, SourceFile } from './source-files';
import { textFindings } from './text-smells';

export const TOOL_NAME = '@orieken/saturday-atlas';

export function scanDirectory(root: string): Atlas {
  return buildAtlas(readSourceFiles(root), resolve(root));
}

/** Builds the graph and its findings from parsed files. Pure apart from the timestamp. */
export function buildAtlas(files: SourceFile[], root: string): Atlas {
  const { program, checker } = buildProgram(files);
  reportSyntaxErrors(program, files);
  const index = new ClassIndex(files, checker);
  const registry = readSiteRegistry(index);
  const testIds = new Map(files.filter((file) => file.isTest).map((file) => [file.path, `test:${file.path}`]));
  const testNodes = files.filter((file) => file.isTest).map(testNode);
  testNodes.forEach((node) => index.nodes.set(node.id, node));

  index.modelClasses().forEach((declared) => registeredElements(declared, index.nodes.get(index.idOf(declared))!));
  const rawEdges: RawEdge[] = [
    ...index.modelClasses().flatMap((declared) => classEdges(declared, index, registry)),
    ...files.filter((file) => file.isTest).flatMap((file) => testEdges(file, testIds.get(file.path)!, index, registry)),
    ...files.filter((file) => !file.isTest).flatMap((file) => importsOfTests(file, index, testIds)),
  ];
  const edges = buildEdges(rawEdges, index.nodes);
  const textual = files.flatMap((file) => textFindings(file, index, testIds.get(file.path)));
  const findings = [...graphFindings(edges, index.nodes), ...textual];
  const nodes = pruneIdleTests([...index.nodes.values()], edges, findings);
  return {
    meta: { root: basename(root), generatedAt: new Date().toISOString(), fileCount: files.length, tool: TOOL_NAME },
    nodes,
    edges: edges.filter((edge) => nodes.some((node) => node.id === edge.from)),
    findings: sortFindings(findings),
  };
}

/** A file with a syntax error still contributes whatever the parser recovered; only its path is reported. */
function reportSyntaxErrors(program: ts.Program, files: SourceFile[]): void {
  files.forEach((file) => {
    if (program.getSyntacticDiagnostics(file.ast).length > 0) console.error(`${file.path}: syntax error, continuing with the rest of the suite.`);
  });
}

function testNode(file: SourceFile): AtlasNode {
  return { id: `test:${file.path}`, name: basename(file.path), kind: 'test', file: file.path, line: 1, isExternal: false, elements: [], lineCount: file.lines.length, publicMemberCount: 0 };
}

/** A test file that never touches the site model and has no finding adds only noise. */
function pruneIdleTests(nodes: AtlasNode[], edges: { from: string; to: string }[], findings: Finding[]): AtlasNode[] {
  const active = new Set([...edges.flatMap((edge) => [edge.from, edge.to]), ...findings.flatMap((finding) => finding.nodeIds)]);
  return nodes.filter((node) => node.kind !== 'test' || active.has(node.id));
}

const SEVERITY_ORDER = { error: 0, warning: 1, info: 2 } as const;

function sortFindings(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity] || a.file.localeCompare(b.file) || a.line - b.line);
}
