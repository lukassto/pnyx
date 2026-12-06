import { describe, expect, it } from 'vitest';
import { type Release, classifyRelease } from '../../src/logic/gesture';

const release = (over: Partial<Release> = {}): Release => ({
  dx: 0,
  dy: 0,
  x: 500,
  width: 1000,
  pointerType: 'mouse',
  button: 0,
  modified: false,
  ...over,
});
const both = { click: true, touch: true };

describe('classifyRelease', () => {
  it('goes back on a click in the left third and forward elsewhere', () => {
    expect(classifyRelease(release({ x: 100 }), both)).toBe('prev');
    expect(classifyRelease(release({ x: 600 }), both)).toBe('next');
  });
  it('ignores clicks when the setting is off, when dragged, modified or not the main button', () => {
    const off = { click: false, touch: true };
    expect(classifyRelease(release({ x: 600 }), off)).toBeNull();
    expect(classifyRelease(release({ x: 600, dx: 20 }), both)).toBeNull();
    expect(classifyRelease(release({ x: 600, modified: true }), both)).toBeNull();
    expect(classifyRelease(release({ x: 600, button: 2 }), both)).toBeNull();
  });
  it('reads a mostly horizontal swipe, and refuses a mostly vertical one', () => {
    expect(classifyRelease(release({ dx: -120, dy: 10 }), both)).toBe('next');
    expect(classifyRelease(release({ dx: 120, dy: 10 }), both)).toBe('prev');
    expect(classifyRelease(release({ dx: 100, dy: 90 }), both)).toBeNull();
  });
  it('turns off swipes and taps with the touch setting', () => {
    const noTouch = { click: true, touch: false };
    expect(classifyRelease(release({ dx: -120, pointerType: 'touch' }), noTouch)).toBeNull();
  });
  it('maps a touch tap in the edge zones to a step and the middle to nothing', () => {
    const tap = (x: number): Release => release({ x, pointerType: 'touch' });
    expect(classifyRelease(tap(50), both)).toBe('prev');
    expect(classifyRelease(tap(950), both)).toBe('next');
    expect(classifyRelease(tap(500), both)).toBeNull();
  });
  it('does not treat a small mouse move as an edge tap', () => {
    expect(classifyRelease(release({ x: 50, dx: 20 }), { click: false, touch: true })).toBeNull();
  });
});
