import { AtlasEdge, AtlasNode, EdgeVerdict, Finding, isRanked, LAYER_RANK, RankedNodeKind, RawEdge } from './model';

export const GOD_PAGE_MEMBER_LIMIT = 20;
export const GOD_PAGE_LINE_LIMIT = 200;
const UNMAPPED_NAME_LIMIT = 8;

/** Judges one dependency by the layers at its two ends. An unmapped node has no rank to judge. */
export function judgeDirection(from: RankedNodeKind, to: RankedNodeKind): EdgeVerdict {
  if (to === 'test') return 'wrong';
  const fromRank = LAYER_RANK[from];
  const toRank = LAYER_RANK[to];
  if (fromRank > toRank) return 'good';
  if (fromRank < toRank) return 'wrong';
  const isFlowComposingFlow = from === 'flow' && to === 'flow';
  return isFlowComposingFlow ? 'good' : 'sideways';
}

/**
 * Merges repeated references between the same two nodes and judges each pair once. An edge
 * touching an unmapped node is dropped here — it gets no verdict and produces no finding.
 */
export function buildEdges(rawEdges: RawEdge[], nodes: Map<string, AtlasNode>): AtlasEdge[] {
  const merged = new Map<string, AtlasEdge>();
  for (const raw of rawEdges) {
    const from = nodes.get(raw.from);
    const to = nodes.get(raw.to);
    if (!from || !to || from.id === to.id) continue;
    if (from.kind === 'test' && to.kind === 'test') continue;
    if (!isRanked(from.kind) || !isRanked(to.kind)) continue;
    mergeEdge(merged, raw, judgeDirection(from.kind, to.kind));
  }
  return [...merged.values()];
}

function mergeEdge(merged: Map<string, AtlasEdge>, raw: RawEdge, verdict: EdgeVerdict): void {
  const id = `${raw.from}->${raw.to}`;
  const existing = merged.get(id);
  if (!existing) {
    merged.set(id, { id, from: raw.from, to: raw.to, verdict, count: 1, file: raw.file, line: raw.line, via: [raw.via] });
    return;
  }
  existing.count += 1;
  if (!existing.via.includes(raw.via)) existing.via.push(raw.via);
}

export function directionFindings(edges: AtlasEdge[], nodes: Map<string, AtlasNode>): Finding[] {
  return edges
    .filter((edge) => edge.verdict !== 'good')
    .map((edge) => describeDirectionFinding(edge, nodes));
}

function describeDirectionFinding(edge: AtlasEdge, nodes: Map<string, AtlasNode>): Finding {
  const from = nodes.get(edge.from)!;
  const to = nodes.get(edge.to)!;
  const isWrong = edge.verdict === 'wrong';
  const message = isWrong
    ? `${from.kind} ${from.name} depends on ${to.kind} ${to.name}, a higher layer.`
    : `${from.kind} ${from.name} depends on ${to.kind} ${to.name} in the same layer. Move the hand-off into a flow.`;
  return {
    id: `${isWrong ? 'wrong-direction' : 'sideways'}:${edge.id}`,
    rule: isWrong ? 'wrong-direction' : 'sideways',
    severity: isWrong ? 'error' : 'warning',
    message,
    nodeIds: [edge.from, edge.to],
    file: edge.file,
    line: edge.line,
  };
}

/** Reports every group of site-model classes that depend on each other in a loop. */
export function cycleFindings(edges: AtlasEdge[], nodes: Map<string, AtlasNode>): Finding[] {
  const modelEdges = edges.filter((edge) => nodes.get(edge.from)?.kind !== 'test');
  return stronglyConnected(modelEdges)
    .filter((group) => group.length > 1)
    .map((group) => {
      const first = nodes.get(group[0])!;
      const names = group.map((id) => nodes.get(id)!.name).join(' ⇄ ');
      return {
        id: `cycle:${group.join('|')}`,
        rule: 'cycle',
        severity: 'error' as const,
        message: `Dependency cycle: ${names}.`,
        nodeIds: group,
        file: first.file,
        line: first.line,
      };
    });
}

/** Tarjan's algorithm, iterative over an adjacency list. */
export function stronglyConnected(edges: Pick<AtlasEdge, 'from' | 'to'>[]): string[][] {
  const adjacency = new Map<string, string[]>();
  for (const { from, to } of edges) {
    adjacency.set(from, [...(adjacency.get(from) ?? []), to]);
    if (!adjacency.has(to)) adjacency.set(to, []);
  }
  const state = { index: 0, indices: new Map<string, number>(), low: new Map<string, number>(), stack: [] as string[], onStack: new Set<string>(), groups: [] as string[][] };
  for (const node of adjacency.keys()) {
    if (!state.indices.has(node)) visit(node, adjacency, state);
  }
  return state.groups;
}

interface TarjanState {
  index: number;
  indices: Map<string, number>;
  low: Map<string, number>;
  stack: string[];
  onStack: Set<string>;
  groups: string[][];
}

function visit(node: string, adjacency: Map<string, string[]>, state: TarjanState): void {
  state.indices.set(node, state.index);
  state.low.set(node, state.index);
  state.index += 1;
  state.stack.push(node);
  state.onStack.add(node);
  for (const next of adjacency.get(node) ?? []) {
    if (!state.indices.has(next)) {
      visit(next, adjacency, state);
      state.low.set(node, Math.min(state.low.get(node)!, state.low.get(next)!));
    } else if (state.onStack.has(next)) {
      state.low.set(node, Math.min(state.low.get(node)!, state.indices.get(next)!));
    }
  }
  if (state.low.get(node) === state.indices.get(node)) state.groups.push(popGroup(node, state));
}

function popGroup(root: string, state: TarjanState): string[] {
  const group: string[] = [];
  let member: string | undefined;
  do {
    member = state.stack.pop()!;
    state.onStack.delete(member);
    group.push(member);
  } while (member !== root);
  return group.reverse();
}

/** A page that no test and no flow reaches is dead weight, or a missing scenario. */
export function unusedPageFindings(edges: AtlasEdge[], nodes: Map<string, AtlasNode>): Finding[] {
  const reached = new Set(
    edges
      .filter((edge) => ['test', 'flow'].includes(nodes.get(edge.from)!.kind))
      .map((edge) => edge.to),
  );
  return [...nodes.values()]
    .filter((node) => node.kind === 'page' && !node.isExternal && !reached.has(node.id))
    .map((node) => ({
      id: `unused-page:${node.id}`,
      rule: 'unused-page',
      severity: 'info' as const,
      message: `No test or flow reaches ${node.name}. Delete it, or add a scenario that uses it.`,
      nodeIds: [node.id],
      file: node.file,
      line: node.line,
    }));
}

export function godPageFindings(nodes: Map<string, AtlasNode>): Finding[] {
  return [...nodes.values()]
    .filter((node) => node.kind === 'page')
    .filter((node) => node.publicMemberCount > GOD_PAGE_MEMBER_LIMIT || node.lineCount > GOD_PAGE_LINE_LIMIT)
    .map((node) => ({
      id: `god-page:${node.id}`,
      rule: 'god-page',
      severity: 'warning' as const,
      message: `${node.name} has ${node.publicMemberCount} public members over ${node.lineCount} lines. Split it into partials or smaller pages.`,
      nodeIds: [node.id],
      file: node.file,
      line: node.line,
    }));
}

/** One info finding naming every class no layer rule placed, capped to the first 8 names. */
export function unmappedClassFindings(nodes: Map<string, AtlasNode>): Finding[] {
  const unmapped = [...nodes.values()].filter((node) => node.kind === 'unmapped');
  if (unmapped.length === 0) return [];
  const first = unmapped[0];
  const names = unmapped.slice(0, UNMAPPED_NAME_LIMIT).map((node) => node.name).join(', ');
  return [{
    id: `unmapped-classes:${first.id}`,
    rule: 'unmapped-classes',
    severity: 'info' as const,
    message: `${unmapped.length} class(es) have no layer: ${names}.`,
    nodeIds: unmapped.map((node) => node.id),
    file: first.file,
    line: first.line,
  }];
}

/** Runs every graph rule. Text rules (bypassing the model, hard waits) come from the scanner. */
export function graphFindings(edges: AtlasEdge[], nodes: Map<string, AtlasNode>): Finding[] {
  return [
    ...directionFindings(edges, nodes),
    ...cycleFindings(edges, nodes),
    ...unusedPageFindings(edges, nodes),
    ...godPageFindings(nodes),
    ...unmappedClassFindings(nodes),
  ];
}
