import { describe, expect, it } from 'vitest';
import { count, svgOf, texts } from './chart-helpers';

describe('donut charts', () => {
  it('draws one segment per value with the share next to the value and the total in the middle', () => {
    const svg = svgOf({
      kind: 'donut',
      labels: ['A', 'B', 'C'],
      series: [{ values: [50, 30, 20] }],
      unit: 'k',
    });
    expect(count(svg, /<path/g)).toBeGreaterThanOrEqual(3);
    expect(texts(svg, 'pnx-c-cat')).toEqual(['A', 'B', 'C']);
    expect(texts(svg, 'pnx-c-val')).toEqual(expect.arrayContaining(['50 k, 50%', '30 k, 30%']));
    expect(svg).toContain('100 k');
  });
  it('does not repeat the share when the value is already a percentage', () => {
    const svg = svgOf({
      kind: 'donut',
      labels: ['A', 'B'],
      series: [{ values: [60, 40] }],
      unit: '%',
    });
    expect(texts(svg, 'pnx-c-val')).toEqual(['60%', '40%']);
  });
  it('shows the share of the highlighted segment in the middle and mutes the rest', () => {
    const svg = svgOf({
      kind: 'donut',
      labels: ['A', 'B', 'C'],
      series: [{ values: [50, 30, 20] }],
      highlight: 'B',
    });
    expect(svg).toContain('30%');
    expect(svg).toContain('data-c="hl"');
    expect(count(svg, /data-c="mute"/g)).toBeGreaterThan(0);
    expect(svg).not.toContain('data-c="r0"');
  });
  it('draws a single full segment and a segment larger than half', () => {
    const single = svgOf({ kind: 'donut', labels: ['A', 'B'], series: [{ values: [5, 0] }] });
    expect(single).not.toContain('NaN');
    const big = svgOf({ kind: 'donut', labels: ['A', 'B'], series: [{ values: [90, 10] }] });
    expect(big).toMatch(/A[\d.]+ [\d.]+ 0 1 1 /);
  });
  it('keeps neighbouring labels of thin segments apart', () => {
    const crowded = svgOf({
      kind: 'donut',
      labels: ['A', 'B', 'C', 'D', 'E', 'F'],
      series: [{ values: [30, 1, 1, 1, 1, 66] }],
    });
    const ys = [...crowded.matchAll(/class="pnx-c-cat"[^>]* y="(-?[\d.]+)"/g)].map((m) =>
      Number(m[1]),
    );
    expect(ys).toHaveLength(6);
    expect(new Set(ys).size).toBe(6);
  });
});
