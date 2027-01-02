import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { isTestPath, readSourceFiles } from '../src/scan/source-files';

describe('readSourceFiles', () => {
  let outside: string;
  let root: string;

  afterEach(() => {
    rmSync(outside, { recursive: true, force: true });
    rmSync(root, { recursive: true, force: true });
  });

  it('does not follow a symbolic link that resolves outside the scanned root', () => {
    outside = mkdtempSync(join(tmpdir(), 'atlas-outside-'));
    writeFileSync(join(outside, 'secret.page.ts'), `export class SecretPage extends BasePage {}`);

    root = mkdtempSync(join(tmpdir(), 'atlas-root-'));
    mkdirSync(join(root, 'lib'));
    writeFileSync(join(root, 'lib', 'home.page.ts'), `export class HomePage extends BasePage {}`);
    symlinkSync(join(outside, 'secret.page.ts'), join(root, 'lib', 'linked.page.ts'));

    const files = readSourceFiles(root);
    expect(files.map((f) => f.path).sort()).toEqual(['lib/home.page.ts']);
  });

  it('skips a node_modules directory and any non-.ts file', () => {
    root = mkdtempSync(join(tmpdir(), 'atlas-root-'));
    outside = mkdtempSync(join(tmpdir(), 'atlas-unused-'));
    mkdirSync(join(root, 'node_modules'));
    writeFileSync(join(root, 'node_modules', 'ignored.ts'), `export class IgnoredPage extends BasePage {}`);
    writeFileSync(join(root, 'README.md'), `not typescript`);
    writeFileSync(join(root, 'home.page.ts'), `export class HomePage extends BasePage {}`);

    const files = readSourceFiles(root);
    expect(files.map((f) => f.path)).toEqual(['home.page.ts']);
  });

  it('follows a symbolic link whose target stays inside the scanned root', () => {
    root = mkdtempSync(join(tmpdir(), 'atlas-root-'));
    outside = mkdtempSync(join(tmpdir(), 'atlas-unused-'));
    mkdirSync(join(root, 'lib'));
    mkdirSync(join(root, 'shared'));
    writeFileSync(join(root, 'shared', 'base.page.ts'), `export class SharedPage extends BasePage {}`);
    symlinkSync(join(root, 'shared', 'base.page.ts'), join(root, 'lib', 'linked.page.ts'));

    const files = readSourceFiles(root);
    expect(files.map((f) => f.path).sort()).toEqual(['lib/linked.page.ts', 'shared/base.page.ts']);
  });

  it('scans .js, .mjs and .cjs files like .ts, and skips .d.ts/.d.mts/.d.cts declaration files', () => {
    root = mkdtempSync(join(tmpdir(), 'atlas-root-'));
    outside = mkdtempSync(join(tmpdir(), 'atlas-unused-'));
    writeFileSync(join(root, 'a.js'), `export class APage {}`);
    writeFileSync(join(root, 'b.mjs'), `export class BPage {}`);
    writeFileSync(join(root, 'c.cjs'), `export class CPage {}`);
    writeFileSync(join(root, 'a.d.ts'), `export declare class APage {}`);
    writeFileSync(join(root, 'b.d.mts'), `export declare class BPage {}`);
    writeFileSync(join(root, 'c.d.cts'), `export declare class CPage {}`);

    const files = readSourceFiles(root);
    expect(files.map((f) => f.path).sort()).toEqual(['a.js', 'b.mjs', 'c.cjs']);
  });

  it('skips build and node_modules/dist/coverage anywhere, but only skips cypress/downloads|videos|screenshots under a cypress/ parent', () => {
    root = mkdtempSync(join(tmpdir(), 'atlas-root-'));
    outside = mkdtempSync(join(tmpdir(), 'atlas-unused-'));
    mkdirSync(join(root, 'build'));
    writeFileSync(join(root, 'build', 'ignored.ts'), `export class Ignored {}`);
    mkdirSync(join(root, 'cypress', 'videos'), { recursive: true });
    writeFileSync(join(root, 'cypress', 'videos', 'ignored.ts'), `export class IgnoredVideo {}`);
    mkdirSync(join(root, 'cypress', 'e2e'), { recursive: true });
    writeFileSync(join(root, 'cypress', 'e2e', 'login.cy.ts'), `export class LoginSpec {}`);
    mkdirSync(join(root, 'videos'));
    writeFileSync(join(root, 'videos', 'kept.ts'), `export class KeptVideoLike {}`);

    const files = readSourceFiles(root);
    expect(files.map((f) => f.path).sort()).toEqual(['cypress/e2e/login.cy.ts', 'videos/kept.ts']);
  });
});

describe('isTestPath', () => {
  it.each([
    'test/specs/checkout.e2e.ts',
    'cypress/e2e/login.cy.js',
    'lib/login.cy.mjs',
    'features/step_definitions/login.steps.ts',
    'features/support/world.ts',
    'tests/x.spec.ts',
    'tests/x.test.ts',
  ])('treats %s as a test file', (path) => {
    expect(isTestPath(path)).toBe(true);
  });

  it.each([
    'lib/x.page.ts',
    'videos/kept.ts',
    'lib/elements/price-tag.element.ts',
  ])('does not treat %s as a test file', (path) => {
    expect(isTestPath(path)).toBe(false);
  });
});
