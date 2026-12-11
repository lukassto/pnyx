import { describe, expect, it } from 'vitest';
import { parseCss, splitTop, stripComments } from '../../../src/services/theme-import/css-parse';
import { colorsIn, plainPart, resolveVars } from '../../../src/services/theme-import/css-values';
import { gradientSvg, hexOf } from '../../../src/services/theme-import/gradient-svg';
import { parseGradients } from '../../../src/services/theme-import/gradient';
import { scanPage } from '../../../src/services/theme-import/html-scan';
import { resolveRef } from '../../../src/services/theme-import/assets';
import { slugOf } from '../../../src/services/theme-import/index';
import { buildSheet, compoundsOf } from '../../../src/services/theme-import/sheet';

describe('the tolerant CSS reader', () => {
  it('reads rules, flattens at-rules and counts what it does not use', () => {
    const css = parseCss(`
      /* comment { */
      @import url("x.css");
      :root { --a: 1; }
      @media (min-width: 10px) { .a, .b { color: red !important; gap: 8px } }
      @media print { .p { color: blue } }
      @keyframes k { from { opacity: 0 } to { opacity: 1 } }
      .c { background: url(https://example.invalid/x.png); nested { color: red } }
    `);
    expect(css.rules.map((r) => r.selector)).toEqual([':root', '.a, .b', '.c']);
    expect(css.rules[1]?.decls).toEqual([
      { prop: 'color', value: 'red' },
      { prop: 'gap', value: '8px' },
    ]);
    expect(css.imports).toBe(1);
    expect(css.keyframes).toBe(1);
    expect(css.remoteUrls).toBe(1);
  });

  it('splits on the top level only and drops an open comment', () => {
    expect(splitTop('rgba(0,0,0,.5), "a,b", c', ',')).toEqual(['rgba(0,0,0,.5)', '"a,b"', 'c']);
    expect(stripComments('a/* x */b/* open')).toBe('ab');
  });

  it('gives the tokens of the last compound and no state selectors', () => {
    expect(compoundsOf('.slide .card.big, a:hover, :root')).toEqual([['.card', '.big'], [':root']]);
    const sheet = buildSheet(parseCss(':root{--x:#111} .p{--x:#222;--y:#333}').rules);
    expect(sheet.vars.get('--x')).toBe('#111');
    expect(sheet.vars.get('--y')).toBe('#333');
  });
});

describe('values', () => {
  it('resolves var() with fallbacks and refuses cycles', () => {
    const vars = new Map([
      ['--a', 'var(--b)'],
      ['--b', '#123456'],
      ['--x', 'var(--y)'],
      ['--y', 'var(--x)'],
    ]);
    expect(resolveVars('1px solid var(--a)', vars)).toBe('1px solid #123456');
    expect(resolveVars('var(--none, #fff)', vars)).toBe('#fff');
    expect(resolveVars('var(--none, var(--b))', vars)).toBe('#123456');
    expect(resolveVars('var(--none)', vars)).toBeUndefined();
    expect(resolveVars('var(--x)', vars)).toBeUndefined();
    expect(resolveVars('var(--unclosed', vars)).toBeUndefined();
  });

  it('reads the colours the shared parser knows and counts the others', () => {
    const found = colorsIn('1px solid rgb(10 20 30 / 50%), #abc, white, oklch(0.5 0.1 20), "red"');
    expect(found.colors.map((c) => [c.r, c.g, c.b])).toEqual([
      [10, 20, 30],
      [170, 187, 204],
      [255, 255, 255],
    ]);
    expect(found.colors[0]?.a).toBeCloseTo(0.5);
    expect(found.unsupported).toBe(1);
    expect(colorsIn('url(red.png) hsl(120deg 100% 25%)').colors).toHaveLength(1);
    expect(plainPart('url(a.png) linear-gradient(red, blue) #fff')).toBe('  #fff');
  });
});

describe('gradients', () => {
  it('reads angles, sides, centres and stop positions', () => {
    const [a, b] = parseGradients(
      'linear-gradient(to bottom right, #000 10%, #fff), radial-gradient(circle at 20% 0%, rgba(255,0,0,.4), transparent 60%)',
    );
    expect(a).toMatchObject({ kind: 'linear', angle: 135 });
    expect(a?.stops.map((s) => s.at)).toEqual([10, 100]);
    expect(b).toMatchObject({ kind: 'radial', cx: 20, cy: 0 });
    expect(b?.stops.map((s) => s.at)).toEqual([0, 60]);
    expect(parseGradients('conic-gradient(red, blue)')[0]?.approximated).toBe(true);
    expect(parseGradients('linear-gradient(red)')).toEqual([]);
  });

  it('writes an svg from numbers only', () => {
    const [g] = parseGradients('linear-gradient(90deg, #102030, rgba(0,0,0,0))');
    const svg = g === undefined ? '' : gradientSvg(g);
    expect(svg).toContain('stop-color="#102030"');
    expect(svg).toContain('x2="1"');
    // The transparent stop takes the colour of its neighbour, so it fades without a dark fringe.
    expect(svg).toContain('stop-color="#102030" stop-opacity="0"');
    expect(hexOf({ r: 300, g: -4, b: 15.6, a: 1 })).toBe('#ff0010');
  });
});

describe('the page scan', () => {
  it('collects styles, links and pictures and counts scripts and handlers', () => {
    const scan = scanPage(`<!-- <style>.no{}</style> -->
      <HTML STYLE="color:#111"><head><LINK REL="Stylesheet" HREF=a.css><STYLE>b{}</STYLE></head>
      <body onload=x() style='background:#222'><img SRC="a.png" class="logo main" alt="Mark">
      <script>var s = "<style>no{}</style>";</script><textarea><img src=x></textarea></body>`);
    expect(scan.styles).toEqual(['b{}']);
    expect(scan.stylesheets).toEqual(['a.css']);
    expect(scan.images).toHaveLength(1);
    expect(scan.images[0]?.classes).toEqual(['logo', 'main']);
    expect(scan.rootStyles).toEqual({ html: 'color:#111', body: 'background:#222' });
    expect(scan.ignored).toEqual({ scripts: 1, handlers: 1, frames: 0 });
  });
});

describe('paths and names', () => {
  it('accepts a path below the folder and refuses everything else', () => {
    expect(resolveRef('deck', 'img/a.png?v=2#x')).toEqual({ path: 'deck/img/a.png' });
    expect(resolveRef('.', 'a.png')).toEqual({ path: 'a.png' });
    for (const ref of [
      '../a.png',
      '/a.png',
      'a/../../b.png',
      '%2e%2e/a.png',
      '..\\a.png',
      '%zz',
      'a\0.png',
    ])
      expect(resolveRef('deck', ref), ref).toEqual({ why: 'whyOutside' });
    for (const ref of ['https://x/a.png', '//x/a.png', 'data:image/png;base64,AA', 'file:///a.png'])
      expect(resolveRef('deck', ref), ref).toEqual({ why: 'whyRemote' });
    expect(resolveRef('deck', 'a.exe')).toEqual({ why: 'whyType' });
  });

  it('makes a slug from a file name', () => {
    expect(slugOf('ref/My Deck (v2).html')).toBe('my-deck-v2');
    expect(slugOf('2024.html')).toBe('theme-2024');
    expect(slugOf('.html')).toBe('theme');
  });
});
