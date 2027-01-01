import { Review, ReviewInput, ReviewProvider, ReviewRefusalReason } from '../domain/review';
import { parseRawReviewResponse, validateReviewResponse } from './validate-output';

export interface RunReviewReviewed {
  kind: 'reviewed';
  review: Review;
}

export interface RunReviewRefused {
  kind: 'refused';
  reason: ReviewRefusalReason;
}

export interface RunReviewUnavailable {
  kind: 'unavailable';
  reason: string;
}

export type RunReviewResult = RunReviewReviewed | RunReviewRefused | RunReviewUnavailable;

const UNPARSEABLE_REASON = 'The provider returned a response that could not be parsed as a review.';

/** Calls the provider with the already token-budgeted input, then validates a completed response. */
export async function runReview(input: ReviewInput, provider: ReviewProvider): Promise<RunReviewResult> {
  const outcome = await provider.review(input);
  if (outcome.kind === 'refused') return { kind: 'refused', reason: outcome.reason };
  if (outcome.kind === 'unavailable') return { kind: 'unavailable', reason: outcome.reason };

  const raw = parseRawReviewResponse(outcome.responseText);
  if (!raw) return { kind: 'unavailable', reason: UNPARSEABLE_REASON };

  const validated = validateReviewResponse(raw, input.atlas);
  const review: Review = {
    ...validated,
    model: outcome.model,
    generatedAt: new Date().toISOString(),
    inputTokens: outcome.inputTokens,
  };
  return { kind: 'reviewed', review };
}
