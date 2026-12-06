// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Starts the built server through the MCP Inspector CLI and lists its tools, resources and prompts.
// Run after `pnpm build`. Needs network for npx to fetch the Inspector, so it is not part of CI.
import { mkdtempSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const bin = resolve(dirname(fileURLToPath(import.meta.url)), '../dist/bin.js');
const root = mkdtempSync(join(tmpdir(), 'pnyx-smoke-'));
const methods = ['tools/list', 'resources/list', 'prompts/list'];
let failed = false;
for (const method of methods) {
  const run = spawnSync(
    'npx',
    ['-y', '@modelcontextprotocol/inspector', '--cli', 'node', bin, '--method', method],
    { encoding: 'utf8', env: { ...process.env, PNYX_MCP_ROOT: root } },
  );
  const ok = run.status === 0;
  failed ||= !ok;
  console.log(`${method}: ${ok ? 'ok' : `failed (${run.status})`}`);
  console.log(ok ? run.stdout.slice(0, 600) : `${run.stdout}\n${run.stderr}`.slice(0, 1500));
}
process.exit(failed ? 1 : 0);
