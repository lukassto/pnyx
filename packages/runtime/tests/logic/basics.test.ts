import { describe, expect, it } from 'vitest';
import { gridLayout, gridMove } from '../../src/logic/grid';
import { formatLocation, parseHash, parseLocation } from '../../src/logic/hash';
import { gateRepeat, repeatInterval } from '../../src/logic/repeat';
import { stepsOf } from '../../src/logic/steps';
import { mapKey, shouldIgnoreKey } from '../../src/logic/keys';
import { navReduce } from '../../src/logic/nav';
import { ASPECTS, chromeScale, fitStage } from '../../src/logic/stage';
import { maxBuild, parseTransition } from '../../src/logic/hooks';

const limits = { total: 4, steps: [0, 2, 0, 1] };

describe('navReduce', () => {
  const at = (slide: number, step = 0) => ({ slide, step });
  it('walks build steps before slides', () => {
    expect(navReduce(at(1), { t: 'next' }, limits)).toEqual(at(1, 1));
    expect(navReduce(at(1, 2), { t: 'next' }, limits)).toEqual(at(2));
  });
  it('goes back into the last step of the previous slide', () => {
    expect(navReduce(at(2), { t: 'prev' }, limits)).toEqual(at(1, 2));
    expect(navReduce(at(1, 1), { t: 'prev' }, limits)).toEqual(at(1, 0));
  });
  it('clamps at both ends', () => {
    expect(navReduce(at(0), { t: 'prev' }, limits)).toEqual(at(0));
    expect(navReduce(at(3, 1), { t: 'next' }, limits)).toEqual(at(3, 1));
  });
  it('handles first, last and goto with clamping', () => {
    expect(navReduce(at(2), { t: 'first' }, limits)).toEqual(at(0));
    expect(navReduce(at(0), { t: 'last' }, limits)).toEqual(at(3, 1));
    expect(navReduce(at(0), { t: 'goto', slide: 99, step: 9 }, limits)).toEqual(at(3, 1));
    expect(navReduce(at(0), { t: 'goto', slide: -4 }, limits)).toEqual(at(0));
  });
});

describe('hash', () => {
  const slides = [{ id: 'intro' }, { id: 'two' }, { id: 'three' }];
  it('parses numbers, ids and steps', () => {
    expect(parseHash('#2', slides)).toEqual({ slide: 1, step: 0 });
    expect(parseHash('#3.2', slides)).toEqual({ slide: 2, step: 2 });
    expect(parseHash('#s-two', slides)).toEqual({ slide: 1, step: 0 });
    expect(parseHash('#intro', slides)).toEqual({ slide: 0, step: 0 });
  });
  it('rejects nonsense', () => {
    for (const h of ['', '#', '#0', '#9', '#nope', '#%E0%A4%A'])
      expect(parseHash(h, slides)).toBeNull();
  });
  it('formats the address with the slide id and the step', () => {
    expect(formatLocation('', 'intro', 0)).toBe('#intro');
    expect(formatLocation('?static', 'two', 2)).toBe('?static=&step=2#two');
    expect(formatLocation('?step=3&mode=print', 'two', 0)).toBe('?mode=print#two');
  });
  it('reads slide, step and mode from the address', () => {
    expect(parseLocation('?step=2&mode=overview', '#two', slides)).toEqual({
      slide: 1,
      step: 2,
      mode: 'overview',
    });
    expect(parseLocation('', '#3.1', slides)).toEqual({ slide: 2, step: 1, mode: null });
    expect(parseLocation('?step=x&mode=evil', '#nope', slides)).toEqual({
      slide: null,
      step: 0,
      mode: null,
    });
    expect(parseLocation('?mode=print', '', slides).mode).toBe('print');
  });
});

describe('stage fit', () => {
  it.each(Object.entries(ASPECTS))('letterboxes %s in a wide and a tall viewport', (_n, a) => {
    const wide = fitStage(2000, 600, a.w, a.h);
    expect(wide.scale).toBeCloseTo(600 / a.h);
    expect(wide.y).toBeCloseTo(0);
    expect(wide.x).toBeCloseTo((2000 - a.w * wide.scale) / 2);
    const tall = fitStage(500, 2000, a.w, a.h);
    expect(tall.scale).toBeCloseTo(500 / a.w);
    expect(tall.x).toBeCloseTo(0);
  });
  it('covers the window when the canvas differs only by the rounding of its units', () => {
    // A 1728 x 1117 window gets a 2560 x 1655 canvas: 1727.8 px wide when contained.
    const contained = fitStage(1728, 1117, 2560, 1655);
    expect(contained.x).toBeGreaterThan(0);
    const covered = fitStage(1728, 1117, 2560, 1655, true);
    expect(covered.scale * 2560).toBeGreaterThanOrEqual(1728);
    expect(covered.scale * 1655).toBeGreaterThanOrEqual(1117);
    expect(covered.x).toBeLessThanOrEqual(0);
    expect(covered.y).toBeLessThanOrEqual(0);
  });
  it('still letterboxes a canvas of another shape when covering', () => {
    const fit = fitStage(3840, 1440, 3456, 1440, true);
    expect(fit.scale).toBeCloseTo(1);
    expect(fit.x).toBeCloseTo(192);
  });
  it('grows the chrome with the window height, between 1 and 1.6', () => {
    expect(chromeScale(900)).toBe(1);
    expect(chromeScale(600)).toBe(1);
    expect(chromeScale(1440)).toBeCloseTo(1.6);
    expect(chromeScale(2160)).toBe(1.6);
    expect(chromeScale(1117)).toBeGreaterThan(1.2);
    expect(chromeScale(0)).toBe(1);
  });
  it('returns zero for empty viewports', () => {
    expect(fitStage(0, 100, 1920, 1080).scale).toBe(0);
  });
});

describe('grid', () => {
  it('fits every thumbnail inside the viewport', () => {
    for (const n of [1, 5, 12, 40]) {
      const g = gridLayout(n, 1440, 810, 16 / 9);
      expect(g.cols * g.rows).toBeGreaterThanOrEqual(n);
      expect(g.cellW / (16 / 9)).toBeCloseTo(g.cellH);
      expect(g.cols * g.cellW).toBeLessThanOrEqual(1440);
    }
  });
  it('moves and clamps', () => {
    expect(gridMove(0, 'left', 4, 10)).toBe(0);
    expect(gridMove(5, 'down', 4, 10)).toBe(9);
    expect(gridMove(5, 'up', 4, 10)).toBe(1);
    expect(gridMove(9, 'right', 4, 10)).toBe(9);
  });
});

describe('mapKey', () => {
  it('maps clicker keys', () => {
    expect(mapKey({ key: 'PageDown' }, 'deck')).toEqual({ t: 'nav', to: 'next', via: 'page' });
    expect(mapKey({ key: 'PageUp' }, 'deck')).toEqual({ t: 'nav', to: 'prev', via: 'page' });
    expect(mapKey({ key: '.' }, 'deck')).toEqual({ t: 'blackout', mode: 'black' });
    expect(mapKey({ key: 'F5' }, 'deck')).toEqual({ t: 'fullscreen' });
    expect(mapKey({ key: 'Escape' }, 'deck')).toEqual({ t: 'escape' });
    expect(mapKey({ key: ' ', shiftKey: true }, 'deck')).toEqual({ t: 'nav', to: 'prev' });
  });
  it('keeps browser shortcuts alone', () => {
    expect(mapKey({ key: 'f', metaKey: true }, 'deck')).toBeNull();
    expect(mapKey({ key: 'r', ctrlKey: true }, 'notes')).toBeNull();
  });
  it('separates deck and notes keys', () => {
    expect(mapKey({ key: 'd' }, 'deck')).toBeNull();
    expect(mapKey({ key: 'd' }, 'notes')).toEqual({ t: 'tool', tool: 'pen' });
    expect(mapKey({ key: 's' }, 'deck')).toEqual({ t: 'speaker' });
    expect(mapKey({ key: '3' }, 'notes')).toEqual({ t: 'color', index: 2 });
    expect(mapKey({ key: 'q' }, 'notes')).toBeNull();
  });
  it('maps P to the pointer tool and X to hiding marks, on the notes page only', () => {
    expect(mapKey({ key: 'p' }, 'notes')).toEqual({ t: 'tool', tool: 'pointer' });
    expect(mapKey({ key: 'P' }, 'notes')).toEqual({ t: 'tool', tool: 'pointer' });
    expect(mapKey({ key: 'x' }, 'notes')).toEqual({ t: 'pins' });
    expect(mapKey({ key: 'p' }, 'deck')).toBeNull();
    expect(mapKey({ key: 'x' }, 'deck')).toBeNull();
  });
  it('stands down for typing, IME composition and activated controls', () => {
    expect(shouldIgnoreKey({ key: 'a' }, 'INPUT', false)).toBe(true);
    expect(shouldIgnoreKey({ key: 'a' }, 'DIV', true)).toBe(true);
    expect(shouldIgnoreKey({ key: 'a', isComposing: true }, 'DIV', false)).toBe(true);
    expect(shouldIgnoreKey({ key: 'Process', keyCode: 229 }, 'DIV', false)).toBe(true);
    expect(shouldIgnoreKey({ key: 'Enter' }, 'BUTTON', false)).toBe(true);
    expect(shouldIgnoreKey({ key: ' ' }, 'A', false)).toBe(true);
    expect(shouldIgnoreKey({ key: 'ArrowRight' }, 'BUTTON', false)).toBe(false);
    expect(shouldIgnoreKey({ key: 'ArrowRight' }, 'DIV', false)).toBe(false);
  });
  it('maps redo', () => {
    expect(mapKey({ key: 'z', shiftKey: true }, 'notes')).toEqual({ t: 'redo' });
    expect(mapKey({ key: 'y' }, 'notes')).toEqual({ t: 'redo' });
  });
});

describe('key repeat', () => {
  it('speeds up from 1000 ms to 150 ms and never below', () => {
    expect(repeatInterval(0)).toBe(1000);
    expect(repeatInterval(1)).toBe(600);
    expect(repeatInterval(50)).toBe(150);
    const all = Array.from({ length: 12 }, (_, n) => repeatInterval(n));
    expect([...all].sort((a, b) => b - a)).toEqual(all);
  });
  it('fires a fresh press always and repeats only after the interval', () => {
    let g = gateRepeat({ n: 0, last: 0 }, false, 10_000);
    expect(g.fire).toBe(true);
    g = gateRepeat(g.state, true, 10_500);
    expect(g.fire).toBe(false);
    g = gateRepeat(g.state, true, 11_000);
    expect(g.fire).toBe(true);
    expect(g.state.n).toBe(1);
    g = gateRepeat(g.state, true, 11_500);
    expect(g.fire).toBe(false);
    g = gateRepeat(g.state, true, 11_600);
    expect(g.fire).toBe(true);
  });
  it('repeats at one steady pace when acceleration is off', () => {
    let g = gateRepeat({ n: 0, last: 0 }, false, 10_000, false);
    g = gateRepeat(g.state, true, 10_300, false);
    expect(g.fire).toBe(false);
    g = gateRepeat(g.state, true, 10_400, false);
    expect(g.fire).toBe(true);
    g = gateRepeat(g.state, true, 10_700, false);
    expect(g.fire).toBe(false);
    g = gateRepeat(g.state, true, 10_800, false);
    expect(g.fire).toBe(true);
  });
});

describe('build-time steps', () => {
  it('prefers the data and falls back to counting', () => {
    expect(stepsOf([{ steps: 3 }, {}, { steps: 0 }], () => 7)).toEqual([3, 7, 0]);
  });
});

describe('hooks helpers', () => {
  it('parses transitions and builds', () => {
    expect(parseTransition('zoom')).toBe('zoom');
    expect(parseTransition('spin')).toBe('fade');
    expect(parseTransition(null, 'none')).toBe('none');
    expect(maxBuild(['1', '3', null, 'x', '2'])).toBe(3);
  });
});
