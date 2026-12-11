import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { chartNumber, resolveHighlight } from '../../src/chart/data';
import { sanitizeHtml } from '../../src/sanitize/html';
import { sanitizeSvg } from '../../src/sanitize/svg';

describe('sanitizeSvg', () => {
  const good =
    '<svg viewBox="0 0 10 10" width="100%"><defs><marker id="m1" markerWidth="4" refX="2" orient="auto"><path d="M0 0L4 2"/></marker></defs><g><path d="M0 0L9 9" marker-end="url(#m1)" stroke="rgb(1, 2, 3)" stroke-width="2"/><text x="1" y="2" dy="3" font-size="28px" text-anchor="middle">A &amp; B</text><title>t</title></g></svg>';
  it('keeps what a diagram needs', () => {
    const out = sanitizeSvg(good);
    expect(out.error).toBeUndefined();
    for (const part of [
      '<marker',
      'markerWidth="4"',
      'marker-end="url(#m1)"',
      'dy="3"',
      '<title>t</title>',
      'A &amp; B',
    ])
      expect(out.svg).toContain(part);
  });
  it.each([
    ['script', '<svg><script>alert(1)</script><g/></svg>', 'alert'],
    ['style', '<svg><style>*{display:none}</style><g/></svg>', 'display'],
    [
      'foreignObject',
      '<svg><foreignObject><div onclick="x()">hi</div></foreignObject></svg>',
      'hi',
    ],
    ['event handler', '<svg onload="x()"><g onclick="y()"/></svg>', 'onload'],
    [
      'external href',
      '<svg><a href="https://x.test"><text>t</text></a><use href="#a"/></svg>',
      'x.test',
    ],
    ['image', '<svg><image href="data:image/png;base64,AAAA"/></svg>', 'image'],
    ['javascript url', '<svg><path d="M0 0" fill="url(javascript:alert(1))"/></svg>', 'javascript'],
    ['animate', '<svg><animate attributeName="href" to="javascript:x"/></svg>', 'animate'],
  ])('removes %s', (_name, input, needle) => {
    const out = sanitizeSvg(input);
    expect(out.svg.toLowerCase()).not.toContain(needle.toLowerCase());
    expect(out.svg).not.toMatch(/<script|<style|foreignobject|\son\w+=|<use|<image/i);
  });
  it('refuses input that is not one svg or too big', () => {
    expect(sanitizeSvg('<div>x</div>').error).toBeDefined();
    expect(sanitizeSvg(`<svg>${'a'.repeat(500_000)}</svg>`).error).toContain('limit');
    expect(sanitizeSvg('').svg).toBe('');
  });
  it('drops text around the svg and closes open tags', () => {
    const out = sanitizeSvg('junk<svg><g><text>t</svg>tail');
    expect(out.svg).toBe('<svg><g><text>t</text></g></svg>');
  });
  it('never lets script or handlers through, whatever the text inside', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 60 }), (text) => {
        const out = sanitizeSvg(
          `<svg><text x="1" onclick="${text}">${text}</text><script>${text}</script></svg>`,
        );
        return !/<script|\sonclick=|foreignobject/i.test(out.svg);
      }),
    );
  });
});

describe('chart data helpers', () => {
  it('reads plain decimals only', () => {
    expect(chartNumber(3)).toBe(3);
    expect(chartNumber(' 12.5 ')).toBe(12.5);
    expect(chartNumber('-4')).toBe(-4);
    for (const bad of ['1,200', '12%', 'NaN', '', '1e3', '0x10', '1.'])
      expect(chartNumber(bad)).toBeUndefined();
    expect(chartNumber(Number.NaN)).toBeUndefined();
  });
  it('resolves a highlight by position, label or series name', () => {
    const base = {
      kind: 'line',
      labels: ['A', 'B'],
      series: [
        { name: 'X', values: [1, 2] },
        { name: 'Y', values: [2, 3] },
      ],
    } as const;
    expect(resolveHighlight({ ...base, highlight: 2 })).toEqual({ point: 1, series: undefined });
    expect(resolveHighlight({ ...base, highlight: 'Y' })).toEqual({ point: undefined, series: 1 });
    expect(resolveHighlight({ ...base, highlight: 'B' })).toEqual({ point: 1, series: undefined });
    expect(resolveHighlight(base)).toEqual({ point: undefined, series: undefined });
  });
});

describe('the svg namespace', () => {
  it('drops xmlns without a warning', () => {
    const r = sanitizeHtml('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8"></svg>');
    expect(r.html).toBe('<svg viewBox="0 0 8 8"></svg>');
    expect(r.problems).toEqual([]);
  });
});
