import { Atlas } from '../domain/model';
import { RuleStatus, RuleVerdict } from '../domain/review';

export interface RawReviewResponse {
  summary: string;
  verdicts: RuleVerdict[];
  rankedChanges: string[];
}

const STATUSES: RuleStatus[] = ['pass', 'warn', 'fail'];

function isRuleVerdict(value: unknown): value is RuleVerdict {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.ruleId === 'string' &&
    typeof candidate.status === 'string' &&
    STATUSES.includes(candidate.status as RuleStatus) &&
    Array.isArray(candidate.evidence) &&
    candidate.evidence.every((id) => typeof id === 'string')
  );
}

/**
 * Parses the provider's structured-output text into the shape run-review.ts expects. Returns
 * undefined for anything that doesn't match — the SDK's own schema_enforcement_failed stop reason
 * is the first line of defense; this is the second, since that check cannot see our domain types.
 */
export function parseRawReviewResponse(responseText: string): RawReviewResponse | undefined {
  let parsed: unknown;
  try {
    parsed = JSON.parse(responseText);
  } catch {
    return undefined;
  }
  if (typeof parsed !== 'object' || parsed === null) return undefined;
  const candidate = parsed as Record<string, unknown>;
  if (typeof candidate.summary !== 'string') return undefined;
  if (!Array.isArray(candidate.verdicts) || !candidate.verdicts.every(isRuleVerdict)) return undefined;
  if (!Array.isArray(candidate.rankedChanges) || !candidate.rankedChanges.every((change) => typeof change === 'string')) {
    return undefined;
  }
  return { summary: candidate.summary, verdicts: candidate.verdicts, rankedChanges: candidate.rankedChanges };
}

export interface ValidatedReview {
  summary: string;
  verdicts: RuleVerdict[];
  rankedChanges: string[];
  droppedClaimCount: number;
}

/** Drops any claim (verdict) citing a node id absent from the Atlas map, keeping and counting the rest. */
export function validateReviewResponse(raw: RawReviewResponse, atlas: Atlas): ValidatedReview {
  const nodeIds = new Set(atlas.nodes.map((node) => node.id));
  let droppedClaimCount = 0;
  const verdicts = raw.verdicts.filter((verdict) => {
    const isValid = verdict.evidence.every((id) => nodeIds.has(id));
    if (!isValid) droppedClaimCount += 1;
    return isValid;
  });
  return { summary: raw.summary, verdicts, rankedChanges: raw.rankedChanges.slice(0, 3), droppedClaimCount };
}
