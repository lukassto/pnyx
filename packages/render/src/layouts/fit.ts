// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { inlineToPlain, parseInline } from '@pnyx/core';
import { RENDER_DEFAULTS } from '../config/defaults';
import { staticHtml } from '../html/safe';
import type { Html } from '../html/safe';

type Kind = 'hero' | 'statement' | 'quote';

/**
 * Build-time auto-fit. Long text steps down one size class instead of overflowing. The CSS side is
 * `[data-fit="n"]` in the base styles, so no script runs in the browser.
 */
export function fitAttr(source: string | undefined, kind: Kind): Html {
  if (source === undefined) return staticHtml('');
  const length = inlineToPlain(parseInline(source).nodes).length;
  const step = RENDER_DEFAULTS.fit[kind].filter((limit) => length > limit).length;
  return step === 0 ? staticHtml('') : staticHtml(` data-fit="${step}"`);
}

/** CSS for the size steps. Elements multiply their font size by `--pnx-fit`. */
export function fitCss(): string {
  return RENDER_DEFAULTS.fit.scale
    .slice(1)
    .map((factor, index) => `[data-fit="${index + 1}"]{--pnx-fit:${factor}}`)
    .join('\n');
}
