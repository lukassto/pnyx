import { readFileSync } from 'node:fs';
import { parseDeck } from '@pnyx/core';
import type { Deck, Slide } from '@pnyx/core';
import { renderDeck } from '../../src/output/render';
import { resolveTheme } from '../../src/theme/resolve';
import type { BuiltinThemeName } from '../../src/theme/builtin/index';
import type { AssetMap, RenderOptions } from '../../src/types';

const root = new URL('../../../../examples/starter/', import.meta.url);

/** The starter example deck, parsed once. */
export const STARTER: Deck = (() => {
  const parsed = parseDeck(readFileSync(new URL('deck.md', root), 'utf8'));
  if (!parsed.ok) throw new Error('The starter deck must parse.');
  return parsed.value.deck;
})();

/** A tiny valid PNG, 2400 pixels wide so that the size warning stays quiet. */
export function png(width = 2400, height = 1350): Uint8Array {
  const bytes = new Uint8Array(33);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52]);
  const view = new DataView(bytes.buffer);
  view.setUint32(16, width);
  view.setUint32(20, height);
  return bytes;
}

/** The first bytes of an mp4 file: enough for the type check, the player is never started. */
export function mp4(size = 64): Uint8Array {
  const bytes = new Uint8Array(size);
  bytes.set([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d]);
  return bytes;
}

export const STARTER_ASSETS: AssetMap = { 'images/overview.png': png(), 'media/clip.mp4': mp4() };

/** Needs Playwright and Mermaid to build, so the starter deck has none. */
const DIAGRAM = {
  type: 'diagram',
  id: 'how-it-flows',
  title: 'How it flows',
  source: 'flowchart LR\n  A[Write] --> B[Build] --> C[Present]',
  notes: 'Left to right.',
} as unknown as Slide;

export function slideOf(type: Slide['type']): Slide {
  if (type === 'diagram') return DIAGRAM;
  const slide = STARTER.slides.find((entry) => entry.type === type);
  if (slide === undefined) throw new Error(`The starter deck has no ${type} slide.`);
  return slide;
}

export function deckWith(slides: Slide[], meta: Partial<Deck['meta']> = {}): Deck {
  return { meta: { ...STARTER.meta, ...meta }, slides };
}

export function mustTheme(name: BuiltinThemeName) {
  const theme = resolveTheme(name);
  if (!theme.ok) throw new Error('Built-in theme must resolve.');
  return theme.value;
}

/** Renders and returns the output or fails the test with the issues. */
export function mustRender(
  deck: Deck,
  theme: BuiltinThemeName = 'cyan-mint',
  options: RenderOptions = {},
  assets: AssetMap = STARTER_ASSETS,
) {
  const result = renderDeck({ deck, theme: mustTheme(theme), options, assets });
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
}

const textOf = (file: { content: string | Uint8Array }): string =>
  typeof file.content === 'string' ? file.content : new TextDecoder().decode(file.content);

export function fileOf(
  output: { files: readonly { path: string; content: string | Uint8Array }[] },
  path: string,
) {
  const file = output.files.find((entry) => entry.path === path);
  if (file === undefined) throw new Error(`No file ${path}`);
  return textOf(file);
}
