import { describe, expect, it } from 'vitest';
import { applyTheme } from '../../src/extend/apply-theme';
import { renderDeck } from '../../src/output/render';
import { BUILTIN_THEMES } from '../../src/theme/builtin/index';
import { HEAD, LAYOUT_HTML, LAYOUT_YAML, deckOf, page } from './fixtures';

const deck = deckOf(
  `${HEAD()}::: custom\nlayout: hero\ndata:\n  heading: Pack heading\n:::\n\n---\n\n::: stat\nvalue: 92%\nlabel: of talks\n:::\n`,
);
const pack = {
  name: 'noir',
  theme: BUILTIN_THEMES['mono-terminal'],
  layouts: [
    { name: 'hero', html: LAYOUT_HTML, css: '.hero-h{letter-spacing:.2em}', yaml: LAYOUT_YAML },
  ],
  components: { chip: '<i>{{label}}</i>' },
  icons: { spark: '<svg viewBox="0 0 8 8"><path d="M0 0L8 8"/></svg>' },
  css: ':scope{--pnx-accent:#00ff99}',
};

describe('applyTheme', () => {
  const applied = applyTheme(deck, pack, { options: { singleFile: true } });

  it('keeps the very same deck and swaps theme, layouts and CSS', () => {
    expect(applied.ok).toBe(true);
    if (!applied.ok) return;
    expect(applied.value.deck).toBe(deck);
    const out = page(renderDeck(applied.value));
    expect(out).toContain('data-theme="mono-terminal"');
    expect(out).toContain('Pack heading');
    expect(out).toContain('.pnx-slide[data-layout="hero"] .hero-h{letter-spacing:.2em}');
    expect(out).toContain('.pnx-stage{--pnx-accent:#00ff99}');
  });

  it('gives the content of every slide in two themes', () => {
    const plain = { ...applied };
    if (!plain.ok) return;
    const other = applyTheme(
      deck,
      { ...pack, name: 'warm', theme: BUILTIN_THEMES['warm-editorial'] },
      { options: { singleFile: true } },
    );
    if (!other.ok) return;
    const text = (html: string) => html.match(/92%|Pack heading/g)?.join();
    expect(text(page(renderDeck(plain.value)))).toBe(text(page(renderDeck(other.value))));
  });
});
