/**
 * The Site-Centric layers, plus 'unmapped' for a class no layer rule placed. A dependency must
 * point from a higher rank to a lower one.
 */
export type NodeKind = 'test' | 'site' | 'flow' | 'page' | 'partial' | 'element' | 'filter' | 'unmapped';

/** Every NodeKind except 'unmapped' — the only kinds a rank, and a verdict, can be computed for. */
export type RankedNodeKind = Exclude<NodeKind, 'unmapped'>;

/** 'unmapped' deliberately has no entry: an unranked lookup must fail loudly, not fall through. */
export const LAYER_RANK: Readonly<Record<RankedNodeKind, number>> = {
  test: 6,
  site: 5,
  flow: 4,
  page: 3,
  partial: 2,
  element: 1,
  filter: 1,
};

export function isRanked(kind: NodeKind): kind is RankedNodeKind {
  return kind !== 'unmapped';
}

export type EdgeVerdict = 'good' | 'sideways' | 'wrong';
export type Severity = 'error' | 'warning' | 'info';

export interface RegisteredElement {
  name: string;
  className: string;
  selector: string;
  line: number;
}

export interface AtlasNode {
  id: string;
  name: string;
  kind: NodeKind;
  file: string;
  line: number;
  isExternal: boolean;
  elements: RegisteredElement[];
  lineCount: number;
  publicMemberCount: number;
  /** The layer rule that placed this node, for the node detail panel. Absent for an unmapped node. */
  placedBy?: string;
  /** A base class this node extends that was excluded from the graph as a shared base class. */
  extends?: string;
}

/** A dependency as the scanner saw it, before the rules judge its direction. */
export interface RawEdge {
  from: string;
  to: string;
  file: string;
  line: number;
  via: string;
}

export interface AtlasEdge {
  id: string;
  from: string;
  to: string;
  verdict: EdgeVerdict;
  count: number;
  file: string;
  line: number;
  via: string[];
}

export interface Finding {
  id: string;
  rule: string;
  severity: Severity;
  message: string;
  nodeIds: string[];
  file: string;
  line: number;
  snippet?: string;
}

export interface Atlas {
  meta: { root: string; generatedAt: string; fileCount: number; tool: string; preset?: string; presetReason?: string };
  nodes: AtlasNode[];
  edges: AtlasEdge[];
  findings: Finding[];
}
