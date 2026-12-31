import { isTestPath } from '../scan/source-files';
import { NodeKind, RankedNodeKind } from '../domain/model';
import { matchGlob } from './matchers';

/** A layer rule's condition: a transitive base-class name, or a glob over the class name or path. */
export type Matcher = { kind: 'extends'; baseClass: string } | { kind: 'name'; glob: string } | { kind: 'path'; glob: string };

/** One entry of a layer map: a matcher and the layer it assigns, plus a human label for 'placedBy'. */
export interface LayerRule {
  matcher: Matcher;
  layer: RankedNodeKind;
  source: string;
}

/** What a layer rule is evaluated against: a declared class and (if locally resolvable) its ancestry. */
export interface ResolutionSubject {
  name: string;
  path: string;
  /** This class's ancestor names, nearest first, as far as the suite's own declarations reach. */
  extendsChain: string[];
}

export interface Resolution {
  layer: NodeKind;
  placedBy?: string;
}

export interface LayerMapOptions {
  userRules: LayerRule[];
  presetRules: LayerRule[];
  externalClasses: Readonly<Record<string, NodeKind>>;
  isFixtureSite: boolean;
}

const DEFAULT_TEST_RULE_SOURCE = 'default test path';

/**
 * Resolves a class (or, for the playwright-fixtures preset, a `test.extend` fixture) to a layer.
 * Evaluates `layers` rules from atlas.config.json first, then the active preset's own rules, then
 * the default test-path rule — first match wins. Built once per scan, not once per class.
 */
export class LayerMap {
  private readonly userRules: LayerRule[];
  private readonly presetRules: LayerRule[];
  readonly externalClasses: Readonly<Record<string, NodeKind>>;
  readonly isFixtureSite: boolean;
  private readonly matchedUserRules = new Set<LayerRule>();

  constructor(options: LayerMapOptions) {
    this.userRules = options.userRules;
    this.presetRules = options.presetRules;
    this.externalClasses = options.externalClasses;
    this.isFixtureSite = options.isFixtureSite;
  }

  resolve(subject: ResolutionSubject): Resolution {
    const fromUser = this.firstMatch(this.userRules, subject, true);
    if (fromUser) return fromUser;
    const fromPreset = this.firstMatch(this.presetRules, subject, false);
    if (fromPreset) return fromPreset;
    if (isTestPath(subject.path)) return { layer: 'test', placedBy: DEFAULT_TEST_RULE_SOURCE };
    return { layer: 'unmapped' };
  }

  /** The playwright-fixtures preset maps every `test.extend` fixture entry to the site layer. */
  resolveFixture(name: string): Resolution {
    if (!this.isFixtureSite) return { layer: 'unmapped' };
    return { layer: 'site', placedBy: `preset fixture '${name}'` };
  }

  /** Warns once, to stderr, for each user-authored layers rule that matched nothing in the suite. */
  warnUnmatchedUserRules(): void {
    this.userRules
      .filter((rule) => !this.matchedUserRules.has(rule))
      .forEach((rule) => console.error(`atlas.config.json: ${rule.source} matched no class.`));
  }

  private firstMatch(rules: LayerRule[], subject: ResolutionSubject, isUserRule: boolean): Resolution | undefined {
    for (const rule of rules) {
      if (!matches(rule.matcher, subject)) continue;
      if (isUserRule) this.matchedUserRules.add(rule);
      return { layer: rule.layer, placedBy: rule.source };
    }
    return undefined;
  }
}

function matches(matcher: Matcher, subject: ResolutionSubject): boolean {
  if (matcher.kind === 'extends') return subject.extendsChain.includes(matcher.baseClass);
  if (matcher.kind === 'name') return matchGlob(matcher.glob, subject.name);
  return matchGlob(matcher.glob, subject.path);
}
