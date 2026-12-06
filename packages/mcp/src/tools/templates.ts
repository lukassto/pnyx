// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { z } from 'zod';
import { MCP_DEFAULTS } from '../config/defaults';
import { problem } from '../errors';
import { TEXT } from '../messages/text';
import { FIELD_TEXT, TOOL_TEXT } from '../messages/tools';
import { describe } from './limits';
import { dataNotice } from './shared';
import { defineTool, done, failed } from './types';

const info = z.object({
  name: z.string(),
  title: z.string(),
  description: z.string(),
  origin: z.enum(['project', 'user', 'builtin']),
  variables: z.array(z.string()),
});

const input = z.strictObject({
  name: z.string().min(1).max(48).optional().describe(FIELD_TEXT.name),
});

const output = z.object({
  templates: z.array(info).optional(),
  template: info
    .extend({ slides: z.array(z.object({ id: z.string(), type: z.string() })) })
    .optional(),
  dataNotice,
});

export const deckTemplates = defineTool({
  name: 'deck_templates',
  title: TOOL_TEXT.deck_templates.title,
  description: describe(TOOL_TEXT.deck_templates.description),
  inputSchema: input,
  outputSchema: output,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  async run({ services }, args) {
    if (args.name !== undefined) {
      const found = await services.template(args.name);
      if (!found.ok) {
        const missing = found.error.some((p) => p.code === 'E_CLI_TEMPLATE_NOT_FOUND');
        return failed(
          missing ? [problem('E_MCP_TEMPLATE_UNKNOWN', { name: args.name })] : found.error,
        );
      }
      const t = found.value;
      const template = {
        ...t,
        variables: [...t.variables],
        slides: t.slides.map((s) => ({ ...s })),
      };
      return done({ template, dataNotice: TEXT.dataNotice }, `Template ${t.name}.`);
    }
    const all = (await services.templates()).slice(0, MCP_DEFAULTS.limits.maxTemplates);
    const templates = all
      .map((t) => ({ ...t, variables: [...t.variables] }))
      .sort((a, b) => a.name.localeCompare(b.name));
    return done({ templates, dataNotice: TEXT.dataNotice }, `${templates.length} templates.`);
  },
});
