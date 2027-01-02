import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { main } from '../src/cli';

describe('cli main() __metadata subcommand', () => {
  it('prints exactly one JSON object matching the plugin handshake schema and exits 0', () => {
    const writes: string[] = [];
    const spy = vi.spyOn(process.stdout, 'write').mockImplementation((chunk: unknown) => {
      writes.push(String(chunk));
      return true;
    });
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const code = main(['__metadata']);

    spy.mockRestore();
    logSpy.mockRestore();
    errorSpy.mockRestore();

    expect(code).toBe(0);
    expect(writes).toHaveLength(1);
    expect(logSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();

    const metadata = JSON.parse(writes[0]);
    expect(Object.keys(metadata).sort()).toEqual(['description', 'name', 'schemaVersion', 'version']);
    expect(metadata.schemaVersion).toBe(1);
    expect(metadata.name).toBe('atlas');
    expect(typeof metadata.description).toBe('string');

    const packageJsonPath = join(dirname(fileURLToPath(import.meta.url)), '..', 'package.json');
    const packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf8'));
    expect(metadata.version).toBe(packageJson.version);
  });
});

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
      join(dir, 'x.page.ts'),
      "import { BasePage } from '@orieken/saturday-core';\nexport class XPage extends BasePage {}\n",
    );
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

  it('exits 2 for an unknown --preset value and does not scan', () => {
    const code = main(['scan', dir, '--out', out, '--preset', 'cypress']);
    expect(code).toBe(2);
    expect(existsSync(out)).toBe(false);
  });

  it('honours --preset to override auto-detection', () => {
    writeFileSync(join(dir, 'x.page.ts'), 'export class XPage {}\n');
    const jsonOut = join(dir, 'atlas.json');
    const code = main(['scan', dir, '--out', out, '--json', jsonOut, '--preset', 'page-object']);
    expect(code).toBe(0);
    const atlas = JSON.parse(readFileSync(jsonOut, 'utf8'));
    expect(atlas.meta.preset).toBe('page-object');
    expect(atlas.meta.presetReason).toBe('from --preset flag');
  });

  it('honours --preset to override a preset named in atlas.config.json', () => {
    writeFileSync(join(dir, 'atlas.config.json'), JSON.stringify({ preset: 'saturday', layers: [] }));
    const jsonOut = join(dir, 'atlas.json');
    const code = main(['scan', dir, '--out', out, '--json', jsonOut, '--preset', 'page-object']);
    expect(code).toBe(0);
    const atlas = JSON.parse(readFileSync(jsonOut, 'utf8'));
    expect(atlas.meta.preset).toBe('page-object');
    expect(atlas.meta.presetReason).toBe('from --preset flag');
  });

  it('exits 2 and writes no file when atlas.config.json has an unknown key, naming it', () => {
    writeFileSync(join(dir, 'atlas.config.json'), JSON.stringify({ nonsense: true }));
    const code = main(['scan', dir, '--out', out]);
    expect(code).toBe(2);
    expect(existsSync(out)).toBe(false);
  });
});

describe('cli main() init subcommand', () => {
  let dir: string;

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'atlas-cli-init-'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
  });

  afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('writes a starter atlas.config.json with the detected preset and one example rule', () => {
    writeFileSync(join(dir, 'x.page.ts'), 'export class XPage {}\n');
    const code = main(['init', dir]);
    expect(code).toBe(0);
    const configPath = join(dir, 'atlas.config.json');
    expect(existsSync(configPath)).toBe(true);
    const config = JSON.parse(readFileSync(configPath, 'utf8'));
    expect(config.preset).toBe('page-object');
    expect(config.layers).toEqual([{ name: '*Page', layer: 'page' }]);
    expect(typeof config._comment).toBe('string');
  });

  it('exits 2 and leaves an existing atlas.config.json byte-for-byte unchanged', () => {
    const configPath = join(dir, 'atlas.config.json');
    const original = '{"preset":"saturday","layers":[]}';
    writeFileSync(configPath, original);
    const code = main(['init', dir]);
    expect(code).toBe(2);
    expect(readFileSync(configPath, 'utf8')).toBe(original);
  });
});

function basenameOf(path: string): string {
  return path.split('/').pop()!;
}
