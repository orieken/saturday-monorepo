import { Atlas } from '../domain/model';
import { ReviewInput, ReviewSourceFile, RulesPack } from '../domain/review';

export const MAX_SOURCE_FILES = 40;
const SOURCE_EXTENSIONS = ['.ts', '.js'];

function isSourceExtension(path: string): boolean {
  return SOURCE_EXTENSIONS.some((extension) => path.endsWith(extension));
}

/**
 * The .ts/.js file paths --include-source should send: named in an error finding, most error
 * findings first, ties broken by path ascending, capped at MAX_SOURCE_FILES. Pure — reads only
 * atlas.findings, so cli.ts can read each file's text afterward without this function touching disk.
 */
export function selectSourceFilePaths(atlas: Atlas): string[] {
  const errorCounts = new Map<string, number>();
  for (const finding of atlas.findings) {
    if (finding.severity !== 'error' || !isSourceExtension(finding.file)) continue;
    errorCounts.set(finding.file, (errorCounts.get(finding.file) ?? 0) + 1);
  }
  return [...errorCounts.entries()]
    .sort(([pathA, countA], [pathB, countB]) => countB - countA || pathA.localeCompare(pathB))
    .slice(0, MAX_SOURCE_FILES)
    .map(([path]) => path);
}

/** Assembles the ReviewInput. Pure: sourceFiles is empty unless the caller read and redacted it. */
export function buildReviewInput(atlas: Atlas, rulesPack: RulesPack, sourceFiles: ReviewSourceFile[]): ReviewInput {
  return { atlas, rulesPack, sourceFiles };
}
