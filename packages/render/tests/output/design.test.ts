import { describe, expect, it } from 'vitest';
import type { Deck, LayerItem, Slide, Theme } from '@pnyx/core';
import { renderDeck } from '../../src/output/render';
import { BUILTIN_THEMES } from '../../src/theme/builtin/index';
import { resolveTheme } from '../../src/theme/resolve';
import type { AssetMap, RenderOptions } from '../../src/types';
import { STARTER, STARTER_ASSETS, deckWith, fileOf, slideOf } from '../fixtures/deck';

const enc = (text: string): Uint8Array => new TextEncoder().encode(text);
const PLAIN_SVG = enc(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle r="4"/></svg>',
);

function themeWith(extra: Partial<Theme>): Theme {
  return { ...BUILTIN_THEMES['cyan-mint'], name: 'mine', ...extra };
}

function render(deck: Deck, theme: Theme, assets: AssetMap = {}, options: RenderOptions = {}) {
  const resolved = resolveTheme(theme);
  if (!resolved.ok) throw new Error(JSON.stringify(resolved.error));
  return renderDeck({
    deck,
    theme: resolved.value,
    options,
    assets: { ...STARTER_ASSETS, 'art/figure.svg': PLAIN_SVG, ...assets },
  });
}

function page(deck: Deck, theme: Theme, assets: AssetMap = {}, options: RenderOptions = {}) {
  const out = render(deck, theme, assets, options);
  if (!out.ok) throw new Error(JSON.stringify(out.error));
  const html = fileOf(out.value, 'index.html');
  return { html, css: options.singleFile === true ? html : fileOf(out.value, 'assets/deck.css') };
}

/** The markup of one slide section, found by its id. */
const section = (html: string, id: string): string => {
  const start = html.indexOf(`id="s-${id}"`);
  const end = html.indexOf('</section>', start);
  return html.slice(start, end);
};

const FIGURE: LayerItem = {
  image: 'art/figure.svg',
  position: 'right',
  opacity: 0.2,
  on: 'content',
};
const three = [slideOf('title'), slideOf('cards'), slideOf('closing')];

describe('layers', () => {
  it('draws a theme layer behind the frame of every slide it names', () => {
    const { html, css } = page(deckWith(three), themeWith({ layers: [FIGURE] }));
    expect(section(html, three[0]?.id ?? '')).not.toContain('pnx-layer');
    expect(section(html, three[2]?.id ?? '')).not.toContain('pnx-layer');
    const cards = section(html, three[1]?.id ?? '');
    expect(cards).toContain('<div class="pnx-layers" aria-hidden="true"><img class="pnx-layer"');
    expect(cards.indexOf('pnx-layers')).toBeLessThan(cards.indexOf('pnx-frame'));
    expect(cards).toContain('style="--pnx-ls:70%;--pnx-lo:0.2"');
    expect(css).toContain('.pnx-layer[data-pos="right"]');
  });

  it('lets a slide replace the theme layers or hide them', () => {
    const own = { ...slideOf('cards'), layers: [{ image: 'art/figure.svg', position: 'full' }] };
    const none = { ...slideOf('stat'), layers: 'none' };
    const { html } = page(
      deckWith([own, none] as Slide[]),
      themeWith({ layers: [{ ...FIGURE, on: 'all' }] }),
    );
    expect(section(html, own.id)).toContain('data-pos="full"');
    expect(section(html, own.id)).toContain('<div class="pnx-layer-scrim" style="--pnx-lsc:0.55">');
    expect(section(html, none.id)).not.toContain('pnx-layer');
  });

  it('writes no layer CSS and no layer markup for a deck without layers', () => {
    const { html, css } = page(deckWith(three), themeWith({}));
    expect(html).not.toContain('pnx-layer');
    expect(css).not.toContain('.pnx-layer');
  });

  it('refuses an SVG layer with a script, a handler or a link to another file', () => {
    const bad = [
      '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><rect/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://example.org/x.png"/></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><foreignObject><p>x</p></foreignObject></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><a xlink:href="javascript:alert(1)"><rect/></a></svg>',
      '<svg xmlns="http://www.w3.org/2000/svg"><style>@import "x.css";</style></svg>',
    ];
    for (const svg of bad) {
      const out = render(deckWith([slideOf('cards')]), themeWith({ layers: [FIGURE] }), {
        'art/figure.svg': enc(svg),
      });
      expect(out.ok, svg).toBe(false);
      if (!out.ok) expect(out.error.map((i) => i.code)).toContain('E_RENDER_LAYER_UNSAFE');
    }
  });

  it('reports a missing layer picture and never writes its path unchecked', () => {
    const out = render(
      deckWith([slideOf('cards')]),
      themeWith({ layers: [{ image: 'art/missing.png' }] }),
    );
    expect(out.ok).toBe(false);
    if (!out.ok) expect(out.error.map((i) => i.code)).toContain('E_RENDER_IMAGE_MISSING');
  });

  it('inlines the picture in single-file output', () => {
    const { html } = page(
      deckWith([slideOf('cards')]),
      themeWith({ layers: [FIGURE] }),
      {},
      {
        singleFile: true,
      },
    );
    expect(html).toContain('class="pnx-layer" src="data:image/svg+xml;base64,');
  });

  it('warns about a strong layer behind text without a scrim', () => {
    const strong = { image: 'art/figure.svg', position: 'center', opacity: 0.9 } as const;
    const out = render(deckWith([slideOf('cards')]), themeWith({ layers: [strong] }));
    expect(out.ok && out.value.warnings.map((w) => w.code)).toContain('E_RENDER_LAYER_STRONG');
    const corner = { ...strong, position: 'bottom-right' } as const;
    const quiet = render(deckWith([slideOf('cards')]), themeWith({ layers: [corner] }));
    expect(quiet.ok && quiet.value.warnings.map((w) => w.code)).not.toContain(
      'E_RENDER_LAYER_STRONG',
    );
  });
});

describe('slide number and progress', () => {
  const deck = (brand: object) =>
    ({ ...deckWith(three), meta: { ...STARTER.meta, brand } }) as Deck;

  it('is off by default and in every built-in theme', () => {
    const { html, css } = page(deck({}), themeWith({}));
    expect(html).not.toContain('pnx-slide-num');
    expect(html).not.toContain('pnx-slide-progress');
    expect(css).not.toContain('.pnx-slide-num');
    for (const theme of Object.values(BUILTIN_THEMES))
      expect(theme.brand?.slideNumber ?? theme.brand?.progress).toBeUndefined();
  });

  it('numbers the content slides and leaves the title and closing clean', () => {
    const { html } = page(deck({ slideNumber: '{nn} of {total}', progress: 'bar' }), themeWith({}));
    expect(section(html, three[1]?.id ?? '')).toContain('>02 of 3</span>');
    expect(section(html, three[0]?.id ?? '')).not.toContain('pnx-slide-num');
    expect(section(html, three[2]?.id ?? '')).not.toContain('pnx-slide-num');
    expect(section(html, three[0]?.id ?? '')).toContain('style="--pnx-sp:0.3333;--pnx-sph:4px"');
    expect(section(html, three[2]?.id ?? '')).toContain('--pnx-sp:1;');
  });

  it('escapes the format even when it did not pass the schema', () => {
    const { html } = page(deck({ slideNumber: '<img src=x onerror=alert(1)>{n}' }), themeWith({}));
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;2');
  });

  it('sits beside the pnyx mark, or where the theme says when the mark is off', () => {
    const theme = themeWith({
      brand: { slideNumber: true, slideNumberPosition: 'bottom-left', progress: 'bar' },
    });
    const marked = page(deck({}), theme).html;
    expect(marked).toContain('data-corner="bottom-right">2 / 3</span>');
    const plain = page(deck({}), theme, {}, { watermark: false }).html;
    expect(plain).toContain('data-corner="bottom-left">2 / 3</span>');
    expect(plain).toContain('<footer class="pnx-foot" data-num="left">');
  });

  it('lets the deck switch off what the theme turns on', () => {
    const theme = themeWith({ brand: { slideNumber: true, progress: 'bar' } });
    const { html } = page(deck({ slideNumber: false, progress: 'none' }), theme);
    expect(html).not.toContain('pnx-slide-num');
    expect(html).not.toContain('pnx-slide-progress');
  });
});

describe('motion defaults', () => {
  it('changes the entrance, stagger and length where the slide sets none', () => {
    const theme = themeWith({
      motion: { enter: 'blur-in', stagger: 120, duration: 600, transition: 'rise' },
    });
    const { html } = page(deckWith([slideOf('cards')]), theme);
    expect(html).toContain('data-anim="blur-in" data-duration="600" data-stagger="120"');
    expect(html).not.toContain('data-anim="fade-up"');
    expect(html).toContain('<main class="pnx-viewport" data-transition="rise">');
  });

  it('keeps the slide anim and an item preset ahead of the theme', () => {
    const cards = slideOf('cards') as Extract<Slide, { type: 'cards' }>;
    const first = { ...cards.cards[0], animate: 'pop' } as (typeof cards.cards)[number];
    const slide = { ...cards, cards: [first, ...cards.cards.slice(1)], anim: 'zoom' } as Slide;
    const { html } = page(deckWith([slide]), themeWith({ motion: { enter: 'blur-in' } }));
    expect(html).toContain('data-own data-anim="pop"');
    expect(html).toContain('data-anim="zoom"');
    expect(html).not.toContain('blur-in');
  });

  it('leaves the viewport without a transition when the theme sets none', () => {
    expect(page(deckWith([slideOf('cards')]), themeWith({})).html).toContain(
      '<main class="pnx-viewport">',
    );
  });
});

describe('cards and table', () => {
  it('lays out six cards and highlights two columns', () => {
    const cards = slideOf('cards') as Extract<Slide, { type: 'cards' }>;
    const six = {
      ...cards,
      cards: Array.from({ length: 6 }, (_, i) => ({ title: `C${i}`, text: 'Short' })),
    };
    const table = { ...slideOf('table'), highlight: [1, 2] } as Slide;
    const { html } = page(deckWith([six, table]), themeWith({}));
    expect(html).toContain('data-count="6"');
    expect(section(html, table.id).match(/<th class="pnx-col-hl">/g)?.length).toBe(2);
  });
});
