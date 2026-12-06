import { describe, expect, it } from 'vitest';
import { RENDER_DEFAULTS } from '../../src/config/defaults';
import { BASE_CSS } from '../../src/css/base';
import { signatureCss } from '../../src/css/signature/index';
import { tokenCss } from '../../src/css/tokens';
import { BUILTIN_LAYOUTS } from '../../src/layouts/builtin';

const THEMES = [
  'cyan-mint',
  'clean-light',
  'warm-editorial',
  'mono-terminal',
  'bold-gradient',
  'mono-bw',
] as const;

const layoutCss = BUILTIN_LAYOUTS.map((layout) => layout.css).join('\n');
const allCss = `${BASE_CSS}\n${layoutCss}\n${THEMES.map(signatureCss).join('\n')}`;

describe('type scale of content slides', () => {
  it('keeps the page title between 1.5 and 2 times the body size', () => {
    const { title, body } = RENDER_DEFAULTS.type;
    expect(title / body).toBeGreaterThanOrEqual(1.5);
    expect(title / body).toBeLessThanOrEqual(2);
    expect(title).toBeLessThan(RENDER_DEFAULTS.type.h1);
  });

  it('exposes the page title as a token and uses it for the heading', () => {
    expect(tokenCss()).toContain(`--pnx-fs-title:calc(${RENDER_DEFAULTS.type.title}px`);
    expect(BASE_CSS).toMatch(/\.pnx-heading\{font-size:var\(--pnx-fs-title\)/);
  });

  it('anchors the block of a content slide under its title', () => {
    expect(BASE_CSS).toContain('.pnx-frame:has(>.pnx-head)>.pnx-body{align-items:flex-start}');
  });
});

describe('table', () => {
  it('keeps header text at 22 px or more even when the theme scales body text down', () => {
    expect(layoutCss).toContain('font-size:max(22px,calc(24px*var(--pnx-scale-body)))');
  });
});

describe('class names', () => {
  it('never styles a class that the runtime chrome uses for its form controls', () => {
    // `.pnx-num` was the step numeral and a settings input: the chrome gave it 32 px height and a tile.
    for (const clash of ['.pnx-num', '.pnx-idea', '.pnx-select'])
      expect(allCss, clash).not.toContain(`${clash}{`);
    expect(layoutCss).toContain('.pnx-step-num{');
  });

  it('draws the step numeral without a box that is shorter than its glyphs', () => {
    expect(layoutCss).toMatch(/\.pnx-step-num\{[^}]*line-height:1\.1/);
    expect(layoutCss).toMatch(/\.pnx-steps \.pnx-step\{[^}]*text-align:left/);
  });
});

describe('signature fixes', () => {
  it('mono-bw keeps its word spaces', () => {
    const css = signatureCss('mono-bw');
    const spacings = [...css.matchAll(/letter-spacing:(-?[\d.]+)em/g)].map((m) => Number(m[1]));
    for (const value of spacings) expect(value).toBeGreaterThanOrEqual(-0.04);
    expect(css).toMatch(/\.pnx-hero\{[^}]*letter-spacing:-\.025em/);
    expect(css).toMatch(/\.pnx-heading\{[^}]*letter-spacing:-\.015em/);
    expect(css).toContain('word-spacing:.08em');
  });

  it('mono-terminal draws visible card borders and lifts the QR card above the scanlines', () => {
    const css = signatureCss('mono-terminal');
    expect(css).toContain(
      'border:var(--pnx-hair,1px) solid color-mix(in oklab,var(--pnx-accent) 22%,transparent)',
    );
    expect(css).toContain('.pnx-frame{z-index:auto}');
    expect(css).toMatch(/\.pnx-qr-card\{position:relative;z-index:4\}/);
    const overlay = /\.pnx-slide::after\{[^}]*z-index:(\d+)/.exec(css);
    expect(Number(overlay?.[1])).toBeLessThan(4);
  });

  it('stops every moving signature under prefers-reduced-motion', () => {
    for (const theme of ['bold-gradient', 'cyan-mint', 'mono-terminal']) {
      const css = signatureCss(theme);
      expect(css, theme).toContain('@media (prefers-reduced-motion:reduce)');
      expect(css, theme).toContain(`[data-theme="${theme}"]`);
    }
    expect(signatureCss('bold-gradient')).toMatch(
      /prefers-reduced-motion:reduce\)\{[^}]*bold-gradient[^}]*animation:none!important/,
    );
  });

  it('gives custom themes no signature, not even for names on the object prototype', () => {
    expect(signatureCss('custom')).toBe('');
    expect(signatureCss('constructor')).toBe('');
  });
});
