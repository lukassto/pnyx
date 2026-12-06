// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { MCP_MESSAGES } from '../messages/errors';

/** The codes of the MCP layer as a table, appended to the core error codes page. */
export function mcpCodesMarkdown(): string {
  const rows = Object.entries(MCP_MESSAGES).map(
    ([code, entry]) => `| \`${code}\` | ${entry.message} | ${'fix' in entry ? entry.fix : ''} |`,
  );
  return [
    '## MCP server errors',
    '',
    'Tool errors read `[CODE] message`, then the slide and field path, then a fix. Errors of lower layers keep their own codes.',
    '',
    '| Code | Message | Fix |',
    '| --- | --- | --- |',
    ...rows,
    '',
  ].join('\n');
}
