// Renders the demo deck of the "Talk to your deck" scene with the real packages: four whole decks
// (the stage) and one single-slide deck per slide and theme (the cards of the strip). Every page
// has its own title, so its sync id is its own and no two pages follow each other.
import { parseDeck, validateDeck } from '@pnyx/core';
import { BUILTIN_THEMES, renderDeck, resolveTheme } from '@pnyx/render';
import { cardFolder, cardsOf, cardTag, sceneDeckSource, STAGES, stageFolder, stageTag } from '../src/data/scene-deck.ts';
import type { SceneDeckOptions, SceneTheme } from '../src/data/scene-deck.ts';
import type { LiveFile } from './live-demos.ts';

const FONT_DIR = 'fonts';
const text = (content: string | Uint8Array): string => (typeof content === 'string' ? content : new TextDecoder().decode(content));
const shareFonts = (css: string): string => css.replace(/url\(([\w.-]+\.woff2)\)/g, `url(../../${FONT_DIR}/$1)`);

function renderOne(options: SceneDeckOptions, folder: string, out: LiveFile[], fonts: Map<string, Uint8Array>): void {
  const parsed = parseDeck(sceneDeckSource(options));
  if (!parsed.ok) throw new Error(`Scene deck ${folder} does not parse: ${parsed.error.map((i) => i.code).join(', ')}`);
  const report = validateDeck(parsed.value.deck);
  if (!report.ok) throw new Error(`Scene deck ${folder} is invalid: ${report.errors.map((i) => i.code).join(', ')}`);
  const theme = resolveTheme(BUILTIN_THEMES[options.theme]);
  if (!theme.ok) throw new Error(`Theme ${options.theme} does not resolve`);
  const rendered = renderDeck({ deck: parsed.value.deck, theme: theme.value, options: { aspect: '16:9' }, assets: {} });
  if (!rendered.ok) throw new Error(`Render of ${folder} failed`);
  for (const file of rendered.value.files) {
    if (file.path.endsWith('.woff2')) fonts.set(file.path.split('/').pop() ?? file.path, file.content as Uint8Array);
    else if (file.path.endsWith('.css')) out.push({ path: `${folder}/${file.path}`, content: shareFonts(text(file.content)) });
    else if (file.path.endsWith('notes.html') || file.path.endsWith('notes.js')) continue;
    else out.push({ path: `${folder}/${file.path}`, content: file.content });
  }
}

export function buildSceneDemos(): LiveFile[] {
  const out: LiveFile[] = [];
  const fonts = new Map<string, Uint8Array>();
  for (const [key, spec] of Object.entries(STAGES) as [keyof typeof STAGES, (typeof STAGES)[keyof typeof STAGES]][]) {
    renderOne({ ...spec, tag: stageTag(key) }, stageFolder(key), out, fonts);
  }
  for (const theme of ['clean-light', 'warm-editorial'] as SceneTheme[]) {
    for (const slide of cardsOf(theme)) {
      renderOne({ theme, timeline: true, build: false, only: [slide], tag: cardTag(theme, slide) }, cardFolder(theme, slide), out, fonts);
    }
  }
  for (const [file, content] of fonts) out.push({ path: `${FONT_DIR}/${file}`, content });
  return out;
}
