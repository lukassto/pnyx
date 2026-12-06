import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  blend,
  contrastRatio,
  isLargeText,
  luminance,
  parseRgba,
  requiredContrast,
  worstContrast,
} from '../../src/color/contrast';
import type { Rgb } from '../../src/color/contrast';

const channel = fc.integer({ min: 0, max: 255 });
const rgb = fc.tuple(channel, channel, channel) as fc.Arbitrary<Rgb>;

describe('contrast maths', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5);
    expect(contrastRatio([119, 119, 119], [255, 255, 255])).toBeCloseTo(4.48, 2);
    expect(luminance([255, 255, 255])).toBeCloseTo(1, 5);
  });

  it('parses computed colours and refuses other syntaxes', () => {
    expect(parseRgba('rgb(1, 2, 3)')).toEqual({ rgb: [1, 2, 3], a: 1 });
    expect(parseRgba('rgba(1, 2, 3, 0.5)')).toEqual({ rgb: [1, 2, 3], a: 0.5 });
    expect(parseRgba('#fff')).toBeUndefined();
    expect(parseRgba('rgb(1 2)')).toBeUndefined();
  });

  it('knows large text', () => {
    expect(isLargeText(24, 400)).toBe(true);
    expect(isLargeText(20, 700)).toBe(true);
    expect(isLargeText(20, 400)).toBe(false);
    expect(requiredContrast(38, 400)).toBe(3);
    expect(requiredContrast(18, 400)).toBe(4.5);
  });

  it('is symmetric and between 1 and 21', () => {
    fc.assert(
      fc.property(rgb, rgb, (a, b) => {
        const ratio = contrastRatio(a, b);
        expect(ratio).toBeCloseTo(contrastRatio(b, a), 10);
        expect(ratio).toBeGreaterThanOrEqual(1);
        expect(ratio).toBeLessThanOrEqual(21.0000001);
      }),
    );
  });

  it('gives 1 for equal colours and never rises when a colour moves toward the other', () => {
    fc.assert(
      fc.property(rgb, rgb, fc.double({ min: 0, max: 1, noNaN: true }), (a, b, t) => {
        expect(contrastRatio(a, a)).toBeCloseTo(1, 10);
        const toward = blend({ rgb: b, a: t }, a);
        expect(contrastRatio(a, toward)).toBeLessThanOrEqual(contrastRatio(a, b) + 1e-9);
      }),
    );
  });

  it('judges a gradient at its worst sample', () => {
    const text = { rgb: [255, 255, 255] as Rgb, a: 1 };
    const dark: Rgb = [0, 0, 0];
    const light: Rgb = [250, 250, 250];
    expect(worstContrast(text, 1, [dark, light])).toBeCloseTo(
      contrastRatio([255, 255, 255], light),
      10,
    );
    expect(worstContrast(text, 1, [])).toBe(Number.POSITIVE_INFINITY);
  });

  it('blends translucent text and element opacity into the background', () => {
    const text = { rgb: [255, 255, 255] as Rgb, a: 0.5 };
    expect(worstContrast(text, 1, [[0, 0, 0]])).toBeCloseTo(
      contrastRatio([128, 128, 128], [0, 0, 0]),
      1,
    );
    expect(worstContrast({ rgb: [255, 255, 255], a: 1 }, 0.5, [[0, 0, 0]])).toBeCloseTo(
      worstContrast(text, 1, [[0, 0, 0]]),
      10,
    );
  });
});
