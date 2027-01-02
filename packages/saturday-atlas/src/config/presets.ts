import { NodeKind } from '../domain/model';
import { LayerRule, Matcher } from './layer-map';

export type PresetName = 'saturday' | 'page-object' | 'playwright-fixtures';

export interface Preset {
  name: PresetName;
  rules: LayerRule[];
  /** A bare class name with no declaring file in the suite, e.g. `ButtonElement` from saturday-core. */
  externalClasses: Readonly<Record<string, NodeKind>>;
  /** Whether this preset maps every `test.extend` fixture entry to the site layer. */
  isFixtureSite: boolean;
}

function rule(matcher: Matcher, layer: LayerRule['layer'], source: string): LayerRule {
  return { matcher, layer, source };
}

/** Today's behavior, reproduced exactly: a subclass of each saturday-core base class. */
export const SATURDAY_PRESET: Preset = {
  name: 'saturday',
  rules: [
    rule({ kind: 'extends', baseClass: 'BaseSite' }, 'site', "preset:saturday extends 'BaseSite'"),
    rule({ kind: 'extends', baseClass: 'BaseFlow' }, 'flow', "preset:saturday extends 'BaseFlow'"),
    rule({ kind: 'extends', baseClass: 'BasePage' }, 'page', "preset:saturday extends 'BasePage'"),
    rule({ kind: 'extends', baseClass: 'BasePartial' }, 'partial', "preset:saturday extends 'BasePartial'"),
    rule({ kind: 'extends', baseClass: 'BaseElement' }, 'element', "preset:saturday extends 'BaseElement'"),
    rule({ kind: 'extends', baseClass: 'BaseFilter' }, 'filter', "preset:saturday extends 'BaseFilter'"),
  ],
  externalClasses: { ButtonElement: 'element', InputElement: 'element', LinkElement: 'element' },
  isFixtureSite: false,
};

/**
 * Classic page objects. `*Steps` classes do NOT map to the flow layer (settled decision, not
 * reopened here) — Cucumber step-definition files already fall through to the default test path.
 */
export const PAGE_OBJECT_PRESET: Preset = {
  name: 'page-object',
  rules: [
    rule({ kind: 'name', glob: '*Actions' }, 'flow', "preset:page-object name '*Actions'"),
    rule({ kind: 'name', glob: '*Flow' }, 'flow', "preset:page-object name '*Flow'"),
    rule({ kind: 'name', glob: '*Page' }, 'page', "preset:page-object name '*Page'"),
    rule({ kind: 'path', glob: '**/pages/**' }, 'page', "preset:page-object path '**/pages/**'"),
    rule({ kind: 'name', glob: '*Component' }, 'partial', "preset:page-object name '*Component'"),
    rule({ kind: 'name', glob: '*Section' }, 'partial', "preset:page-object name '*Section'"),
    rule({ kind: 'path', glob: '**/components/**' }, 'partial', "preset:page-object path '**/components/**'"),
  ],
  externalClasses: {},
  isFixtureSite: false,
};

/** Playwright's own `test.extend` fixtures standing in for a site; otherwise the same page shapes. */
export const PLAYWRIGHT_FIXTURES_PRESET: Preset = {
  name: 'playwright-fixtures',
  rules: [
    rule({ kind: 'name', glob: '*Flow' }, 'flow', "preset:playwright-fixtures name '*Flow'"),
    rule({ kind: 'name', glob: '*Actions' }, 'flow', "preset:playwright-fixtures name '*Actions'"),
    rule({ kind: 'name', glob: '*Page' }, 'page', "preset:playwright-fixtures name '*Page'"),
    rule({ kind: 'path', glob: '**/pages/**' }, 'page', "preset:playwright-fixtures path '**/pages/**'"),
    rule({ kind: 'name', glob: '*Component' }, 'partial', "preset:playwright-fixtures name '*Component'"),
  ],
  externalClasses: {},
  isFixtureSite: true,
};

export const PRESETS: Readonly<Record<PresetName, Preset>> = {
  saturday: SATURDAY_PRESET,
  'page-object': PAGE_OBJECT_PRESET,
  'playwright-fixtures': PLAYWRIGHT_FIXTURES_PRESET,
};

export const PRESET_NAMES: PresetName[] = Object.keys(PRESETS) as PresetName[];

export function isPresetName(value: string): value is PresetName {
  return (PRESET_NAMES as string[]).includes(value);
}

/** The base-class names the saturday preset recognizes, reused by detect.ts — never re-listed. */
export function saturdayBaseClassNames(): string[] {
  return SATURDAY_PRESET.rules.map((layerRule) => (layerRule.matcher as Extract<Matcher, { kind: 'extends' }>).baseClass);
}
