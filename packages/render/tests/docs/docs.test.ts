import { readFileSync } from 'node:fs';
import { SLIDE_TYPES } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { FONT_MANIFEST } from '../../src/fonts/manifest';
import { BUILTIN_THEMES } from '../../src/theme/builtin/index';
import { checkContrast } from '../../src/theme/contrast';

const read = (name: string): string =>
  readFileSync(new URL(`../../../../docs/reference/${name}`, import.meta.url), 'utf8');
const themes = read('themes.md');
const types = read('slide-types.md');
const api = read('render-api.md');
const names = Object.keys(BUILTIN_THEMES) as (keyof typeof BUILTIN_THEMES)[];

describe('reference docs match the code', () => {
  it('lists every slide type', () => {
    for (const type of SLIDE_TYPES) expect(types).toContain(`## \`${type}\``);
  });

  it('lists every theme, token and the final contrast ratios', () => {
    for (const name of names) {
      expect(themes).toContain(`\`${name}\``);
      const theme = BUILTIN_THEMES[name];
      for (const hex of Object.values(theme.colors)) expect(themes).toContain(hex);
      for (const result of checkContrast(theme.colors)) {
        const row = themes.split('\n').find((line) => line.startsWith(`| ${result.pair} |`));
        expect(row, result.pair).toContain(result.ratio.toFixed(2));
      }
    }
  });

  it('lists every font with its size', () => {
    for (const font of FONT_MANIFEST) {
      expect(themes).toContain(`| ${font.family} |`);
      expect(themes).toContain(`${(font.bytes / 1024).toFixed(1)} KB`);
    }
  });

  it('documents the render options and files', () => {
    for (const word of [
      'singleFile',
      'print',
      'assetBase',
      'liveReload',
      'aspect',
      'scheme',
      'index.html',
      'notes.html',
      'assets/deck.css',
    ])
      expect(api).toContain(word);
  });

  it('follows the writing rules: no em dashes, no spaced en dashes, sentence-case headings', () => {
    for (const text of [themes, types, api]) {
      expect(text).not.toMatch(/\u2014| \u2013 /);
      for (const heading of text.split('\n').filter((line) => /^#{2,} /.test(line)))
        expect(heading, heading).not.toMatch(/^#{2,} [A-Z][a-z]+ [A-Z][a-z]+/);
    }
  });
});
