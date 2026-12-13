// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CATALOG } from './catalog';
import { ISSUE_CODES } from './codes';
import type { IssueCode } from './codes';

const GROUPS: readonly { prefix: string; title: string; about: string }[] = [
  {
    prefix: 'E_PARSE_',
    title: 'Parse errors',
    about: 'The file structure is wrong, before any field is checked.',
  },
  { prefix: 'E_SCHEMA_', title: 'Schema errors', about: 'A value breaks the format or a limit.' },
  { prefix: 'E_THEME_', title: 'Theme errors', about: 'A theme name or file cannot be found.' },
  {
    prefix: 'E_LINT_',
    title: 'Lint warnings',
    about: 'The deck is valid but likely not what you want.',
  },
  { prefix: 'E_OP_', title: 'Operation errors', about: 'A batch of operations cannot be applied.' },
  {
    prefix: 'E_TRUST_',
    title: 'Trust errors',
    about:
      'A feature needs a higher trust level, the sanitizer or the CSS scoper refused content, or a deck asks for network access that the owner has not accepted.',
  },
  {
    prefix: 'E_TEMPLATE_',
    title: 'Template errors',
    about: 'A deck template cannot be filled, or a layout template is wrong.',
  },
  {
    prefix: 'E_FILE_',
    title: 'Data file errors',
    about:
      'A `.pnyx` file (marks, session, batch, settings, theme, template, layout) cannot be read.',
  },
  {
    prefix: 'E_RENDER_',
    title: 'Render issues',
    about: 'The deck is valid but the output has a problem or a limit was reached.',
  },
];

const cell = (text: string): string => text.replace(/\|/g, '\\|');

/** The error code reference page, generated from the catalog so it cannot drift from the code. */
export function renderErrorCodesDoc(): string {
  const lines = [
    '# Error codes',
    '',
    'Every issue has a stable `code`, a `message`, a `path` to the field, a `slide` number (1-based) when it belongs to a slide, a `line` when it comes from a file, and a `fix` hint. Placeholders in braces are filled in at run time. Codes do not change between releases; message texts may.',
    '',
    'This page is generated from the message catalog. Do not edit it by hand. It lists the codes of the core: the CLI codes are in the [CLI reference](cli.md#error-codes-of-the-cli) and the MCP codes in the [MCP tools](mcp-tools.md#mcp-server-errors).',
    '',
  ];
  for (const group of GROUPS) {
    const codes = (ISSUE_CODES as readonly IssueCode[]).filter((code) =>
      code.startsWith(group.prefix),
    );
    lines.push(
      `## ${group.title}`,
      '',
      group.about,
      '',
      '| Code | Message | Fix |',
      '| --- | --- | --- |',
    );
    for (const code of codes) {
      const entry = CATALOG[code];
      lines.push(`| \`${code}\` | ${cell(entry.message)} | ${cell(entry.fix ?? '')} |`);
    }
    lines.push('');
  }
  return `${lines.join('\n').trimEnd()}\n`;
}
