// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest';
import { createFlowDriver } from '../../src/deck/flow-drive';
import { markCorner } from '../../src/dom/data';
import { makeEnv } from '../helpers/page';

const flow = (interval: string) =>
  `<div class="pnx-wrap" data-drive="auto" data-interval="${interval}" data-repeat="loop"><ol class="pnx-flow"><li></li><li></li><li></li></ol></div>`;

function setup(interval = '1000', calm = false) {
  const env = makeEnv(
    `<section class="pnx-slide">${flow(interval)}</section><section class="pnx-slide"><p>Other</p></section>`,
  );
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('.pnx-slide'));
  const driver = createFlowDriver(env, nodes, calm);
  const wrap = (): string | null =>
    document.querySelector('.pnx-wrap')?.getAttribute('data-tick') ?? null;
  return { env, driver, wrap };
}

const setHidden = (hidden: boolean): void => {
  Object.defineProperty(document, 'visibilityState', {
    value: hidden ? 'hidden' : 'visible',
    configurable: true,
  });
  document.dispatchEvent(new Event('visibilitychange'));
};

afterEach(() => setHidden(false));

describe('flows that move by themselves', () => {
  it('lights the steps in turn while the slide is on show', () => {
    const { env, driver, wrap } = setup();
    driver.show(0, false);
    expect(wrap()).toBe('1');
    env.clock.advance(1000);
    expect(wrap()).toBe('2');
    env.clock.advance(2000);
    expect(wrap()).toBe('1');
    driver.stop();
  });

  it('holds while the speaker timer is paused and goes on from the same step', () => {
    const { env, driver, wrap } = setup();
    driver.show(0, false);
    env.clock.advance(1000);
    driver.show(0, true);
    env.clock.advance(9000);
    expect(wrap()).toBe('2');
    driver.show(0, false);
    env.clock.advance(1000);
    expect(wrap()).toBe('3');
    driver.stop();
  });

  it('holds while the tab is hidden', () => {
    const { env, driver, wrap } = setup();
    driver.show(0, false);
    setHidden(true);
    env.clock.advance(5000);
    expect(wrap()).toBe('1');
    setHidden(false);
    env.clock.advance(1000);
    expect(wrap()).toBe('2');
    driver.stop();
  });

  it('puts the light out when the slide is left and starts at 1 on return', () => {
    const { env, driver, wrap } = setup();
    driver.show(0, false);
    env.clock.advance(2000);
    driver.show(1, false);
    expect(wrap()).toBeNull();
    env.clock.advance(5000);
    expect(wrap()).toBeNull();
    driver.show(0, false);
    expect(wrap()).toBe('1');
    driver.stop();
  });

  it('never moves with reduced motion, static or print', () => {
    const { env, driver, wrap } = setup('1000', true);
    driver.show(0, false);
    env.clock.advance(5000);
    expect(wrap()).toBeNull();
  });

  it('clamps an interval the page carries, because the page is data', () => {
    const { env, driver, wrap } = setup('5');
    driver.show(0, false);
    env.clock.advance(799);
    expect(wrap()).toBe('1');
    env.clock.advance(1);
    expect(wrap()).toBe('2');
    driver.stop();
  });
});

describe('the corner the slides hold', () => {
  it('is the corner of the mark, or of the slide number without a mark', () => {
    makeEnv(
      '<section><footer><span class="pnx-slide-num" data-corner="bottom-right">1</span></footer></section>',
    );
    expect(markCorner(document)).toBe('bottom-right');
    makeEnv(
      '<section><div data-pnx-watermark data-corner="bottom-left"></div><span class="pnx-slide-num" data-corner="bottom-right">1</span></section>',
    );
    expect(markCorner(document)).toBe('bottom-left');
    makeEnv('<span class="pnx-slide-num" data-corner="top-middle">1</span>');
    expect(markCorner(document)).toBe('');
  });
});
