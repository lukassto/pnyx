// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS, errorIssue, trustRank } from '@pnyx/core';
import type { TrustLevel } from '@pnyx/core';
import { MCP_DEFAULTS } from '../config/defaults';
import type { Problem } from '../errors';
import { problem } from '../errors';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const LEVELS: readonly string[] = ['strict', 'extended', 'custom'];
const BUILT_IN: readonly string[] = DEFAULTS.theme.builtIn;
const PLAIN_NAME = /^[A-Za-z][A-Za-z0-9_-]*$/;

/** A theme name that is not built in. Whether the person agreed to a change is beside the point then. */
function unknownTheme(theme: unknown, path: string): Problem | undefined {
  if (typeof theme !== 'string' || BUILT_IN.includes(theme) || !PLAIN_NAME.test(theme))
    return undefined;
  return errorIssue(
    'E_THEME_UNKNOWN',
    { name: theme, field: path, themes: BUILT_IN.join(', ') },
    { path },
  );
}

/**
 * Checks that belong to this server and not to the format: a theme that does not exist is named
 * first, a theme change needs the person's agreement, and a trust level above the ceiling is
 * refused whatever `confirmTrust` says.
 */
export function guardOperations(
  operations: readonly unknown[],
  flags: { allowThemeChange: boolean; maxTrust: TrustLevel },
): Problem[] {
  const found: Problem[] = [];
  operations.forEach((op, index) => {
    if (!isRecord(op)) return;
    const where = `operations[${index}]`;
    // A theme can arrive as `setTheme` or inside `setMeta`, both need the person agreement.
    const theme = op.op === 'setTheme' ? op.theme : isRecord(op.meta) ? op.meta.theme : undefined;
    const unknown = unknownTheme(
      theme,
      op.op === 'setTheme' ? `${where}.theme` : `${where}.meta.theme`,
    );
    if (unknown !== undefined) found.push(unknown);
    else if (theme !== undefined && !flags.allowThemeChange)
      found.push(
        problem('E_MCP_THEME_GUARD', { theme: typeof theme === 'string' ? theme : '?' }, where),
      );
    // Compared by rank, so any level above the ceiling is refused, not only one exact value.
    const trust = op.op === 'setMeta' && isRecord(op.meta) ? op.meta.trust : undefined;
    if (
      typeof trust === 'string' &&
      LEVELS.includes(trust) &&
      trustRank(trust as TrustLevel) > trustRank(flags.maxTrust)
    )
      found.push(
        problem(
          'E_MCP_TRUST_CEILING',
          { ceiling: flags.maxTrust, needed: trust, env: MCP_DEFAULTS.env.maxTrust },
          where,
        ),
      );
  });
  return found;
}
