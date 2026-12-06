// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Fails when a generated reference page (CLI help, MCP tool tables, error codes) differs from
// what the catalogs would generate. The generator is the `docs:generate` script of packages/cli.
import { spawnSync } from 'node:child_process';

const cli = spawnSync('pnpm', ['--filter', '@pnyx/cli', 'run', 'docs:generate', '--', '--check'], {
  stdio: 'inherit',
});
// The lint package generates its own reference page from its rule table.
const lint = spawnSync(
  'pnpm',
  ['--filter', '@pnyx/lint', 'run', 'docs:generate', '--', '--check'],
  {
    stdio: 'inherit',
  },
);
// The MCP package generates the tool reference, the agent how-to and the skill reference files.
const mcp = spawnSync('pnpm', ['--filter', '@pnyx/mcp', 'run', 'docs:generate', '--', '--check'], {
  stdio: 'inherit',
});
// The README terminal cards come from the real CLI output.
const cards = spawnSync('python3', ['-I', 'scripts/make-quickstart-svg.py', '--check'], {
  stdio: 'inherit',
});
// llms-agents.txt is built from the references above.
const agents = spawnSync('node', ['scripts/llms-agents.mjs', '--check'], { stdio: 'inherit' });
const statuses = [
  cli.status ?? 1,
  lint.status ?? 1,
  mcp.status ?? 1,
  cards.status ?? 1,
  agents.status ?? 1,
];
process.exit(statuses.find((s) => s !== 0) ?? 0);
