import { describe, expect, it } from 'vitest';
import { formatNumber, niceScale, r1, spread, withUnit } from '../../src/layouts/chart/geometry';

describe('chart geometry', () => {
  it('rounds to one decimal', () => {
    expect(r1(1.04)).toBe(1);
    expect(r1(1.05)).toBe(1.1);
    expect(r1(-0.04)).toBe(-0);
  });
  it('formats numbers with at most two decimals and never as negative zero', () => {
    expect(formatNumber(3)).toBe('3');
    expect(formatNumber(3.14159)).toBe('3.14');
    expect(formatNumber(2.5)).toBe('2.5');
    expect(formatNumber(-0.001)).toBe('0');
    expect(formatNumber(-2.345)).toBe('-2.35');
  });
  it('puts a unit after the value, with a space only for a letter', () => {
    expect(withUnit('5', undefined)).toBe('5');
    expect(withUnit('5', '%')).toBe('5%');
    expect(withUnit('5', 'M')).toBe('5 M');
    expect(withUnit('5', '€')).toBe('5€');
    expect(withUnit('5', 'Mio')).toBe('5 Mio');
    expect(withUnit('5', '$')).toBe('5$');
  });
  it('builds a round scale around the data', () => {
    const s = niceScale(0, 97, 4);
    expect(s.min).toBe(0);
    expect(s.max).toBe(100);
    expect(s.ticks).toEqual([0, 25, 50, 75, 100]);
    const negative = niceScale(-5, 2, 4);
    expect(negative.min).toBeLessThanOrEqual(-5);
    expect(negative.max).toBeGreaterThanOrEqual(2);
    expect(negative.ticks).toContain(0);
  });
  it('handles a flat range and a range of zeros', () => {
    const flat = niceScale(4, 4, 4);
    expect(flat.min).toBeLessThanOrEqual(4);
    expect(flat.max).toBeGreaterThanOrEqual(4);
    expect(flat.ticks).toEqual([4]);
    const zero = niceScale(0, 0, 4);
    expect(zero.ticks).toEqual([0]);
  });
  it('keeps small steps free of floating point noise', () => {
    expect(niceScale(0, 0.3, 3).ticks).toEqual([0, 0.1, 0.2, 0.3]);
  });
  it('moves centres apart to the gap, in order, inside the limits', () => {
    const out = spread([10, 11, 12], 20, 0, 100);
    expect(out[1]! - out[0]!).toBeGreaterThan(12);
    expect(out[2]! - out[1]!).toBeGreaterThan(12);
    expect(out[0]).toBeGreaterThanOrEqual(0);
  });
  it('leaves centres that are far enough apart and keeps the input order', () => {
    expect(spread([80, 10, 40], 20, 0, 100)).toEqual([80, 10, 40]);
  });
  it('clamps to the limits and handles an empty list', () => {
    const out = spread([0, 1], 30, 0, 100);
    expect(Math.min(...out)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...out)).toBeLessThanOrEqual(100);
    expect(spread([], 20, 0, 100)).toEqual([]);
  });
});
