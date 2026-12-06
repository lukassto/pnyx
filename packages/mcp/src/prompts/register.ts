// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import { fill } from '@pnyx/app';
import { MCP_DEFAULTS } from '../config/defaults';
import { PROMPT_TEXT } from '../messages/prompts';

const ASK = 'not given, ask the person';

const message = (text: string) => ({
  messages: [{ role: 'user' as const, content: { type: 'text' as const, text } }],
});

/** Prompts: a brief-first workflow to make a deck, to restyle one and to shorten one. */
export function registerPrompts(server: McpServer): void {
  const make = PROMPT_TEXT.make_deck;
  server.registerPrompt(
    'make_deck',
    {
      title: make.title,
      description: make.description,
      argsSchema: z.object({
        topic: z.string().min(1).max(300).describe(make.args.topic),
        audience: z.string().max(200).optional().describe(make.args.audience),
        minutes: z.string().max(10).optional().describe(make.args.minutes),
        language: z.string().max(20).optional().describe(make.args.language),
      }),
    },
    (a) =>
      message(
        fill(make.body, {
          topic: a.topic,
          audience: a.audience ?? ASK,
          minutes: a.minutes ?? ASK,
          language: a.language ?? ASK,
        }),
      ),
  );
  const restyle = PROMPT_TEXT.restyle_deck;
  server.registerPrompt(
    'restyle_deck',
    {
      title: restyle.title,
      description: restyle.description,
      argsSchema: z.object({
        deck: z.string().max(300).optional().describe(restyle.args.deck),
        direction: z.string().min(1).max(300).describe(restyle.args.direction),
      }),
    },
    (a) =>
      message(
        fill(restyle.body, { deck: a.deck ?? MCP_DEFAULTS.files.deck, direction: a.direction }),
      ),
  );
  const shorten = PROMPT_TEXT.shorten_deck;
  server.registerPrompt(
    'shorten_deck',
    {
      title: shorten.title,
      description: shorten.description,
      argsSchema: z.object({
        deck: z.string().max(300).optional().describe(shorten.args.deck),
        minutes: z.string().min(1).max(10).describe(shorten.args.minutes),
      }),
    },
    (a) =>
      message(fill(shorten.body, { deck: a.deck ?? MCP_DEFAULTS.files.deck, minutes: a.minutes })),
  );
}
