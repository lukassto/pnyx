import { describe, expect, it } from 'vitest';
import type { Slide } from '@pnyx/core';
import { applyMotion } from '../../src/extend/motion';
import { flowCss } from '../../src/layouts/steps-css';
import { placeCards, ringArcs } from '../../src/layouts/steps-geometry';
import { deckWith, fileOf, mustRender } from '../fixtures/deck';

type Steps = Extract<Slide, { type: 'steps' }>;

const steps = (count: number, extra: Partial<Steps> = {}): Slide =>
  ({
    type: 'steps',
    id: 'flow',
    notes: '',
    title: 'A flow',
    steps: Array.from({ length: count }, (_, i) => ({ title: `Step ${i + 1}`, text: 'Short' })),
    ...extra,
  }) as Slide;

function built(slide: Slide) {
  const out = mustRender(deckWith([slide]));
  const html = fileOf(out, 'index.html');
  const css = fileOf(out, 'assets/deck.css');
  const data = /id="pnx-data">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '{}';
  const stepsOf = (JSON.parse(data) as { slides: { steps?: number }[] }).slides[0]?.steps ?? 0;
  return { html, css, steps: stepsOf };
}

describe('ring geometry', () => {
  it.each([3, 4, 5])('places %i cards inside the box without overlap', (count) => {
    const cards = placeCards(count);
    expect(cards).toHaveLength(count);
    for (const c of cards) {
      expect(c.left).toBeGreaterThanOrEqual(0);
      expect(c.top).toBeGreaterThanOrEqual(0);
      expect(c.left + c.width).toBeLessThanOrEqual(100);
      expect(c.top + c.height).toBeLessThanOrEqual(100);
    }
    for (const a of cards)
      for (const b of cards) {
        if (a === b) continue;
        const apart =
          a.left + a.width <= b.left ||
          b.left + b.width <= a.left ||
          a.top + a.height <= b.top ||
          b.top + b.height <= a.top;
        expect(apart).toBe(true);
      }
  });

  it('draws one arc per step, the last back to the first, from numbers only', () => {
    for (const count of [3, 4, 5]) {
      const arcs = ringArcs(count, true);
      expect(arcs).toHaveLength(count);
      for (const arc of arcs) {
        expect(arc.d).toMatch(/^M[\d. -]+Q[\d. -]+$/);
        expect(arc.head).toMatch(/^M[\d. -]+L[\d. -]+L[\d. -]+$/);
      }
    }
    expect(ringArcs(4, false)[0]?.d).not.toEqual(ringArcs(4, true)[0]?.d);
  });

  it('never places more than five cards, whatever it is asked', () => {
    expect(placeCards(9)).toHaveLength(5);
  });
});

describe('steps flows', () => {
  it('renders a plain row exactly as before when no flow field is set', () => {
    const { html, css, steps: count } = built(steps(4, { loop: true }));
    expect(html).toContain('<div class="pnx-wrap"><ol class="pnx-flow pnx-seq" data-count="4">');
    expect(html).not.toContain('data-flow');
    expect(css).not.toContain('offset-path');
    expect(count).toBe(0);
  });

  it('puts a ring together: badges, arcs, dots and a step per press plus the way back', () => {
    const slide = steps(4, { flow: 'cycle', animate: 'travel' });
    const { html, css, steps: count } = built(slide);
    expect(html).toContain('data-flow="cycle" data-arrows="curve" data-animate="travel"');
    expect(html).toContain('data-drive="click"');
    expect(html.match(/class="pnx-step-badge"/g)).toHaveLength(4);
    expect(html.match(/<g class="pnx-arc"/g)).toHaveLength(4);
    expect(html.match(/class="pnx-dot"/g)).toHaveLength(4);
    expect(html).toContain('style="offset-path:path(&#39;M');
    expect(html.match(/class="pnx-tick"/g)).toHaveLength(5);
    expect(count).toBe(5);
    expect(css).toContain(
      '.pnx-steps[data-pnx-step="5"] .pnx-wrap[data-drive="click"][data-closes]',
    );
    expect(css).toContain('@supports not (offset-path:inset(0))');
    expect(css).toContain(
      '@media (prefers-reduced-motion:reduce){.pnx-steps .pnx-dot{display:none}}',
    );
  });

  it('moves the light by a timer without build steps for drive: auto', () => {
    const slide = steps(4, {
      loop: true,
      animate: 'pulse',
      drive: 'auto',
      interval: 1800,
      repeat: 'loop',
    });
    const { html, steps: count } = built(slide);
    expect(html).toContain('data-drive="auto" data-interval="1800" data-repeat="loop"');
    expect(html).toContain('style="--pnx-dot-ms:1800ms"');
    expect(html).not.toContain('pnx-tick');
    expect(count).toBe(0);
  });

  it('slows the stagger of a sequence and draws the row arrows after their step', () => {
    const { html, css } = built(steps(3, { animate: 'sequence', arrows: 'line', loop: true }));
    expect(html).toContain('data-stagger="420"');
    expect(html).toContain('data-anim="fade-in" data-delay="1260"');
    expect(css).toContain('html:not(.pnx-static) .pnx-viewport');
    expect(css).not.toContain('data-tick');
  });

  it('writes the flow CSS only for what the deck uses', () => {
    expect(flowCss('<div class="pnx-wrap">')).toBe('');
    expect(flowCss(' data-flow="line" data-animate="sequence"')).not.toContain('aspect-ratio');
    expect(flowCss(' data-flow="cycle" data-drive="auto"')).toContain('aspect-ratio:1600/720');
  });
});

describe('motion defaults in the markup', () => {
  const markup =
    '<a data-anim="fade-up" data-stagger="70"></a><b data-own data-anim="fade-up" data-stagger="70"></b>';

  it('replaces the default preset but not an item that chose its own', () => {
    const out = applyMotion(markup, undefined, undefined, { enter: 'zoom' }).html;
    expect(out).toContain('<a data-anim="zoom"');
    expect(out).toContain('<b data-own data-anim="fade-up"');
  });

  it('turns every animation off with anim: none, item presets included', () => {
    expect(applyMotion(markup, 'none', undefined, { enter: 'zoom' }).html).toBe('<a></a><b></b>');
  });

  it('writes stagger and duration as whole numbers and ignores an unsafe name', () => {
    const out = applyMotion(markup, undefined, undefined, {
      stagger: 99.6,
      duration: 500,
      enter: '"><script>',
    }).html;
    expect(out).toContain('data-stagger="100"');
    expect(out).toContain('data-duration="500"');
    expect(out).not.toContain('script');
  });

  it('keeps the duration an element sets itself and never repeats the attribute', () => {
    const own = '<p data-anim="count-up" data-duration="900">1</p><p data-anim="fade-up">2</p>';
    const out = applyMotion(own, undefined, undefined, { duration: 500 }).html;
    expect(out).toContain('<p data-anim="count-up" data-duration="900">');
    expect(out).toContain('<p data-anim="fade-up" data-duration="500">');
    expect(out.match(/data-duration=/g)).toHaveLength(2);
  });
});
