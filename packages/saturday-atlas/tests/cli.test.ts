import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { main } from '../src/cli';

describe('cli main()', () => {
  let dir: string;
  let out: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'atlas-cli-'));
    out = join(dir, 'atlas.html');
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('exits 2 and writes no file for an unknown --fail-on value', () => {
    const code = main(['scan', dir, '--out', out, '--fail-on', 'nonsense']);
    expect(code).toBe(2);
    expect(existsSync(out)).toBe(false);
  });

  it('exits 2 and writes no file when the scanned directory does not exist', () => {
    const missing = join(dir, 'does-not-exist');
    const code = main(['scan', missing, '--out', out]);
    expect(code).toBe(2);
    expect(existsSync(out)).toBe(false);
  });

  it('exits 0 and writes the html file for a clean, empty directory', () => {
    const code = main(['scan', dir, '--out', out]);
    expect(code).toBe(0);
    expect(existsSync(out)).toBe(true);
  });

  it('writes an empty map (no nodes, edges or findings) for a directory with no Saturday classes', () => {
    const jsonOut = join(dir, 'atlas.json');
    const code = main(['scan', dir, '--out', out, '--json', jsonOut]);
    expect(code).toBe(0);
    const atlas = JSON.parse(readFileSync(jsonOut, 'utf8'));
    expect(atlas.nodes).toEqual([]);
    expect(atlas.edges).toEqual([]);
    expect(atlas.findings).toEqual([]);
  });

  it('writes exactly one HTML file at the given --out path', () => {
    const code = main(['scan', dir, '--out', out]);
    expect(code).toBe(0);
    expect(readdirSync(dir)).toEqual([basenameOf(out)]);
  });

  it('exits 1 when --fail-on warning matches a warning-severity finding', () => {
    writeFileSync(
      join(dir, 'y.page.ts'),
      "import assert from 'node:assert';\nexport class YPage extends BasePage {}\n",
    );
    const code = main(['scan', dir, '--out', out, '--fail-on', 'warning']);
    expect(code).toBe(1);
    expect(existsSync(out)).toBe(true);
  });

  it('exits 1 when --fail-on error matches an error-severity finding', () => {
    writeFileSync(
      join(dir, 'bypass.spec.ts'),
      "test('t', async ({ page }) => { await page.locator('x').click(); });\n",
    );
    const code = main(['scan', dir, '--out', out, '--fail-on', 'error']);
    expect(code).toBe(1);
  });

  it('does not exit 1 under --fail-on error when only a warning-severity finding exists', () => {
    writeFileSync(
      join(dir, 'y.page.ts'),
      "import assert from 'node:assert';\nexport class YPage extends BasePage {}\n",
    );
    const code = main(['scan', dir, '--out', out, '--fail-on', 'error']);
    expect(code).toBe(0);
  });

  it('writes a JSON file whose top-level keys are exactly meta, nodes, edges and findings', () => {
    const jsonOut = join(dir, 'atlas.json');
    const code = main(['scan', dir, '--out', out, '--json', jsonOut]);
    expect(code).toBe(0);
    const atlas = JSON.parse(readFileSync(jsonOut, 'utf8'));
    expect(Object.keys(atlas).sort()).toEqual(['edges', 'findings', 'meta', 'nodes']);
  });
});

function basenameOf(path: string): string {
  return path.split('/').pop()!;
}
