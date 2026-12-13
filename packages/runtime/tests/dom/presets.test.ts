// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { createPresetRunner, preparePresets } from '../../src/deck/presets';
import type { Win } from '../../src/dom/env';
import { parseTransitionSpec } from '../../src/logic/transition';

/** A window whose animation frames run when the test says so, with a controllable clock. */
function fakeWin() {
  let now = 0;
  const queue: ((t: number) => void)[] = [];
  const win = {
    performance: { now: () => now },
    requestAnimationFrame: (fn: (t: number) => void) => queue.push(fn),
    cancelAnimationFrame: () => queue.splice(0),
  } as unknown as Win;
  const tick = (to: number): void => {
    now = to;
    queue.splice(0).forEach((fn) => fn(to));
  };
  return { win, tick };
}

const el = (html: string): HTMLElement => {
  document.body.innerHTML = html;
  return document.body.firstElementChild as HTMLElement;
};

describe('scripted presets', () => {
  it('types text out and ends with the full text', () => {
    const { win, tick } = fakeWin();
    const start = createPresetRunner(win);
    const node = el('<p data-anim="typewriter" data-duration="1000">Hello world</p>');
    start(node);
    tick(0);
    expect(node.textContent).toBe('');
    tick(500);
    expect(node.textContent).toBe('Hello ');
    tick(1000);
    expect(node.textContent).toBe('Hello world');
  });

  it('counts a number up and keeps the text around it', () => {
    const { win, tick } = fakeWin();
    const start = createPresetRunner(win);
    const node = el('<p data-anim="count-up" data-duration="1000">92.5% of talks</p>');
    start(node);
    tick(1000);
    expect(node.textContent).toBe('92.5% of talks');
  });

  it('counts from the start value with the chosen easing', () => {
    const { win, tick } = fakeWin();
    const start = createPresetRunner(win);
    const node = el(
      '<p data-anim="count-up" data-duration="1000" data-from="100" data-ease="linear">200 users</p>',
    );
    start(node);
    tick(0);
    expect(node.textContent).toBe('100 users');
    tick(500);
    expect(node.textContent).toBe('150 users');
    tick(1000);
    expect(node.textContent).toBe('200 users');
  });

  it('restarts cleanly and ignores other presets', () => {
    const { win, tick } = fakeWin();
    const start = createPresetRunner(win);
    const node = el('<p data-anim="typewriter">Again</p>');
    start(node);
    tick(10);
    start(node);
    tick(10_000);
    expect(node.textContent).toBe('Again');
    const other = el('<p data-anim="zoom">x</p>');
    start(other);
    expect(other.textContent).toBe('x');
  });

  it('numbers stagger children and prepares svg paths', () => {
    document.body.innerHTML =
      '<div id="s"><ul data-anim="stagger"><li></li><li></li></ul><svg data-anim="draw-svg"><path d="M0 0L1 1"/></svg></div>';
    preparePresets(document.getElementById('s')!);
    expect(document.querySelectorAll('li')[1]?.style.getPropertyValue('--pnx-i')).toBe('1');
    expect(document.querySelector('path')?.getAttribute('pathLength')).toBe('1');
    expect(document.querySelector('svg')?.hasAttribute('data-anim-prep')).toBe(true);
  });
});

describe('transition names', () => {
  it.each([
    ['fade', 'fade', false],
    ['slide', 'slide', false],
    ['slide-left', 'slide', false],
    ['slide-right', 'slide', true],
    ['slide-up', 'slide-y', false],
    ['slide-down', 'slide-y', true],
    ['none', 'none', false],
    ['bogus', 'fade', false],
  ])('%s', (value, style, flip) => {
    expect(parseTransitionSpec(value)).toEqual({ style, flip });
  });
});
