// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { Deck, Issue, Result } from '@pnyx/core';
import { resolveTheme } from '../theme/resolve';
import type { RenderInput } from '../types';
import type { ThemePack } from './types';

/**
 * Restyles a deck with a theme pack without touching its content. The returned input holds the
 * very same `deck` value: only the theme, the pack files and the pack assets differ, so the same
 * deck can be rendered with any number of packs. `base` carries the rest of the render input
 * (assets of the deck, options, project files, highlighter).
 */
export function applyTheme(
  deck: Deck,
  pack: ThemePack,
  base: Omit<RenderInput, 'deck' | 'theme' | 'pack'> = {},
): Result<RenderInput, Issue[]> {
  const resolved = resolveTheme(pack.theme, undefined, { ...pack.assets, ...base.assets });
  if (!resolved.ok) return resolved;
  return ok({ ...base, deck, theme: resolved.value, pack });
}
