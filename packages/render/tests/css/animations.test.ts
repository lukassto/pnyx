import { describe, expect, it } from 'vitest';
import { printCss } from '../../src/css/print';
import { presetCss } from '../../src/css/presets';
import { anim, animationCss, RUNTIME_PRESETS } from '../../src/css/animations';
import { fitCss } from '../../src/layouts/fit';
import { fitAttr } from '../../src/layouts/fit';
import { CHROME_CSS } from '../../src/runtime/bridge';

describe('animation presets', () => {
  it('are all shipped by the runtime stylesheet', () => {
    for (const name of RUNTIME_PRESETS) expect(CHROME_CSS).toContain(`data-anim='${name}'`);
  });

  it('adds checked extra presets and drops unsafe ones', () => {
    const css = animationCss({
      pop: { keyframes: 'from{opacity:0}to{opacity:1}' },
      'bad name': { keyframes: 'from{opacity:0}' },
      evil: { keyframes: 'from{background:url(https://x.test/a)}' },
      'fade-up': { keyframes: 'from{opacity:0}' },
    });
    expect(css).toContain('@keyframes pnx-a-pop');
    expect(css).toContain('[data-anim-run][data-anim="pop"]');
    expect(css).not.toContain('evil');
    expect(css).not.toContain('bad name');
    expect(css).not.toContain('pnx-a-fade-up');
  });

  it('sets the attributes the runtime reads', () => {
    expect(anim('zoom')).toBe(' data-anim="zoom" data-stagger="70"');
  });
});

describe('auto-fit', () => {
  it('steps text down by length at build time', () => {
    expect(fitAttr('Short', 'hero')).toBe('');
    expect(fitAttr('x'.repeat(40), 'hero')).toBe(' data-fit="1"');
    expect(fitAttr('x'.repeat(80), 'hero')).toBe(' data-fit="3"');
    expect(fitAttr(undefined, 'quote')).toBe('');
    expect(fitCss()).toContain('[data-fit="3"]{--pnx-fit:0.64}');
  });

  it('shows the children of a stagger in print and static mode', () => {
    // Regression: the chips of the showcase stayed at opacity 0, which lint read as contrast 1:1.
    expect(presetCss(new Set(['stagger']))).toContain(
      '.pnx-print [data-anim="stagger"]>*{opacity:1!important',
    );
    expect(printCss({ w: 1920, h: 1080 })).toContain(
      '[data-anim="stagger"]>*{animation:none!important;opacity:1!important}',
    );
  });
});
