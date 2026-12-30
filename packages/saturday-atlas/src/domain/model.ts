/** The Site-Centric layers. A dependency must point from a higher rank to a lower one. */
export type NodeKind = 'test' | 'site' | 'flow' | 'page' | 'partial' | 'element' | 'filter';

export const LAYER_RANK: Readonly<Record<NodeKind, number>> = {
  test: 6,
  site: 5,
  flow: 4,
  page: 3,
  partial: 2,
  element: 1,
  filter: 1,
};

/** Base classes from @orieken/saturday-core and the layer a subclass of each belongs to. */
export const BASE_CLASS_KIND: Readonly<Record<string, NodeKind>> = {
  BaseSite: 'site',
  BaseFlow: 'flow',
  BasePage: 'page',
  BasePartial: 'partial',
  BaseElement: 'element',
  BaseFilter: 'filter',
};

/** Concrete classes that saturday-core ships, so a suite can use them without declaring them. */
export const CORE_CLASS_KIND: Readonly<Record<string, NodeKind>> = {
  ButtonElement: 'element',
  InputElement: 'element',
  LinkElement: 'element',
};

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
  meta: { root: string; generatedAt: string; fileCount: number; tool: string };
  nodes: AtlasNode[];
  edges: AtlasEdge[];
  findings: Finding[];
}
