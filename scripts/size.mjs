// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Runs the size budgets once the packages are built. Before the first build there is nothing to measure.
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

if (!existsSync('packages/core/dist')) {
  console.log('size: packages are not built, skipping. Run pnpm build first.');
  process.exit(0);
}
const result = spawnSync('pnpm', ['exec', 'size-limit'], { stdio: 'inherit' });
process.exit(result.status ?? 1);
