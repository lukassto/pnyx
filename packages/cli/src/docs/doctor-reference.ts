// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CHECKS } from '@pnyx/app';

const cell = (text: string): string => text.replace(/\|/g, '\\|');
const GROUPS: readonly [string, string][] = [
  ['environment', 'Environment'],
  ['project', 'Project files'],
  ['install', 'Install and provenance'],
  ['agents', 'Agent setup'],
  ['optional', 'Optional tools'],
];

/** docs/reference/doctor-checks.md, generated from the check table. A test fails when it differs. */
export function renderDoctorChecks(): string {
  const lines = [
    '# Doctor checks',
    '',
    'This page is generated from the check table in `packages/app/src/services/doctor`. Do not edit it by hand. Every check has a stable id. The ids never change meaning and are never reused.',
    '',
    'Run `pnyx doctor` for the warnings and failures and a count of what passed, `pnyx doctor --all` for every check, `pnyx doctor --json` for machine output (always every check) and `pnyx doctor --update-check` to also ask the npm registry once for a newer version. Each result is `ok`, `info`, `warn` or `fail`. A `fail` makes the exit code 1, the others do not. Warnings and failures come with a fix. The doctor never changes a file and never runs `npm audit signatures`. The agent checks run the `mcp list` command of each agent they find and start the pnyx MCP server for a moment. They need no network of their own.',
    '',
  ];
  for (const [group, title] of GROUPS) {
    const rows = CHECKS.filter((c) => c.group === group);
    if (rows.length === 0) continue;
    lines.push(`## ${title}`, '', '| Id | Checks | Results |', '| --- | --- | --- |');
    for (const c of rows) lines.push(`| \`${c.id}\` | ${cell(c.summary)} | ${c.results} |`);
    lines.push('');
  }
  lines.push(
    '## Opt-in check',
    '',
    '| Id | Checks | Results |',
    '| --- | --- | --- |',
    '| `update` | With `--update-check` only: the newest version in the npm registry, one request, nothing sent but the package name. | ok, info |',
    '',
  );
  return lines.join('\n');
}
