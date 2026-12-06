// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import { z } from 'zod';
import { FIELD_TEXT, TOOL_TEXT } from '../messages/tools';
import { MCP_DEFAULTS } from '../config/defaults';
import { describe } from './limits';
import { pathText } from './shared';
import { defineTool, done, failed } from './types';

const input = z.strictObject({
  dir: pathText(200).describe(FIELD_TEXT.dir),
  template: z.string().min(1).max(48).optional().describe(FIELD_TEXT.template),
  theme: z.string().min(1).max(200).optional().describe(FIELD_TEXT.theme),
  title: z.string().min(1).max(200).optional().describe(FIELD_TEXT.title),
  request: z
    .string()
    .min(1)
    .max(DEFAULTS.extend.maxBriefRequest)
    .optional()
    .describe(FIELD_TEXT.request),
  look: z.string().min(1).max(DEFAULTS.extend.maxBriefLook).optional().describe(FIELD_TEXT.look),
});

const output = z.object({
  dir: z.string(),
  template: z.string(),
  files: z.array(z.object({ path: z.string(), bytes: z.number().int() })),
  next: z.string(),
});

export const deckNew = defineTool({
  name: 'deck_new',
  title: TOOL_TEXT.deck_new.title,
  description: describe(TOOL_TEXT.deck_new.description),
  inputSchema: input,
  outputSchema: output,
  annotations: {
    readOnlyHint: false,
    destructiveHint: false,
    idempotentHint: false,
    openWorldHint: false,
  },
  async run({ services }, args) {
    const { request, look, ...rest } = args;
    const brief = request === undefined && look === undefined ? undefined : { request, look };
    const made = await services.init({
      ...rest,
      ...(brief === undefined ? {} : { brief }),
      template: args.template ?? MCP_DEFAULTS.defaultTemplate,
    });
    if (!made.ok) return failed(made.error);
    const { dir, template, files } = made.value;
    return done(
      { dir, template, files: [...files], next: 'Call deck_catalog, then deck_apply.' },
      `Created ${files.length} files in ${dir}.`,
    );
  },
});
