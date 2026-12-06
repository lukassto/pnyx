// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { MCP_DEFAULTS } from '../config/defaults';
import { TEXT } from '../messages/text';
import { FIELD_TEXT, TOOL_TEXT } from '../messages/tools';
import type { Problem } from '../errors';
import { describe } from './limits';
import { dataNotice, deckArg, listProblems, problemFields } from './shared';
import { defineTool, done, failed } from './types';

const input = z.strictObject({
  deck: deckArg,
  strict: z.boolean().default(false).describe(FIELD_TEXT.strict),
  browser: z.boolean().default(false).describe(FIELD_TEXT.browser),
});

const output = z.object({
  valid: z.boolean(),
  browserLint: z.boolean().describe('Whether the browser lint ran'),
  ...problemFields,
  dataNotice,
});

/** Findings about the deck are results. A missing file or a missing tool is a failed call. */
const isFinding = (p: Problem): boolean => !/^E_(FS|CLI)_/.test(p.code);

export const deckValidate = defineTool({
  name: 'deck_validate',
  title: TOOL_TEXT.deck_validate.title,
  description: describe(TOOL_TEXT.deck_validate.description),
  inputSchema: input,
  outputSchema: output,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  async run({ services }, args) {
    const checked = await services.validate({ deck: args.deck, strict: args.strict });
    let found: readonly Problem[];
    if (checked.ok) found = checked.value.warnings;
    else if (checked.error.every(isFinding)) found = checked.error;
    else return failed(checked.error);
    let browserLint = false;
    // A deck with errors cannot be rendered, so the browser lint waits until they are fixed.
    if (args.browser && !found.some((p) => p.severity === 'error')) {
      const linted = await services.lint({ deck: args.deck });
      if (!linted.ok) return failed(linted.error);
      browserLint = linted.value.browserLint;
      // The core checks and the browser lint both report some findings, and the lint names the
      // element where the core names the field, so these are matched by code and slide.
      const shared = new Set<string>(MCP_DEFAULTS.sharedCodes);
      const key = (p: Problem): string =>
        shared.has(p.code) ? `${p.code}|${p.slide ?? 0}` : `${p.code}|${p.slide ?? 0}|${p.path}`;
      const seen = new Set(found.map(key));
      found = [...found, ...linted.value.problems.filter((p) => !seen.has(key(p)))];
    }
    const listed = listProblems(found);
    const valid = listed.errorCount === 0;
    return done(
      { valid, browserLint, ...listed, dataNotice: TEXT.dataNotice },
      valid
        ? `Valid, ${listed.warningCount} warnings.`
        : `${listed.errorCount} errors, ${listed.warningCount} warnings. Fix the errors and validate again.`,
    );
  },
});
