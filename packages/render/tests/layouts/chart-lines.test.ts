import { describe, expect, it } from 'vitest';
import { count, MONTHS, svgOf, texts } from './chart-helpers';

describe('line charts', () => {
  it('labels the end of every series with its name and value', () => {
    const svg = svgOf({
      kind: 'line',
      labels: ['2022', '2023', '2024'],
      series: [
        { name: 'Users', values: [10, 20, 30] },
        { name: 'Revenue', values: [5, 8, 9] },
      ],
    });
    expect(count(svg, /class="pnx-c-line"/g)).toBe(2);
    expect(texts(svg, 'pnx-c-val')).toEqual(['Users  30', 'Revenue  9']);
  });
  it('labels a single line with the last value only', () => {
    const svg = svgOf({ kind: 'line', labels: ['a', 'b', 'c'], series: [{ values: [1, 2, 7] }] });
    expect(texts(svg, 'pnx-c-val')).toEqual(['7']);
  });
  it('thins the category labels of a 12 point line', () => {
    const svg = svgOf({
      kind: 'line',
      labels: MONTHS,
      series: [{ values: [1, 3, 2, 5, 4, 6, 5, 7, 8, 6, 9, 10] }],
    });
    const shown = texts(svg, 'pnx-c-cat');
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThanOrEqual(12);
    expect(shown[0]).toBe('Jan');
    expect(count(svg, /class="pnx-c-dot"/g)).toBe(1);
  });
  it('draws a dot on every point of a short single line and on the last point otherwise', () => {
    const short = svgOf({ kind: 'line', labels: ['a', 'b', 'c'], series: [{ values: [1, 2, 3] }] });
    expect(count(short, /class="pnx-c-dot"/g)).toBe(3);
    const multi = svgOf({
      kind: 'line',
      labels: ['a', 'b', 'c'],
      series: [
        { name: 'x', values: [1, 2, 3] },
        { name: 'y', values: [3, 2, 1] },
      ],
    });
    expect(count(multi, /class="pnx-c-dot"/g)).toBe(2);
  });
  it('marks the highlighted point of a single line with a dot and its value', () => {
    const svg = svgOf({
      kind: 'line',
      labels: MONTHS.slice(0, 8),
      series: [{ values: [1, 2, 3, 4, 5, 6, 7, 8] }],
      highlight: 3,
      unit: 'k',
    });
    expect(count(svg, /class="pnx-c-dot"/g)).toBe(1);
    expect(texts(svg, 'pnx-c-val')).toContain('3 k');
  });
  it('highlights a series by name', () => {
    const svg = svgOf({
      kind: 'line',
      labels: ['a', 'b'],
      series: [
        { name: 'x', values: [1, 2] },
        { name: 'y', values: [2, 1] },
      ],
      highlight: 'y',
    });
    expect(svg).toMatch(/class="pnx-c-line" data-c="mute"/);
    expect(svg).toMatch(/class="pnx-c-line" data-c="hl"/);
  });
  it('handles negative values and a flat line', () => {
    const neg = svgOf({ kind: 'line', labels: ['a', 'b', 'c'], series: [{ values: [-5, 2, -1] }] });
    expect(neg).not.toContain('NaN');
    expect(texts(neg, 'pnx-c-tick')).toEqual(['-6', '-4', '-2', '0', '2']);
    const flat = svgOf({ kind: 'line', labels: ['a', 'b'], series: [{ values: [4, 4] }] });
    expect(flat).not.toContain('NaN');
    const zero = svgOf({ kind: 'line', labels: ['a', 'b'], series: [{ values: [0, 0] }] });
    expect(zero).not.toContain('NaN');
  });
  it('supports five series', () => {
    const series = ['a', 'b', 'c', 'd', 'e'].map((name, i) => ({
      name,
      values: [i, i + 1, i + 2],
    }));
    const svg = svgOf({ kind: 'line', labels: ['x', 'y', 'z'], series });
    expect(count(svg, /class="pnx-c-line"/g)).toBe(5);
    for (const c of ['s0', 's1', 's2', 's3', 's4']) expect(svg).toContain(`data-c="${c}"`);
  });
});
