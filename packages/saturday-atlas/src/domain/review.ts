import { Atlas } from './model';

/** One team-authored or shipped-default document contributing to the rules pack. */
export interface RulesDocument {
  /** Derived from the document's first heading, or its file name when it has none. */
  id: string;
  /** 'default' for a shipped document, or the --rules path it came from. */
  source: string;
  body: string;
}

export type RulesPack = RulesDocument[];

/** Source text for one file selected by --include-source, already redacted. */
export interface ReviewSourceFile {
  path: string;
  text: string;
}

/** Everything a review sends the provider: the full site model, the rules pack, and (optionally) source. */
export interface ReviewInput {
  atlas: Atlas;
  rulesPack: RulesPack;
  sourceFiles: ReviewSourceFile[];
}

export type RuleStatus = 'pass' | 'warn' | 'fail';

/** One claim: a verdict on a single rule id, backed by node ids as evidence. */
export interface RuleVerdict {
  ruleId: string;
  status: RuleStatus;
  evidence: string[];
}

/** The validated, presentation-ready result of a review, carrying everything the panel footer shows. */
export interface Review {
  summary: string;
  verdicts: RuleVerdict[];
  rankedChanges: string[];
  /** How many claims were dropped for citing a node id absent from the Atlas map. */
  droppedClaimCount: number;
  model: string;
  generatedAt: string;
  inputTokens: number;
}

/** The two stop reasons that mean "write the report without a review panel" per the spec. */
export type ReviewRefusalReason = 'refusal' | 'schema_enforcement_failed';

export interface ReviewOutcomeCompleted {
  kind: 'completed';
  /** The provider's raw structured-output text, not yet parsed or validated against the Atlas map. */
  responseText: string;
  model: string;
  inputTokens: number;
}

export interface ReviewOutcomeRefused {
  kind: 'refused';
  reason: ReviewRefusalReason;
}

/** A timeout or any other provider-side error. The Atlas report still gets written, panel-less. */
export interface ReviewOutcomeUnavailable {
  kind: 'unavailable';
  reason: string;
}

export type ReviewOutcome = ReviewOutcomeCompleted | ReviewOutcomeRefused | ReviewOutcomeUnavailable;

/**
 * The port the use-case layer calls through. The adapter resolving it is the only file in the
 * package allowed to import the Anthropic provider SDK — see tests/review-boundary.test.ts.
 *
 * hasCredential() is async, not sync: the SDK's own credential lookup (an `ant auth login` profile
 * on disk) is itself async file I/O, and this port must resolve credentials no other way.
 */
export interface ReviewProvider {
  hasCredential(): Promise<boolean>;
  review(input: ReviewInput): Promise<ReviewOutcome>;
}
