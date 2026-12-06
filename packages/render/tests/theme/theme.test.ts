import { validateTheme } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { RENDER_DEFAULTS } from '../../src/config/defaults';
import { contrastRatio, parseColor, toOklch } from '../../src/theme/color';
import { compileThemeCss } from '../../src/theme/compile';
import { checkContrast, CONTRAST_PAIRS } from '../../src/theme/contrast';
import { BUILTIN_THEMES } from '../../src/theme/builtin/index';
import { altColors, resolveTheme } from '../../src/theme/resolve';
import { mustTheme } from '../fixtures/deck';

const names = Object.keys(BUILTIN_THEMES) as (keyof typeof BUILTIN_THEMES)[];

describe('colour maths', () => {
  it('computes WCAG ratios', () => {
    const black = parseColor('#000');
    const white = parseColor('#ffffff');
    expect(contrastRatio(black!, white!)).toBeCloseTo(21, 5);
    expect(contrastRatio(white!, white!)).toBe(1);
    expect(contrastRatio(parseColor('#767676')!, white!)).toBeCloseTo(4.54, 2);
  });

  it('parses hex, rgb and hsl and refuses the rest', () => {
    expect(parseColor('#0f0')).toMatchObject({ r: 0, g: 255, b: 0, a: 1 });
    expect(parseColor('rgb(10 20 30 / 50%)')).toMatchObject({ r: 10, g: 20, b: 30, a: 0.5 });
    expect(parseColor('hsl(0, 100%, 50%)')).toMatchObject({ r: 255, g: 0, b: 0 });
    expect(parseColor('red')).toBeUndefined();
  });

  it('writes oklch', () => {
    expect(toOklch(parseColor('#ffffff')!)).toMatch(/^oklch\(1\.0000 0\.0000 /);
    expect(toOklch({ r: 0, g: 0, b: 0, a: 0.5 })).toContain('/ 0.5');
  });
});

describe.each(names)('built-in theme %s', (name) => {
  const theme = BUILTIN_THEMES[name];
  const schemes = [theme.colors, ...('colorsAlt' in theme ? [altColors(theme)] : [])];

  it('is valid for the core schema', () => {
    expect(validateTheme(theme).ok).toBe(true);
  });

  it('meets every contrast pair', () => {
    for (const colors of schemes) {
      const results = checkContrast(colors);
      expect(results).toHaveLength(CONTRAST_PAIRS.length);
      for (const result of results)
        expect(result.ratio, `${name} ${result.pair}`).toBeGreaterThanOrEqual(result.min);
    }
  });

  it('resolves without warnings and embeds only fonts it uses', () => {
    const resolved = mustTheme(name);
    expect(resolved.warnings).toEqual([]);
    const families = new Set(
      Object.values(theme.fonts).flatMap((r) => [r.family, r.cyrillicFallback]),
    );
    for (const font of resolved.fonts) expect(families.has(font.family)).toBe(true);
  });

  it('compiles to custom properties with embedded fonts and no network', () => {
    const css = compileThemeCss(mustTheme(name));
    expect(css).toContain('--pnx-bg:oklch(');
    expect(css).toContain('--pnx-font-heading:');
    expect(css).toContain('data:font/woff2;base64,');
    expect(css).not.toMatch(/https?:|@import|expression\(/);
  });
});

describe('contrast thresholds', () => {
  it('fail when a theme is too faint', () => {
    const faint = checkContrast({ ...BUILTIN_THEMES['cyan-mint'].colors, ink: '#1B3A45' });
    expect(faint.filter((r) => !r.passes).map((r) => r.pair)).toContain('ink on bg');
  });

  it('keep the thresholds from the design system', () => {
    expect(RENDER_DEFAULTS.contrast.text).toBe(7);
    expect(RENDER_DEFAULTS.contrast.secondary).toBe(4.5);
  });
});

describe('resolveTheme', () => {
  it('refuses unknown names with a code', () => {
    const result = resolveTheme('nope' as never);
    expect(!result.ok && result.error[0]?.code).toBe('E_RENDER_THEME_UNKNOWN');
  });

  it('applies overrides and validates them', () => {
    const result = resolveTheme('clean-light', { colors: { accent: '#ff0000' }, aspect: '4:3' });
    expect(result.ok && result.value.theme.colors.accent).toBe('#ff0000');
    expect(result.ok && result.value.theme.aspect).toBe('4:3');
    const bad = resolveTheme('clean-light', { colors: { accent: 'url(x)' } });
    expect(!bad.ok && bad.error[0]?.code).toBe('E_SCHEMA_INVALID_COLOR');
  });

  it('warns about low contrast instead of failing', () => {
    const result = resolveTheme('clean-light', { colors: { muted: '#dddddd' } });
    expect(result.ok && result.value.warnings.map((w) => w.code)).toContain(
      'E_RENDER_THEME_CONTRAST',
    );
  });

  it('ignores prototype pollution keys in overrides', () => {
    resolveTheme('clean-light', JSON.parse('{"__proto__":{"polluted":true}}') as never);
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('reports a font file that was not provided', () => {
    const base = BUILTIN_THEMES['clean-light'];
    const result = resolveTheme({
      ...base,
      name: 'custom',
      fontFiles: [{ family: 'Brand', src: 'fonts/brand.woff2' }],
    });
    expect(result.ok && result.value.warnings.map((w) => w.code)).toContain(
      'E_RENDER_FONT_MISSING',
    );
  });

  it('embeds a custom font from the assets', () => {
    const base = BUILTIN_THEMES['clean-light'];
    const bytes = new Uint8Array([1, 2, 3]);
    const result = resolveTheme(
      {
        ...base,
        name: 'custom',
        fontFiles: [{ family: 'Brand', src: 'fonts/brand.woff2', weight: 500 }],
      },
      undefined,
      { 'fonts/brand.woff2': bytes },
    );
    expect(result.ok && result.value.fonts.find((f) => f.family === 'Brand')?.data).toBe('AQID');
  });

  it('compile refuses a theme that fails validation', () => {
    const resolved = mustTheme('mono-bw');
    const forged = { ...resolved, theme: { ...resolved.theme, name: 'Bad Name' } };
    expect(() => compileThemeCss(forged)).toThrow();
  });
});
