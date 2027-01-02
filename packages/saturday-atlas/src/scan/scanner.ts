import { existsSync, readFileSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import ts from 'typescript';
import { Atlas, AtlasNode, Finding, RawEdge } from '../domain/model';
import { buildEdges, graphFindings } from '../domain/rules';
import { detectPreset } from '../config/detect';
import { LayerMap } from '../config/layer-map';
import { PRESETS, PRESET_NAMES, PresetName, isPresetName } from '../config/presets';
import { ConfigError } from '../config/matchers';
import { ParsedConfig, parseConfig } from '../config/schema';
import { ClassIndex, fixtureNodeId, testNodeId } from './class-index';
import { classEdges, fixtureDeclarations, importsOfTests, readSiteRegistry, registeredElements, testEdges } from './dependencies';
import { buildProgram } from './program';
import { readSourceFiles, SourceFile } from './source-files';
import { textFindings } from './text-smells';

export const TOOL_NAME = '@orieken/saturday-atlas';

export interface ScanOptions {
  presetOverride?: string;
}

export function scanDirectory(root: string, options: ScanOptions = {}): Atlas {
  return buildAtlas(readSourceFiles(root), resolve(root), options);
}

/** Builds the graph and its findings from parsed files. Pure apart from the timestamp. */
export function buildAtlas(files: SourceFile[], root: string, options: ScanOptions = {}): Atlas {
  const { program, checker } = buildProgram(files);
  reportSyntaxErrors(program, files);
  const { layerMap, presetName, presetReason } = resolveLayering(root, files, options);
  const index = new ClassIndex(files, checker, layerMap);
  const registry = readSiteRegistry(index);
  const testIds = new Map(files.filter((file) => file.isTest).map((file) => [file.path, testNodeId(file.path)]));
  const testNodes = files.filter((file) => file.isTest).map(testNode);
  testNodes.forEach((node) => index.nodes.set(node.id, node));
  fixtureNodesIn(files, layerMap).forEach((node) => index.nodes.set(node.id, node));
  layerMap.warnUnmatchedUserRules();

  index.modelClasses().forEach((declared) => {
    const node = index.nodes.get(index.idOf(declared));
    if (node) registeredElements(declared, node);
  });
  const rawEdges: RawEdge[] = [
    ...index.modelClasses().flatMap((declared) => classEdges(declared, index, registry)),
    ...files.filter((file) => file.isTest).flatMap((file) => testEdges(file, testIds.get(file.path)!, index, registry)),
    ...files.filter((file) => !file.isTest).flatMap((file) => importsOfTests(file, index, testIds)),
  ];
  const edges = buildEdges(rawEdges, index.nodes);
  const hasModelClasses = [...index.nodes.values()].some((node) => ['site', 'flow', 'page'].includes(node.kind));
  const textual = files.flatMap((file) => textFindings(file, index, testIds.get(file.path), hasModelClasses));
  const findings = [...graphFindings(edges, index.nodes), ...textual];
  const nodes = pruneIdleTests([...index.nodes.values()], edges, findings);
  return {
    meta: { root: basename(root), generatedAt: new Date().toISOString(), fileCount: files.length, tool: TOOL_NAME, preset: presetName, presetReason },
    nodes,
    edges: edges.filter((edge) => nodes.some((node) => node.id === edge.from)),
    findings: sortFindings(findings),
  };
}

interface Layering {
  layerMap: LayerMap;
  presetName: PresetName;
  presetReason: string;
}

/** File preset -> `--preset` flag -> auto-detection, built once per scan, not once per class. */
function resolveLayering(root: string, files: SourceFile[], options: ScanOptions): Layering {
  const config = loadConfig(root);
  const { presetName, presetReason } = resolvePresetName(config, files, options);
  const preset = PRESETS[presetName];
  const layerMap = new LayerMap({
    userRules: config.layers,
    presetRules: preset.rules,
    externalClasses: preset.externalClasses,
    isFixtureSite: preset.isFixtureSite,
  });
  return { layerMap, presetName, presetReason };
}

function loadConfig(root: string): ParsedConfig {
  const configPath = join(root, 'atlas.config.json');
  if (!existsSync(configPath)) return { layers: [] };
  return parseConfig(readFileSync(configPath, 'utf8'));
}

function resolvePresetName(config: ParsedConfig, files: SourceFile[], options: ScanOptions): { presetName: PresetName; presetReason: string } {
  if (options.presetOverride) {
    if (!isPresetName(options.presetOverride)) {
      throw new ConfigError(`--preset must be one of ${PRESET_NAMES.join(', ')}, not '${options.presetOverride}'.`);
    }
    return { presetName: options.presetOverride, presetReason: 'from --preset flag' };
  }
  if (config.preset) return { presetName: config.preset, presetReason: 'from atlas.config.json' };
  const detection = detectPreset(files);
  return { presetName: detection.preset, presetReason: detection.reason };
}

function fixtureNodesIn(files: SourceFile[], layerMap: LayerMap): AtlasNode[] {
  if (!layerMap.isFixtureSite) return [];
  return files.flatMap((file) => fixtureDeclarations(file).map((fixture) => fixtureNode(file, fixture, layerMap)));
}

function fixtureNode(file: SourceFile, fixture: { name: string; line: number }, layerMap: LayerMap): AtlasNode {
  const resolution = layerMap.resolveFixture(fixture.name);
  return {
    id: fixtureNodeId(file.path, fixture.name),
    name: fixture.name,
    kind: resolution.layer,
    file: file.path,
    line: fixture.line,
    isExternal: false,
    elements: [],
    lineCount: 0,
    publicMemberCount: 0,
    placedBy: resolution.placedBy,
  };
}

/** A file with a syntax error still contributes whatever the parser recovered; only its path is reported. */
function reportSyntaxErrors(program: ts.Program, files: SourceFile[]): void {
  files.forEach((file) => {
    if (program.getSyntacticDiagnostics(file.ast).length > 0) console.error(`${file.path}: syntax error, continuing with the rest of the suite.`);
  });
}

function testNode(file: SourceFile): AtlasNode {
  return { id: testNodeId(file.path), name: basename(file.path), kind: 'test', file: file.path, line: 1, isExternal: false, elements: [], lineCount: file.lines.length, publicMemberCount: 0 };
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
