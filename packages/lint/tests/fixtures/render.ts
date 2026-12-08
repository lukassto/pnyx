import { readFileSync } from 'node:fs';
import { parseDeck } from '@pnyx/core';
import { renderDeck, resolveTheme } from '@pnyx/render';
import type { AssetMap, BuiltinThemeName, RenderOutput, ThemeOverrides } from '@pnyx/render';

const root = new URL('../../../../examples/starter/', import.meta.url);

/** Renders deck source text with a built-in theme. Throws when the fixture is invalid. */
export function renderSource(
  source: string,
  assets: AssetMap = {},
  theme: BuiltinThemeName = 'cyan-mint',
  overrides?: ThemeOverrides,
): RenderOutput {
  const parsed = parseDeck(source);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
  const resolved = resolveTheme(theme, overrides);
  if (!resolved.ok) throw new Error('theme');
  const rendered = renderDeck({ deck: parsed.value.deck, theme: resolved.value, assets });
  if (!rendered.ok) throw new Error(JSON.stringify(rendered.error));
  return rendered.value;
}

export const STARTER_ASSETS: AssetMap = {
  'images/overview.png': new Uint8Array(readFileSync(new URL('images/overview.png', root))),
  'media/clip.mp4': new Uint8Array(readFileSync(new URL('media/clip.mp4', root))),
};

export const starterSource = (): string => readFileSync(new URL('deck.md', root), 'utf8');
export const starter = (): RenderOutput => renderSource(starterSource(), STARTER_ASSETS);
