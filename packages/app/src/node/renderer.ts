// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { applyTheme, renderDeck, resolveTheme } from '@pnyx/render';
import type { HighlightPort } from '@pnyx/render';
import type { RendererPort } from '../ports';

/** The renderer port over `@pnyx/render`. The Shiki highlighter is built once, on first use. */
export function createRenderer(): RendererPort {
  let highlight: Promise<HighlightPort | undefined> | undefined;
  return {
    resolveTheme: (theme, overrides, assets) => resolveTheme(theme, overrides, assets),
    applyTheme: (deck, pack, base) => applyTheme(deck, pack, base),
    render: (input) => renderDeck(input),
    highlight: () => {
      highlight ??= import('@pnyx/render/shiki').then(
        (m) => m.createShikiHighlight(),
        () => undefined,
      );
      return highlight;
    },
  };
}
