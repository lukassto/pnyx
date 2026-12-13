import { describe, expect, it } from 'vitest';
import type { Theme } from '@pnyx/core';
import { CODE_FADE } from '../../src/layouts/code-css';
import { BUILTIN_THEMES } from '../../src/theme/builtin/index';
import { contrastRatio } from '../../src/theme/color';
import { CODE_CONTRAST, codePalette, mix } from '../../src/theme/code-palette';
import type { CodeTokenRole } from '../../src/theme/code-palette';
import { compileThemeCss } from '../../src/theme/compile';

/** The minimums the task sets; the palette may only be stricter. */
const FLOOR: Readonly<Record<CodeTokenRole, number>> = {
  plain: 4.5,
  key: 4.5,
  string: 4.5,
  number: 4.5,
  keyword: 4.5,
  type: 4.5,
  fn: 4.5,
  comment: 3,
  punct: 3,
};

type Colors = Theme['colors'];

const schemes = Object.entries(BUILTIN_THEMES).flatMap(([name, theme]) => {
  const t: Theme = theme;
  const own: [string, Colors][] = [[`${name} main`, t.colors]];
  if (t.colorsAlt === undefined) return own;
  const alt = Object.fromEntries(Object.entries(t.colorsAlt).filter(([, v]) => v !== undefined));
  const merged: Colors = { ...t.colors, ...alt };
  return [...own, [`${name} alt`, merged] as [string, Colors]];
});

describe('code palette', () => {
  it('covers both schemes of a theme that has one', () => {
    expect(schemes.map(([label]) => label)).toContain('clean-light alt');
  });

  it.each(schemes)('%s: every token reads on the panel and on a highlighted line', (_, colors) => {
    const palette = codePalette(colors);
    for (const [role, color] of Object.entries(palette.tokens)) {
      const min = Math.max(FLOOR[role as CodeTokenRole], CODE_CONTRAST[role as CodeTokenRole]);
      for (const ground of [palette.bg, palette.hl])
        expect(contrastRatio(color, ground), role).toBeGreaterThanOrEqual(min);
    }
  });

  it.each(schemes)('%s: a dimmed line still reaches the text contrast', (_, colors) => {
    const palette = codePalette(colors);
    for (const [role, color] of Object.entries(palette.tokens)) {
      const dimmed = mix(palette.tokens.comment, color, CODE_FADE);
      expect(contrastRatio(dimmed, palette.bg), role).toBeGreaterThanOrEqual(4.5);
    }
  });

  it.each(schemes)('%s: keys, values and strings look different', (_, colors) => {
    const { tokens } = codePalette(colors);
    const differ = (a: CodeTokenRole, b: CodeTokenRole): boolean =>
      JSON.stringify(tokens[a]) !== JSON.stringify(tokens[b]);
    // mono-bw has one accent equal to ink, so keys and values share a colour by design there.
    if (colors.accent.toLowerCase() !== colors.ink.toLowerCase())
      expect(differ('key', 'plain')).toBe(true);
    expect(differ('string', 'plain')).toBe(true);
    expect(differ('comment', 'plain')).toBe(true);
  });

  it('writes the palette as tokens for the theme and its alternate scheme', () => {
    const css = compileThemeCss({
      name: 'clean-light',
      theme: BUILTIN_THEMES['clean-light'],
      fonts: [],
      warnings: [],
    });
    const root = css.slice(css.indexOf(':root{'));
    for (const role of Object.keys(CODE_CONTRAST))
      expect(root).toContain(`--pnx-code-${role}:oklch(`);
    expect(css).toMatch(/:root\[data-scheme="alt"\]\{[^}]*--pnx-code-bg:oklch\(/);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });
});
