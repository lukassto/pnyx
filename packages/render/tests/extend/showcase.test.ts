import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyTheme } from '../../src/extend/apply-theme';
import { renderDeck } from '../../src/output/render';
import { mustTheme } from '../fixtures/deck';
import { dataOf, page } from './fixtures';
import { showcaseDeck, showcasePack, showcaseProject } from './load-showcase';

const parsed = showcaseDeck();
const deck = parsed.deck;

describe('examples/showcase', () => {
  it('parses without warnings and uses the extended level', () => {
    expect(parsed.warnings).toEqual([]);
    expect(deck.meta.trust).toBe('extended');
  });

  const primary = renderDeck({
    deck,
    theme: mustTheme('bold-gradient'),
    project: showcaseProject(),
    options: { singleFile: true },
  });

  it('renders cleanly with the project layout, components, icons and CSS', () => {
    expect(primary.ok).toBe(true);
    if (!primary.ok) return;
    expect(primary.value.warnings.map((w) => `${w.code} ${w.message}`)).toEqual([]);
    const out = page(primary);
    expect(out).toContain('data-layout="pillars"');
    expect(out).toContain('class="pl-card"');
    expect(out).toContain('<ellipse');
    expect(out).toContain('@keyframes pnx-k-pillars-pl-glow');
    expect(out).toContain('data-anim="count-up"');
    const data = dataOf(out);
    expect(data.slides[4]?.steps ?? 0).toBeGreaterThanOrEqual(2);
    expect(data.trust.level).toBe('extended');
  });

  it('restyles with a theme pack and leaves every word of the content alone', () => {
    const applied = applyTheme(deck, showcasePack(), {
      project: showcaseProject(),
      options: { singleFile: true },
    });
    if (!applied.ok) throw new Error(JSON.stringify(applied.error));
    const result = renderDeck(applied.value);
    expect(result.ok && result.value.warnings.map((w) => w.message)).toEqual([]);
    const words = (html: string) =>
      (html.match(/Three things to|Pace|Focus|Calm|Make it move/g) ?? []).join();
    expect(words(page(result))).toBe(words(page(primary)));
    expect(page(result)).toContain('data-theme="blueprint"');
  });

  it('writes both renders for the visual check when asked to', () => {
    const dir = process.env.PNYX_SHOTS_DIR;
    if (dir === undefined) return;
    mkdirSync(dir, { recursive: true });
    const applied = applyTheme(deck, showcasePack(), {
      project: showcaseProject(),
      options: { singleFile: true },
    });
    if (!applied.ok || !primary.ok) throw new Error('render failed');
    const second = renderDeck(applied.value);
    writeFileSync(join(dir, 'bold-gradient.html'), page(primary));
    writeFileSync(join(dir, 'blueprint.html'), page(second));
    expect(true).toBe(true);
  });
});
