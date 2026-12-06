// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Writes docs/reference/lint-rules.md from the rule table, or with --check compares it.
// Needs the built package: run `pnpm build` first.
import { readFileSync, writeFileSync } from 'node:fs';
import { renderRulesDoc } from '../dist/index.js';

const target = new URL('../../../docs/reference/lint-rules.md', import.meta.url);
const next = renderRulesDoc();
if (process.argv.includes('--check')) {
  let current = '';
  try {
    current = readFileSync(target, 'utf8');
  } catch {
    // a missing page counts as drift
  }
  if (current !== next) {
    console.error(
      'docs drift: docs/reference/lint-rules.md differs from the rule table. Run `pnpm --filter @pnyx/lint docs:generate`.',
    );
    process.exit(1);
  }
  console.log('docs drift: lint-rules.md is up to date.');
} else {
  writeFileSync(target, next);
  console.log('wrote docs/reference/lint-rules.md');
}
