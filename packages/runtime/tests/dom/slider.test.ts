// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { bindSliders, sliderValue } from '../../src/deck/slider';
import { makeEnv, ptr } from '../helpers/page';

describe('the scene slider on the deck page', () => {
  it('turns a pointer into a value from 0 to 100 and never leaves that range', () => {
    expect(sliderValue(150, { left: 100, width: 200 })).toBe(25);
    expect(sliderValue(-1e9, { left: 100, width: 200 })).toBe(0);
    expect(sliderValue(1e9, { left: 100, width: 200 })).toBe(100);
    expect(sliderValue(Number.NaN, { left: 0, width: 200 })).toBe(0);
    expect(sliderValue(10, { left: 0, width: 0 })).toBe(50);
  });
  it('moves the divider while dragged and hands it back to the steps on the next step', () => {
    const env = makeEnv(
      '<div class="pnx-stage"><section class="pnx-slide"><div class="pnx-sc-node" data-shape="slider"><i class="pnx-sc-knob"></i></div><p class="other">x</p></section></div>',
    );
    const stage = document.querySelector<HTMLElement>('.pnx-stage')!;
    const slider = document.querySelector<HTMLElement>('.pnx-sc-node')!;
    slider.getBoundingClientRect = () => ({ left: 0, width: 400, top: 0, height: 100 }) as DOMRect;
    const stop = bindSliders(env, stage);
    ptr(slider.querySelector('.pnx-sc-knob')!, 'pointerdown', 100, 10);
    expect(slider.style.getPropertyValue('--pnx-sc-v')).toBe('25');
    ptr(window as never, 'pointermove', 300, 10);
    expect(slider.style.getPropertyValue('--pnx-sc-v')).toBe('75');
    ptr(window as never, 'pointerup', 300, 10);
    ptr(window as never, 'pointermove', 0, 10);
    expect(slider.style.getPropertyValue('--pnx-sc-v')).toBe('75');
    ptr(document.querySelector('.other')!, 'pointerdown', 0, 0);
    expect(slider.style.getPropertyValue('--pnx-sc-v')).toBe('75');
    slider.dispatchEvent(new CustomEvent('pnx:step', { bubbles: true }));
    expect(slider.style.getPropertyValue('--pnx-sc-v')).toBe('');
    stop();
  });
});
