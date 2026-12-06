import { describe, expect, it } from 'vitest';
import { count, MONTHS, svgOf, texts } from './chart-helpers';

describe('bar charts', () => {
  it('draws several series as grouped bars with a legend and one colour per series', () => {
    const svg = svgOf({
      kind: 'bar',
      labels: ['Q1', 'Q2', 'Q3'],
      series: [
        { name: 'North', values: [3, 5, 4] },
        { name: 'South', values: [2, 6, 1] },
      ],
    });
    expect(count(svg, /class="pnx-c-bar"/g)).toBe(6);
    expect(count(svg, /class="pnx-c-swatch"/g)).toBe(2);
    expect(texts(svg, 'pnx-c-name')).toEqual(['North', 'South']);
    expect(svg).toContain('data-c="s0"');
    expect(svg).toContain('data-c="s1"');
    expect(texts(svg, 'pnx-c-val')).toEqual(['3', '2', '5', '6', '4', '1']);
  });
  it('highlights a series by its name and mutes the others', () => {
    const svg = svgOf({
      kind: 'bar',
      labels: ['Q1', 'Q2'],
      series: [
        { name: 'North', values: [3, 5] },
        { name: 'South', values: [2, 6] },
      ],
      highlight: 'South',
    });
    expect(count(svg, /class="pnx-c-bar" data-c="hl"/g)).toBe(2);
    expect(count(svg, /class="pnx-c-bar" data-c="mute"/g)).toBe(2);
    expect(svg).not.toContain('data-c="s0"');
  });
  it('highlights one point of a single series by number or by label', () => {
    const byNumber = svgOf({
      kind: 'bar',
      labels: ['A', 'B', 'C'],
      series: [{ values: [1, 2, 3] }],
      highlight: 2,
    });
    expect(count(byNumber, /class="pnx-c-bar" data-c="hl"/g)).toBe(1);
    expect(count(byNumber, /class="pnx-c-bar" data-c="mute"/g)).toBe(2);
    const byLabel = svgOf({
      kind: 'bar',
      labels: ['A', 'B', 'C'],
      series: [{ values: [1, 2, 3] }],
      highlight: 'C',
    });
    expect(byLabel).toMatch(
      /class="pnx-c-bar" data-c="mute"[^>]*>\s*<text class="pnx-c-val" data-c="mute"/,
    );
    expect(count(byLabel, /class="pnx-c-bar" data-c="hl"/g)).toBe(1);
  });
  it('switches to horizontal bars for one series with more than six labels', () => {
    const svg = svgOf({
      kind: 'bar',
      labels: MONTHS.slice(0, 8),
      series: [{ values: [8, 7, 6, 5, 4, 3, 2, 1] }],
      unit: '%',
    });
    expect(count(svg, /class="pnx-c-bar"/g)).toBe(8);
    expect(texts(svg, 'pnx-c-cat')).toEqual(MONTHS.slice(0, 8));
    expect(texts(svg, 'pnx-c-val')[0]).toBe('8%');
    const bars = [
      ...svg.matchAll(/class="pnx-c-bar"[^>]* y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g),
    ];
    expect(bars.every((m) => m[1] === m[3])).toBe(true);
    const lens = [...svg.matchAll(/class="pnx-c-bar"[^>]* x1="([\d.]+)"[^>]* x2="([\d.]+)"/g)].map(
      (m) => Number(m[2]) - Number(m[1]),
    );
    expect(lens[0]).toBeGreaterThan(lens[7]!);
  });
  it('keeps vertical bars for six labels and horizontal bars only for a single series', () => {
    const six = svgOf({
      kind: 'bar',
      labels: MONTHS.slice(0, 6),
      series: [{ values: [1, 2, 3, 4, 5, 6] }],
    });
    expect(six).toMatch(/class="pnx-c-axis" x1="0"/);
    const multi = svgOf({
      kind: 'bar',
      labels: MONTHS.slice(0, 8),
      series: [
        { name: 'a', values: [1, 2, 3, 4, 5, 6, 7, 8] },
        { name: 'b', values: [8, 7, 6, 5, 4, 3, 2, 1] },
      ],
    });
    expect(multi).toMatch(/class="pnx-c-axis" x1="0"/);
  });
  it('gives a zero value a visible stub in horizontal bars', () => {
    const svg = svgOf({
      kind: 'bar',
      labels: MONTHS.slice(0, 7),
      series: [{ values: [0, 0, 0, 0, 0, 0, 5] }],
    });
    const lens = [...svg.matchAll(/class="pnx-c-bar"[^>]* x1="([\d.]+)"[^>]* x2="([\d.]+)"/g)].map(
      (m) => Number(m[2]) - Number(m[1]),
    );
    expect(lens.slice(0, 6).every((l) => l >= 2)).toBe(true);
  });
  it('shows numeric text values as written and puts a unit after the number', () => {
    const svg = svgOf({
      kind: 'bar',
      labels: ['A', 'B'],
      series: [{ values: ['3.50', 4] }],
      unit: 'M',
    });
    expect(texts(svg, 'pnx-c-val')).toEqual(['3.50 M', '4 M']);
  });
  it('handles a bar chart of all zeros without NaN', () => {
    const svg = svgOf({ kind: 'bar', labels: ['A', 'B'], series: [{ values: [0, 0] }] });
    expect(svg).not.toContain('NaN');
  });
});
