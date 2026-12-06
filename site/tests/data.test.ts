import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DEFAULTS } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { copyDemos, findBuiltExamples } from '../scripts/copy-demos.mjs';
import { SAMPLE_ISSUE } from '../src/data/agent-loop.ts';
import { listDemos } from '../src/data/demos.ts';
import { FACTS } from '../src/data/landing.ts';
import { NAME } from '../src/data/name.ts';
import { SAMPLE_SLIDE_ID, slideSource } from '../src/data/format-sample.ts';
import { findShowcase, SHOWCASE_ID } from '../src/data/showcase.ts';
import { MOODS, THEMES } from '../src/data/themes.ts';
import { isCurrent, NAV } from '../src/config/site.ts';
import { SOCIAL_CARD } from '../src/config/brand.ts';
import { BRAND_FILES, copyBrand } from '../scripts/copy-brand.mjs';
import { buildLiveDemos, liveId, loadAssets, previewId } from '../scripts/live-demos.ts';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

describe('themes', () => {
  it('lists exactly the built-in themes of the core', () => {
    expect(THEMES.map((t) => t.id)).toEqual([...DEFAULTS.theme.builtIn]);
  });
  it('has a mood for every theme and swatches from the renderer', () => {
    expect(Object.keys(MOODS).sort()).toEqual([...DEFAULTS.theme.builtIn].sort());
    expect(THEMES[0]?.swatches.map((s) => s.name)).toContain('accent');
    expect(THEMES.every((t) => t.liveId === previewId(t.id))).toBe(true);
  });
});

describe('landing facts', () => {
  it('come from the core defaults', () => {
    const values = FACTS.map((f) => f.value);
    expect(values).toContain(String(DEFAULTS.theme.builtIn.length));
    expect(values).toContain(String(DEFAULTS.deck.maxSlides));
  });
});

describe('agent loop sample', () => {
  it('fills the catalog message and fix without leftover placeholders', () => {
    expect(SAMPLE_ISSUE.message).toContain(String(DEFAULTS.words.title));
    expect(`${SAMPLE_ISSUE.message}${SAMPLE_ISSUE.fix}`).not.toMatch(/[{}]/);
  });
});

describe('format sample', () => {
  it('is cut from the real example deck', () => {
    const deck = readFileSync(resolve(__dirname, '..', '..', 'examples', 'starter', 'deck.md'), 'utf8');
    const text = slideSource(deck, SAMPLE_SLIDE_ID);
    expect(text.startsWith('::: cards')).toBe(true);
    expect(text).toContain('Notes:');
    expect(() => slideSource(deck, 'missing')).toThrow();
  });
});

describe('demos', () => {
  it('skips cleanly when nothing was built', () => {
    const root = mkdtempSync(join(tmpdir(), 'demos-'));
    expect(findBuiltExamples(join(root, 'missing'))).toEqual([]);
    expect(copyDemos(join(root, 'missing'), join(root, 'out'))).toEqual([]);
    expect(listDemos(join(root, 'out'))).toEqual([]);
  });
  it('copies a built example and lists it', () => {
    const root = mkdtempSync(join(tmpdir(), 'demos-'));
    mkdirSync(join(root, 'examples', 'a', 'dist'), { recursive: true });
    writeFileSync(join(root, 'examples', 'a', 'dist', 'index.html'), '<p>a</p>');
    mkdirSync(join(root, 'examples', 'b'), { recursive: true });
    expect(copyDemos(join(root, 'examples'), join(root, 'out'))).toEqual(['a']);
    expect(listDemos(join(root, 'out'))).toEqual([{ id: 'a', path: '/demos/a/index.html' }]);
  });
});

describe('navigation', () => {
  it('marks the format page, not the docs link, as current', () => {
    const [docs, format] = NAV;
    const path = '/pnyx/docs/reference/format/';
    expect(docs && isCurrent(docs, path)).toBe(false);
    expect(format && isCurrent(format, path)).toBe(true);
  });
  it('has no comparison link anywhere in the navigation', () => {
    expect(JSON.stringify(NAV).toLowerCase()).not.toContain('comparison');
  });
});

describe('name and showcase', () => {
  it('states pronunciation and Greek spelling', () => {
    expect(NAME.hint).toBe('pnyx (p-niks)');
    expect(NAME.greek).toBe('Πνύξ');
  });
  it('shows the showcase section only when its demo was built', () => {
    expect(findShowcase([])).toBeUndefined();
    expect(findShowcase([{ id: SHOWCASE_ID, path: `/demos/${SHOWCASE_ID}/index.html` }])?.id).toBe(SHOWCASE_ID);
  });
});

describe('brand files', () => {
  it('copies the final assets and the social card has the declared size', () => {
    const root = mkdtempSync(join(tmpdir(), 'brand-'));
    expect(copyBrand(undefined, root)).toBe(BRAND_FILES.length);
    const png = readFileSync(join(root, SOCIAL_CARD.file));
    expect(png.readUInt32BE(16)).toBe(SOCIAL_CARD.width);
    expect(png.readUInt32BE(20)).toBe(SOCIAL_CARD.height);
    expect(() => copyBrand(join(root, 'none'), root)).toThrow(/missing/);
  });
});

describe('live demo build', () => {
  it('renders every theme and aspect with shared fonts', () => {
    const source = readFileSync(resolve(__dirname, '..', '..', 'examples', 'starter', 'deck.md'), 'utf8');
    const files = buildLiveDemos(source, loadAssets(resolve(__dirname, '..', '..', 'examples', 'starter')));
    const paths = files.map((f) => f.path);
    for (const theme of DEFAULTS.theme.builtIn)
      for (const aspect of DEFAULTS.theme.aspectRatios) {
        const id = liveId(theme, aspect);
        for (const file of ['index.html', 'notes.html', 'assets/deck.css', 'assets/deck.js', 'assets/notes.js']) expect(paths).toContain(`${id}/${file}`);
      }
    expect(paths).toContain(`${previewId('mono-bw')}/index.html`);
    expect(paths.filter((p) => p.endsWith('.woff2')).every((p) => p.startsWith('fonts/'))).toBe(true);
    const css = files.find((f) => f.path === 'cyan-mint-16x9/assets/deck.css')?.content;
    expect(String(css)).toContain('url(../../fonts/');
    expect(String(css)).not.toMatch(/url\([a-z]+\.woff2\)/);
  });
});
