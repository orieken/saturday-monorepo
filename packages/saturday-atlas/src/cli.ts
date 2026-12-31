#!/usr/bin/env node
import { existsSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import { Severity } from './domain/model';
import { renderAtlasPage } from './report/render';
import { scanDirectory } from './scan/scanner';

const USAGE = 'Usage: saturday-atlas scan <dir> [--out atlas.html] [--json atlas.json] [--fail-on error|warning]';
const FAILING: Record<string, Severity[]> = { error: ['error'], warning: ['error', 'warning'] };

function write(path: string, content: string): void {
  mkdirSync(dirname(resolve(path)), { recursive: true });
  writeFileSync(path, content);
}

function isDirectory(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}

export function main(argv: string[]): number {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { out: { type: 'string', default: 'atlas.html' }, json: { type: 'string' }, 'fail-on': { type: 'string' } },
  });
  const [command, directory] = positionals;
  if (command !== 'scan' || !directory) {
    console.error(USAGE);
    return 2;
  }
  if (!isDirectory(directory)) {
    console.error(`${USAGE}\n'${directory}' is not a directory.`);
    return 2;
  }
  const failOn = values['fail-on'];
  if (failOn !== undefined && !(failOn in FAILING)) {
    console.error(`${USAGE}\n--fail-on must be 'error' or 'warning', not '${failOn}'.`);
    return 2;
  }
  const atlas = scanDirectory(directory);
  write(values.out!, renderAtlasPage(atlas));
  if (values.json) write(values.json, JSON.stringify(atlas, null, 2));
  const wrong = atlas.edges.filter((edge) => edge.verdict === 'wrong').length;
  console.log(`${atlas.nodes.length} nodes, ${atlas.edges.length} dependencies (${wrong} pointing back up), ${atlas.findings.length} findings → ${values.out}`);
  const failing = FAILING[failOn ?? ''] ?? [];
  return atlas.findings.some((finding) => failing.includes(finding.severity)) ? 1 : 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  process.exitCode = main(process.argv.slice(2));
}
