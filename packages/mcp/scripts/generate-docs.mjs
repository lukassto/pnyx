// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT
// Writes the generated pages and skill files, or with --check fails when they differ from the files.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { RULES } from '@pnyx/lint';
import { generatedDocs } from '../dist/docs.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const check = process.argv.includes('--check');
const rules = RULES.map((r) => ({
  id: r.id,
  code: r.code,
  severity: r.severity,
  tags: r.tags,
  summary: r.summary,
  fix: r.fix,
}));
const stale = [];
for (const doc of generatedDocs({ rules })) {
  const file = resolve(root, doc.path);
  let current;
  try {
    current = readFileSync(file, 'utf8');
  } catch {
    current = undefined;
  }
  if (current === doc.content) continue;
  if (check) stale.push(doc.path);
  else {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, doc.content);
    console.log(`wrote ${doc.path}`);
  }
}
if (stale.length > 0) {
  console.error(
    `Generated docs are out of date: ${stale.join(', ')}\nRun: pnpm --filter @pnyx/mcp run docs:generate`,
  );
  process.exit(1);
}
