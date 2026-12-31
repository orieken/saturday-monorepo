import { describe, expect, it, vi } from 'vitest';
import { LayerMap, LayerRule, ResolutionSubject } from '../src/config/layer-map';

function subject(overrides: Partial<ResolutionSubject> = {}): ResolutionSubject {
  return { name: 'CartPage', path: 'lib/pages/cart.page.ts', extendsChain: [], ...overrides };
}

const presetRule: LayerRule = { matcher: { kind: 'name', glob: '*Page' }, layer: 'page', source: "preset:test name '*Page'" };

describe('LayerMap.resolve', () => {
  it('applies a layers rule before the preset rule when both match, and names which one', () => {
    const userRule: LayerRule = { matcher: { kind: 'name', glob: '*Page' }, layer: 'partial', source: "layers[0] (name '*Page')" };
    const map = new LayerMap({ userRules: [userRule], presetRules: [presetRule], externalClasses: {}, isFixtureSite: false });
    expect(map.resolve(subject())).toEqual({ layer: 'partial', placedBy: "layers[0] (name '*Page')" });
  });

  it('falls back to the preset rule when no layers rule matches', () => {
    const map = new LayerMap({ userRules: [], presetRules: [presetRule], externalClasses: {}, isFixtureSite: false });
    expect(map.resolve(subject())).toEqual({ layer: 'page', placedBy: "preset:test name '*Page'" });
  });

  it('falls back to the default test-path rule when neither layers nor preset rules match', () => {
    const map = new LayerMap({ userRules: [], presetRules: [presetRule], externalClasses: {}, isFixtureSite: false });
    expect(map.resolve(subject({ name: 'CheckoutSteps', path: 'features/step_definitions/checkout.steps.ts' }))).toEqual({
      layer: 'test',
      placedBy: 'default test path',
    });
  });

  it('leaves a class unmapped when nothing matches', () => {
    const map = new LayerMap({ userRules: [], presetRules: [presetRule], externalClasses: {}, isFixtureSite: false });
    expect(map.resolve(subject({ name: 'Logger', path: 'lib/logger.ts' }))).toEqual({ layer: 'unmapped' });
  });

  it('resolves an extends matcher against the full transitive chain, not just the immediate parent', () => {
    const extendsRule: LayerRule = { matcher: { kind: 'extends', baseClass: 'BasePage' }, layer: 'page', source: "preset:saturday extends 'BasePage'" };
    const map = new LayerMap({ userRules: [], presetRules: [extendsRule], externalClasses: {}, isFixtureSite: false });
    expect(map.resolve(subject({ extendsChain: ['FancyPage', 'BasePage'] }))).toEqual({ layer: 'page', placedBy: "preset:saturday extends 'BasePage'" });
  });

  it('a layers rule assigning the test layer overrides the default test-path rule', () => {
    const userRule: LayerRule = { matcher: { kind: 'path', glob: '**/legacy/**' }, layer: 'test', source: "layers[0] (path '**/legacy/**')" };
    const map = new LayerMap({ userRules: [userRule], presetRules: [], externalClasses: {}, isFixtureSite: false });
    expect(map.resolve(subject({ name: 'LegacyHarness', path: 'lib/legacy/harness.ts' })).layer).toBe('test');
  });
});

describe('LayerMap.resolveFixture', () => {
  it('maps a fixture entry to the site layer only when the preset supports it', () => {
    const fixtureMap = new LayerMap({ userRules: [], presetRules: [], externalClasses: {}, isFixtureSite: true });
    expect(fixtureMap.resolveFixture('shop')).toEqual({ layer: 'site', placedBy: "preset fixture 'shop'" });

    const nonFixtureMap = new LayerMap({ userRules: [], presetRules: [], externalClasses: {}, isFixtureSite: false });
    expect(nonFixtureMap.resolveFixture('shop')).toEqual({ layer: 'unmapped' });
  });
});

describe('LayerMap.warnUnmatchedUserRules', () => {
  it('warns once per layers rule that matched no class, and never for a preset rule', () => {
    const matchedRule: LayerRule = { matcher: { kind: 'name', glob: '*Page' }, layer: 'page', source: "layers[0] (name '*Page')" };
    const unmatchedRule: LayerRule = { matcher: { kind: 'name', glob: '*NothingMatchesThis' }, layer: 'flow', source: "layers[1] (name '*NothingMatchesThis')" };
    const map = new LayerMap({ userRules: [matchedRule, unmatchedRule], presetRules: [], externalClasses: {}, isFixtureSite: false });
    map.resolve(subject());

    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    map.warnUnmatchedUserRules();
    expect(spy).toHaveBeenCalledTimes(1);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining("layers[1] (name '*NothingMatchesThis')"));
    spy.mockRestore();
  });
});
