import { readFileSync } from 'node:fs';
import { serializePnyxFile } from '@pnyx/core';
import { BUILTIN_THEMES } from '@pnyx/render';
import { describe, expect, it } from 'vitest';
import { buildService } from '../../src/services/build';
import { validateService } from '../../src/services/validate';
import { makeDeps, noLint, VALID_DECK } from '../../src/testing/deps';
import { textOf } from '../../src/testing/memory-fs';

const PNG = new Uint8Array(readFileSync(new URL('../fixtures/pixel.png', import.meta.url)));
const SVG = new TextEncoder().encode(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><circle r="4"/></svg>',
);
const input = { deck: 'deck.md', output: 'dist', singleFile: false, lint: false };

const theme = (extra: object): string => {
  const text = serializePnyxFile('theme', {
    ...BUILTIN_THEMES['clean-light'],
    name: 'brand',
    ...extra,
  });
  return text.ok ? text.value : '';
};

const SLIDE = `\n---\n\n::: statement\nid: behind\ntext: A picture behind\nbackground: image:images/bg.png\nlayers:\n  - image: art/corner.svg\n    position: bottom-right\n:::\n\nNotes:\nLook behind.\n`;

describe('pictures behind slides', () => {
  it('loads background images and slide layers from the deck folder', async () => {
    const { deps, fs } = makeDeps(
      { 'deck.md': `${VALID_DECK}${SLIDE}`, 'images/bg.png': PNG, 'art/corner.svg': SVG },
      { lint: noLint },
    );
    const r = await buildService(deps, input);
    expect(r.ok, JSON.stringify(r.ok ? '' : r.error)).toBe(true);
    expect(fs.files.has('dist/images/bg.png')).toBe(true);
    expect(fs.files.has('dist/art/corner.svg')).toBe(true);
    expect(textOf(fs, 'dist/index.html')).toContain('class="pnx-layer" src="art/corner.svg"');
  });

  it('names a missing layer picture with its slide', async () => {
    const { deps } = makeDeps({ 'deck.md': `${VALID_DECK}${SLIDE}`, 'images/bg.png': PNG });
    const r = await validateService(deps, { deck: 'deck.md', strict: false });
    const problems = r.ok ? [] : r.error;
    expect(problems.map((p) => [p.code, p.slide])).toContainEqual(['E_RENDER_IMAGE_MISSING', 3]);
  });

  it('loads the layers of a theme file from the deck folder', async () => {
    const { deps, fs } = makeDeps(
      {
        'deck.md': VALID_DECK.replace('lang: en', 'lang: en\ntheme: brand.pnyx'),
        'brand.pnyx': theme({ layers: [{ image: 'art/corner.svg', on: 'all' }] }),
        'art/corner.svg': SVG,
      },
      { lint: noLint },
    );
    const r = await buildService(deps, input);
    expect(r.ok, JSON.stringify(r.ok ? '' : r.error)).toBe(true);
    expect(fs.files.has('dist/art/corner.svg')).toBe(true);
  });
});
