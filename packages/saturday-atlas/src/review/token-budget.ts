import { ReviewInput } from '../domain/review';

export const DEFAULT_MAX_INPUT_TOKENS = 150_000;

/**
 * A local, offline estimate (chars ÷ 4) — never the provider's remote token-counting endpoint.
 * Using that endpoint here would make `review --dry-run` and `scan` make a network call, breaking
 * their own zero-network-request fitness function, and would need a credential --dry-run must not
 * require. The same estimator is used for the ceiling check and for every printed count, so the
 * number --dry-run prints always matches what a real send would have enforced.
 */
export function estimateTokens(text: string): number {
  return Math.ceil(text.length / 4);
}

export interface TokenBudgetOk {
  kind: 'ok';
  input: ReviewInput;
  tokenCount: number;
}

export interface TokenBudgetExceeded {
  kind: 'exceeded';
  largestPart: string;
}

export type TokenBudgetResult = TokenBudgetOk | TokenBudgetExceeded;

interface PartTokenCounts {
  siteModelTokens: number;
  edgeCosts: Map<string, number>;
  edgesTotal: number;
  findingsTokens: number;
  rulesPackTokens: number;
  sourceFilesTokens: number;
}

/** Each edge's token cost is computed once here, so the drop loop below can subtract rather than re-estimate. */
function countParts(input: ReviewInput): PartTokenCounts {
  const edgeCosts = new Map(input.atlas.edges.map((edge) => [edge.id, estimateTokens(JSON.stringify(edge))]));
  return {
    siteModelTokens: estimateTokens(JSON.stringify(input.atlas.meta) + JSON.stringify(input.atlas.nodes)),
    edgeCosts,
    edgesTotal: [...edgeCosts.values()].reduce((sum, cost) => sum + cost, 0),
    findingsTokens: estimateTokens(JSON.stringify(input.atlas.findings)),
    rulesPackTokens: estimateTokens(input.rulesPack.map((doc) => doc.body).join('\n')),
    sourceFilesTokens: estimateTokens(input.sourceFiles.map((file) => file.text).join('\n')),
  };
}

/** Drops green edges (id order, ascending) until under the ceiling or none remain. O(edges), not O(edges²). */
function dropGreenEdges(
  input: ReviewInput,
  edgeCosts: Map<string, number>,
  startingTotal: number,
  maxInputTokens: number,
): { dropped: Set<string>; total: number } {
  const dropped = new Set<string>();
  const greenEdgeIds = input.atlas.edges.filter((edge) => edge.verdict === 'good').map((edge) => edge.id).sort();
  let total = startingTotal;
  for (const id of greenEdgeIds) {
    if (total <= maxInputTokens) break;
    total -= edgeCosts.get(id)!;
    dropped.add(id);
  }
  return { dropped, total };
}

function nameLargestPart(counts: PartTokenCounts, remainingEdgesTotal: number): string {
  const parts: [string, number][] = [
    ['site model', counts.siteModelTokens + remainingEdgesTotal],
    ['findings', counts.findingsTokens],
    ['rules pack', counts.rulesPackTokens],
    ['source files', counts.sourceFilesTokens],
  ];
  return parts.reduce((largestSoFar, part) => (part[1] > largestSoFar[1] ? part : largestSoFar))[0];
}

/**
 * Above maxInputTokens, drops green edges first (deterministic order: edge id, ascending). Each
 * edge's token cost is computed once up front and subtracted as it is dropped, so this is O(edges)
 * rather than re-estimating the whole remaining input after every single removal.
 */
export function applyTokenBudget(input: ReviewInput, maxInputTokens: number): TokenBudgetResult {
  const counts = countParts(input);
  const startingTotal = counts.siteModelTokens + counts.edgesTotal + counts.findingsTokens + counts.rulesPackTokens + counts.sourceFilesTokens;
  if (startingTotal <= maxInputTokens) return { kind: 'ok', input, tokenCount: startingTotal };

  const { dropped, total } = dropGreenEdges(input, counts.edgeCosts, startingTotal, maxInputTokens);
  if (total <= maxInputTokens) {
    const edges = input.atlas.edges.filter((edge) => !dropped.has(edge.id));
    return { kind: 'ok', input: { ...input, atlas: { ...input.atlas, edges } }, tokenCount: total };
  }

  const droppedTotal = [...dropped].reduce((sum, id) => sum + counts.edgeCosts.get(id)!, 0);
  return { kind: 'exceeded', largestPart: nameLargestPart(counts, counts.edgesTotal - droppedTotal) };
}
