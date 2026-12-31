import { mkdtempSync, mkdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readSourceFiles } from '../src/scan/source-files';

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
});
