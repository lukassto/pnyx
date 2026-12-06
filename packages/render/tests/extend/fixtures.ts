import { parseDeck } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { renderDeck } from '../../src/output/render';
import type { RenderInput } from '../../src/types';
import { mustTheme, png } from '../fixtures/deck';
import type { BuiltinThemeName } from '../../src/theme/builtin/index';

/** Parses deck.md text and fails the test when it is invalid. */
export function deckOf(source: string): Deck {
  const parsed = parseDeck(source);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
  return parsed.value.deck;
}

export const HEAD = (trust = 'extended'): string => `---\ntitle: Extend\ntrust: ${trust}\n---\n\n`;

export function render(
  deck: Deck,
  extra: Partial<RenderInput> = {},
  theme: BuiltinThemeName = 'cyan-mint',
) {
  return renderDeck({
    deck,
    theme: mustTheme(theme),
    assets: { 'images/bg.png': png() },
    options: { singleFile: true },
    ...extra,
  });
}

export function page(result: ReturnType<typeof render>, name = 'index.html'): string {
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  const file = result.value.files.find((f) => f.path === name);
  return typeof file?.content === 'string' ? file.content : '';
}

export const LAYOUT_YAML = {
  name: 'hero',
  fields: {
    heading: { type: 'text', required: true, max: 60 },
    points: { type: 'list', maxItems: 4 },
    cards: { type: 'items', fields: ['t', 'd'], maxItems: 3 },
  },
};

export const LAYOUT_HTML =
  '<h2 class="hero-h" data-anim="fade-up">{{heading}}</h2>{{#each points}}<p class="pt">{{{md this}}}</p>{{/each}}{{#each cards}}<pnx-component name="chip" label="{{t}}" />{{/each}}';

export interface PageJson {
  readonly trust: {
    level: string;
    cssBytes: number;
    cssRules: number;
    layouts: number;
    scripts: number;
  };
  readonly slides: readonly { steps?: number }[];
}

/** The JSON of the `pnx-data` element of a page. */
export function dataOf(out: string): PageJson {
  return JSON.parse(/id="pnx-data">(.*?)<\/script>/.exec(out)?.[1] ?? '{}') as PageJson;
}
