// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { AGENTS_DOC } from '../messages/docs-text';
import { fill } from '@pnyx/app';
import { CLIENT_META, clientConfig } from '@pnyx/app/clients';
import type { ClientConfig, Snippet } from '@pnyx/app/clients';
import { TOOLS } from '../tools/index';

const FENCE: Record<Snippet['kind'], string> = {
  json: 'json',
  toml: 'toml',
  yaml: 'yaml',
  shell: 'sh',
  url: 'text',
  markdown: 'markdown',
};

const skillLine = (c: ClientConfig): string[] => {
  if (c.id === 'generic') return [];
  return [
    c.skills.length > 0
      ? `Skill folders: ${c.skills.map((p) => `\`${p}\``).join(', ')}.`
      : 'This client does not load agent skills from folders.',
  ];
};

function clientSection(c: ClientConfig): string[] {
  const snippets = c.snippets.flatMap((s) => [
    `**${s.label}.** ${s.where}`,
    '',
    `\`\`\`${FENCE[s.kind]}`,
    s.text,
    '```',
    '',
  ]);
  return [
    `## ${c.label}`,
    '',
    ...snippets,
    ...skillLine(c),
    c.instructions === '' ? '' : `Project instructions: ${c.instructions}.`,
    c.caveat === '' ? '' : `Not verified: ${c.caveat}`,
    '',
  ].filter((line, i, all) => line !== '' || all[i - 1] !== '');
}

/** The how-to page: one section per client, the check, troubleshooting and what was verified. */
export function useWithAgentsMd(): string {
  const tools = TOOLS.map((t) => `\`${t.name}\``).join(', ');
  const configs = CLIENT_META.map((m) => clientConfig(m.id)).filter(
    (c): c is ClientConfig => c !== undefined,
  );
  const rows = configs.map((c) => `| ${c.label} | ${c.verified} | ${c.source} | ${c.checked} |`);
  return [
    '# Use pnyx with an AI agent',
    '',
    'This page is generated from the client table of `@pnyx/mcp`. Do not edit it by hand.',
    '',
    AGENTS_DOC.intro,
    '',
    AGENTS_DOC.connect,
    '',
    AGENTS_DOC.generic,
    '',
    AGENTS_DOC.aider,
    '',
    '## Check that it works',
    '',
    fill(AGENTS_DOC.verify, { tools }),
    '',
    AGENTS_DOC.pin,
    '',
    AGENTS_DOC.skill,
    '',
    ...configs.flatMap(clientSection),
    '## Troubleshooting',
    '',
    ...AGENTS_DOC.troubleshooting.flatMap(([q, a]) => [`### ${q}`, '', a, '']),
    '## What was verified',
    '',
    'Each configuration shape was read on the official page named here, on the date given. `partial` means part of it could not be read or was not run, the section of the client says which part. See the [MCP tools reference](../reference/mcp-tools.md) for the tools.',
    '',
    '| Client | Verified | Source | Read on |',
    '| --- | --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}
