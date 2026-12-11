// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { VIEWPORT_LIMITS } from '@pnyx/app';
import { z } from 'zod';
import { MCP_DEFAULTS } from '../config/defaults';
import { problem } from '../errors';
import { FIELD_TEXT, TOOL_TEXT } from '../messages/tools';
import { describe } from './limits';
import { deckArg, listProblems, problemSchema } from './shared';
import { resolveSlideRefs, slideRefs } from './slide-refs';
import { defineTool, done, failed } from './types';
import type { Image } from './types';

const L = MCP_DEFAULTS.limits;

const side = z.number().int().min(VIEWPORT_LIMITS.min).max(VIEWPORT_LIMITS.max);

const input = z.strictObject({
  deck: deckArg,
  slides: slideRefs(L.maxImages).optional().describe(FIELD_TEXT.slides),
  contactSheet: z.boolean().default(true).describe(FIELD_TEXT.contactSheet),
  width: side.optional().describe(FIELD_TEXT.width),
  height: side.optional().describe(FIELD_TEXT.height),
});

const output = z.object({
  slides: z.array(z.object({ id: z.string(), index: z.number().int() })),
  hasContactSheet: z.boolean().describe('Whether the contact sheet is among the images'),
  skipped: z.array(z.object({ id: z.string(), reason: z.string() })),
  warnings: z.array(problemSchema),
});

/** The window size the caller asked for, with only the sides it named. */
const viewportOf = (args: { width?: number | undefined; height?: number | undefined }) => ({
  ...(args.width === undefined ? {} : { width: args.width }),
  ...(args.height === undefined ? {} : { height: args.height }),
});

const NO_BROWSER = /^E_(CLI_DEP_(PLAYWRIGHT|BROWSER)|LINT_BROWSER_UNAVAILABLE)$/;

export const deckRender = defineTool({
  name: 'deck_render',
  title: TOOL_TEXT.deck_render.title,
  description: describe(TOOL_TEXT.deck_render.description),
  inputSchema: input,
  outputSchema: output,
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  async run({ services }, args) {
    const loaded = await services.load(args.deck);
    if (!loaded.ok) return failed(loaded.error);
    const ids: string[] = loaded.value.deck.slides.map((s) => s.id);
    const named = resolveSlideRefs(args.slides ?? [], ids);
    if (!named.ok) return failed(named.error);
    const wanted = named.ids;
    // The images exist only in memory and in a temporary folder that the service removes.
    const shots = await services.shots({
      deck: args.deck,
      slide: wanted.length === 1 ? wanted[0] : undefined,
      // Only the named slides are drawn, so a call for two slides does not shoot the whole deck.
      ids: wanted.length > 1 ? wanted : undefined,
      viewport: viewportOf(args),
      contactSheet: args.contactSheet && wanted.length === 0,
    });
    if (!shots.ok) {
      const missing = shots.error.some((p) => NO_BROWSER.test(p.code));
      return failed(missing ? [problem('E_MCP_NO_BROWSER'), ...shots.error] : shots.error);
    }
    const images: Image[] = [];
    const skipped: { id: string; reason: string }[] = [];
    const entries: { id: string; index: number }[] = [];
    let total = 0;
    // Budgets keep one call under what an agent client accepts, a skipped image is reported instead of dropped.
    const add = (label: string, bytes: Uint8Array): string | undefined => {
      if (bytes.length > L.maxImageBytes) return `larger than ${L.maxImageBytes} bytes`;
      if (total + bytes.length > L.maxImageBytesTotal)
        return 'the size budget of this call is used up';
      total += bytes.length;
      images.push({ label, base64: Buffer.from(bytes).toString('base64') });
      return undefined;
    };
    const sheet = shots.value.contactSheet;
    const sheetShown = sheet !== undefined && add('contact sheet', sheet) === undefined;
    if (sheet !== undefined && !sheetShown)
      skipped.push({ id: 'contact-sheet', reason: 'too large' });
    for (const image of shots.value.images) {
      if (!wanted.includes(image.id)) continue;
      const why = add(`slide ${image.index} (${image.id})`, image.bytes);
      if (why === undefined) entries.push({ id: image.id, index: image.index });
      else skipped.push({ id: image.id, reason: why });
    }
    return done(
      {
        slides: entries,
        hasContactSheet: sheetShown,
        skipped,
        warnings: listProblems([...shots.value.warnings]).problems,
      },
      `${images.length} images. Look at them, then fix what you see with deck_apply.`,
      images,
    );
  },
});
