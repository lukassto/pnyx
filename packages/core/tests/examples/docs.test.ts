import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults';
import { SLIDE_TYPES } from '../../src/schema/slide';
import { THEME_COLOR_KEYS } from '../../src/schema/theme';

const read = (name: string): string =>
  readFileSync(new URL(`../../../../docs/reference/${name}`, import.meta.url), 'utf8');
const format = read('format.md');
const theme = read('theme-schema.md');

describe('reference docs stay consistent with the schema', () => {
  it('documents every slide type', () => {
    for (const type of SLIDE_TYPES) expect(format).toContain(`### \`${type}\``);
  });

  it('documents the built-in themes, colours and aspect ratios', () => {
    for (const name of DEFAULTS.theme.builtIn) {
      expect(format).toContain(name);
      expect(theme).toContain(name);
    }
    for (const key of THEME_COLOR_KEYS) expect(theme).toContain(`\`${key}\``);
    for (const ratio of DEFAULTS.theme.aspectRatios) expect(theme).toContain(ratio);
  });

  it('states the main limits from the config', () => {
    const w = DEFAULTS.words;
    const i = DEFAULTS.items;
    expect(format).toContain(`${w.title} words`);
    expect(format).toContain(`${i.cards.min} to ${i.cards.max} cards`);
    expect(format).toContain(`${i.steps.min} to ${i.steps.max} entries`);
    expect(format).toContain(`${i.timeline.min} to ${i.timeline.max} entries`);
    expect(format).toContain(
      `${DEFAULTS.text.codeLines} lines, ${DEFAULTS.text.codeLineLength} characters per line`,
    );
    expect(format).toContain(`${DEFAULTS.deck.maxSlides} slides`);
    expect(format).toContain(`${w.cardBodyWithFour} words`);
  });

  it('follows the writing rules: no em dashes, no spaced en dashes, sentence-case headings', () => {
    for (const text of [format, theme, read('error-codes.md')]) {
      expect(text).not.toMatch(/\u2014| \u2013 /);
      for (const heading of text.match(/^#{1,4} .+$/gm) ?? []) {
        const words = heading
          .replace(/^#+ /, '')
          .replace(/`[^`]*`/g, '')
          .split(' ')
          .slice(1);
        for (const word of words) expect(word, heading).not.toMatch(/^[A-Z][a-z]+$/);
      }
    }
  });
});
