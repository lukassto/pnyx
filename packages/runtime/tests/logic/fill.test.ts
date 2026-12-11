import { describe, expect, it } from 'vitest';
import { fillCanvas, fitStage } from '../../src/logic/stage';

const RANGE = { w: 2560, h: 1440, min: 1.3333, max: 2.4 };

/** The empty band left and right plus above and below, in window px. */
const bands = (vw: number, vh: number): { x: number; y: number } => {
  const c = fillCanvas(vw, vh, RANGE);
  const fit = fitStage(vw, vh, c.w, c.h);
  return { x: fit.x, y: fit.y };
};

describe('fillCanvas', () => {
  it('keeps the base canvas for a window of the base shape', () => {
    expect(fillCanvas(2560, 1440, RANGE)).toEqual({ w: 2560, h: 1440 });
    expect(fillCanvas(3840, 2160, RANGE)).toEqual({ w: 2560, h: 1440 });
  });

  it('widens the canvas for a wider window and keeps the height, so text scales with it', () => {
    expect(fillCanvas(2200, 1100, RANGE)).toEqual({ w: 2880, h: 1440 });
    expect(fillCanvas(3440, 1440, RANGE)).toEqual({ w: 3440, h: 1440 });
  });

  it('makes the canvas taller for a narrower window and never narrower than the base', () => {
    expect(fillCanvas(1440, 900, RANGE)).toEqual({ w: 2560, h: 1600 });
    expect(fillCanvas(1728, 1117, RANGE)).toEqual({ w: 2560, h: 1655 });
    expect(fillCanvas(1024, 768, RANGE).w).toBe(2560);
  });

  it('clamps the shape to the range, so beyond it the stage letterboxes', () => {
    expect(fillCanvas(5120, 1440, RANGE)).toEqual({ w: 3456, h: 1440 });
    expect(fillCanvas(390, 844, RANGE)).toEqual({ w: 2560, h: 1920 });
    const wide = bands(5120, 1440);
    expect(wide.y).toBeCloseTo(0);
    expect(wide.x).toBeCloseTo((5120 - 3456) / 2);
    const tall = bands(390, 844);
    expect(tall.x).toBeCloseTo(0);
    expect(tall.y).toBeGreaterThan(0);
  });

  it('leaves no band wider than one px inside the range', () => {
    for (const [vw, vh] of [
      [1440, 900],
      [1728, 1117],
      [2560, 1440],
      [3440, 1440],
      [844, 390],
      [1024, 768],
    ] as const) {
      const b = bands(vw, vh);
      expect(b.x).toBeLessThan(1);
      expect(b.y).toBeLessThan(1);
    }
  });

  it('rounds to whole px and is stable when the canvas is fed back as a window', () => {
    for (const [vw, vh] of [
      [1733, 1001],
      [2311, 997],
      [1500, 1111],
    ] as const) {
      const c = fillCanvas(vw, vh, RANGE);
      expect(Number.isInteger(c.w) && Number.isInteger(c.h)).toBe(true);
      expect(fillCanvas(c.w, c.h, RANGE)).toEqual(c);
    }
  });

  it('falls back to the base canvas for an empty window or a broken range', () => {
    expect(fillCanvas(0, 900, RANGE)).toEqual({ w: 2560, h: 1440 });
    expect(fillCanvas(Number.NaN, 900, RANGE)).toEqual({ w: 2560, h: 1440 });
    expect(fillCanvas(2000, 1000, { ...RANGE, min: 2.4, max: 1.3333 })).toEqual({
      w: 2880,
      h: 1440,
    });
  });
});
