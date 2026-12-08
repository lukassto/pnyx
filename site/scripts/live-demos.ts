// Renders the example deck with the real packages, once per built-in theme and aspect ratio.
// The hero embeds these pages: nothing on the site imitates the product.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { DEFAULTS, parseDeck, validateDeck } from '@pnyx/core';
import { BUILTIN_THEMES, FONT_MANIFEST, renderDeck, resolveTheme } from '@pnyx/render';
import type { AssetMap, BuiltinThemeName } from '@pnyx/render';
import type { Deck } from '@pnyx/core';

export interface LiveFile {
  path: string;
  content: string | Uint8Array;
}

type Aspect = (typeof DEFAULTS.theme.aspectRatios)[number];

/** Folder name below `live/` for a theme and an aspect ratio, for example `cyan-mint-16x9`. */
export const liveId = (theme: string, aspect: string): string => `${theme}-${aspect.replace(':', 'x')}`;

/** Folder of the static preview of a theme: same deck, own sync id. */
export const previewId = (theme: string): string => `preview-${theme}`;

const FONT_DIR = 'fonts';

/** Families the live editor can switch to, within the schema's font file limit. */
const LIVE_FONT_IDS = FONT_MANIFEST.map((font) => font.id).filter((id) => id !== 'sourcecodepro').slice(0, DEFAULTS.theme.maxFontFiles);

const allFontFiles = FONT_MANIFEST.filter((font) => LIVE_FONT_IDS.includes(font.id)).map((font) => ({
  family: font.family,
  src: `fonts/${font.id}.woff2`,
  subsets: ['latin', 'cyrillic'] as ('latin' | 'cyrillic')[],
}));

const text = (content: string | Uint8Array): string =>
  typeof content === 'string' ? content : new TextDecoder().decode(content);

/** Font files are written once into `live/fonts`; the stylesheets of every build point there. */
const shareFonts = (css: string): string =>
  css.replace(/url\(([\w.-]+\.woff2)\)/g, `url(../../${FONT_DIR}/$1)`);

export function buildLiveDemos(source: string, assets: AssetMap = {}): LiveFile[] {
  const parsed = parseDeck(source);
  if (!parsed.ok) throw new Error(`Example deck does not parse: ${parsed.error.map((i) => i.code).join(', ')}`);
  const report = validateDeck(parsed.value.deck);
  if (!report.ok) throw new Error(`Example deck is invalid: ${report.errors.map((i) => i.code).join(', ')}`);
  const out: LiveFile[] = [];
  const fonts = new Map<string, Uint8Array>();
  const variants = (deck: Deck, name: string, aspects: readonly Aspect[], folder: (aspect: Aspect) => string): void => {
    const base = BUILTIN_THEMES[name as BuiltinThemeName];
    const theme = resolveTheme({ ...base, fontFiles: allFontFiles });
    if (!theme.ok) throw new Error(`Theme ${name} does not resolve: ${JSON.stringify(theme.error)}`);
    for (const aspect of aspects) {
      const rendered = renderDeck({ deck, theme: theme.value, options: { aspect }, assets });
      if (!rendered.ok) throw new Error(`Render of ${name} ${aspect} failed`);
      for (const file of rendered.value.files) {
        if (file.path.endsWith('.woff2')) fonts.set(file.path.split('/').pop() ?? file.path, file.content as Uint8Array);
        else if (file.path.endsWith('.css')) out.push({ path: `${folder(aspect)}/${file.path}`, content: shareFonts(text(file.content)) });
        else out.push({ path: `${folder(aspect)}/${file.path}`, content: file.content });
      }
      // Multi-file output refers to deck images by their path, next to the pages.
      for (const [path, content] of Object.entries(assets)) out.push({ path: `${folder(aspect)}/${path}`, content });
    }
  };
  const { deck } = parsed.value;
  for (const name of DEFAULTS.theme.builtIn) {
    variants(deck, name, DEFAULTS.theme.aspectRatios, (aspect) => liveId(name, aspect));
    // The runtime syncs pages of one deck id through the browser. Static previews get an id of
    // their own, so they never fight with the interactive pair over the current slide.
    const preview = { ...deck, meta: { ...deck.meta, title: `${deck.meta.title} (${name} preview)` } };
    variants(preview, name, ['16:9'], () => previewId(name));
  }
  for (const [file, content] of fonts) out.push({ path: `${FONT_DIR}/${file}`, content });
  return out;
}

/** Images of an example deck folder, keyed the way the deck refers to them (`images/name.png`). */
export function loadAssets(deckDir: string): AssetMap {
  const entries = ['images', 'media'].flatMap((folder) => {
    const dir = join(deckDir, folder);
    if (!existsSync(dir)) return [];
    return readdirSync(dir).map((name): [string, Uint8Array] => [`${folder}/${name}`, new Uint8Array(readFileSync(join(dir, name)))]);
  });
  return Object.fromEntries(entries);
}
