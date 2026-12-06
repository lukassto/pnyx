// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import { z } from 'zod';
import { problem } from '../errors';
import type { Problem } from '../errors';
import { MCP_MARK } from '../server/mark';

/** A slide is named by its id, or by its 1-based number as `deck_apply` also allows. */
const ref = z.union([z.string().min(1).max(DEFAULTS.slide.maxIdLength), z.number().int().min(1)]);

/** A list of slide references of at most `max` entries, with the error of this server when longer. */
export const slideRefs = (max: number): z.ZodArray<typeof ref> =>
  z.array(ref).superRefine((list, ctx) => {
    if (list.length > max)
      ctx.addIssue({
        code: 'custom',
        message: `${MCP_MARK}E_MCP_TOO_MANY_IMAGES`,
        params: { count: list.length, max },
      });
  });

/** Turns references into slide ids, or names the first one that matches no slide. */
export function resolveSlideRefs(
  refs: readonly (string | number)[],
  ids: readonly string[],
): { ok: true; ids: string[] } | { ok: false; error: Problem[] } {
  const out: string[] = [];
  for (const entry of refs) {
    const id = typeof entry === 'number' ? ids[entry - 1] : ids.find((known) => known === entry);
    if (id === undefined)
      return {
        ok: false,
        error: [problem('E_MCP_UNKNOWN_SLIDE', { id: String(entry), known: ids.join(', ') })],
      };
    out.push(id);
  }
  return { ok: true, ids: out };
}
