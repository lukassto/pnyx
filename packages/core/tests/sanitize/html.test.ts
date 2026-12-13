import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { sanitizeHtml } from '../../src/sanitize/html';

const clean = (input: string): string => sanitizeHtml(input).html;

describe('sanitizeHtml and the pnyx mark', () => {
  it('cannot forge or style the mark: the class and the data attribute are refused', () => {
    expect(clean('<div class="pnx-watermark">x</div>')).not.toContain('pnx-watermark');
    expect(clean('<div data-pnx-watermark="1">x</div>')).not.toContain('data-pnx-watermark');
    expect(clean('<div style="position:fixed;z-index:9">x</div>')).not.toContain('fixed');
  });
});

describe('sanitizeHtml', () => {
  it('keeps structure, text and safe attributes', () => {
    const out = clean(
      '<div class="card big"><p style="color:#fff;margin:4px">Hi <strong>you</strong></p></div>',
    );
    expect(out).toBe(
      '<div class="card big"><p style="color:#fff;margin:4px">Hi <strong>you</strong></p></div>',
    );
  });

  it.each([
    ['<script>alert(1)</script>x', 'x'],
    ['<style>body{display:none}</style>x', 'x'],
    ['<iframe src="https://e.com"></iframe>x', 'x'],
    ['<form action="/x"><input name=a></form>x', 'x'],
    ['<header>h</header>x', 'x'],
    ['<img src=x onerror=alert(1)>', '<img src="x">'],
    ['<a href="javascript:alert(1)">l</a>', '<a rel="noopener noreferrer">l</a>'],
    ['<a href=" javascript:alert(1)">l</a>', '<a rel="noopener noreferrer">l</a>'],
    ['<p style="background:url(https://e.com/x)">t</p>', '<p>t</p>'],
    ['<p style="width:expression(alert(1))">t</p>', '<p>t</p>'],
    ['<p id="pnx-data" class="pnx-stage">t</p>', '<p>t</p>'],
    ['<svg><foreignObject><script>1</script></foreignObject></svg>', '<svg></svg>'],
    ['<img src="https://e.com/a.png">', '<img>'],
  ])('removes %s', (input, expected) => {
    expect(clean(input)).toBe(expected);
  });

  it('reports what it removed', () => {
    const { problems } = sanitizeHtml('<script>1</script><p onclick="x">a</p>');
    expect(problems.map((p) => p.code)).toEqual(['E_TRUST_HTML_TAG', 'E_TRUST_HTML_ATTR']);
  });

  it('balances tags and escapes stray angle brackets', () => {
    expect(clean('<div><p>a < b')).toBe('<div><p>a &lt; b</p></div>');
    expect(clean('</div>text')).toBe('text');
  });

  it('keeps svg with camel-case names and local paints only', () => {
    const out = clean(
      '<svg viewbox="0 0 10 10"><lineargradient id="g"><stop offset="0" stop-color="#fff"/></lineargradient><rect fill="url(#g)" width="5"/><rect fill="url(https://e.com/x)"/></svg>',
    );
    expect(out).toContain('viewBox="0 0 10 10"');
    expect(out).toContain(
      '<linearGradient id="g"><stop offset="0" stop-color="#fff"/></linearGradient>',
    );
    expect(out).toContain('fill="url(#g)"');
    expect(out).not.toContain('https');
  });

  it('limits nesting and input size', () => {
    const deep = '<div>'.repeat(60) + 'x';
    expect(sanitizeHtml(deep).problems.some((p) => p.code === 'E_TRUST_HTML_LIMIT')).toBe(true);
    expect(sanitizeHtml('a'.repeat(100), 10).html).toBe('a'.repeat(10));
  });
});

const BAD = [
  /<script/i,
  /<iframe/i,
  /<style/i,
  /\son\w+\s*=/i,
  /javascript:/i,
  /url\(\s*['"]?https?:/i,
];
const FRAGMENTS = [
  '<',
  '>',
  '"',
  "'",
  '=',
  '/',
  '<script>',
  '</script>',
  '<img src=x onerror=1>',
  'onclick=',
  ' ',
  '<a href="javascript:1">',
  '<svg>',
  '<style>',
  '<p style="background:url(//e)">',
  '&#106;avascript:',
  '<!--',
  '-->',
  '<iframe>',
  'x',
  '<div class="pnx-x">',
  '<math>',
  '<![CDATA[',
];

describe('sanitizeHtml properties', () => {
  const arbitrary = fc
    .array(fc.oneof(fc.constantFrom(...FRAGMENTS), fc.string({ maxLength: 8 })), { maxLength: 40 })
    .map((parts) => parts.join(''));

  it('never emits scripts, handlers or script URLs', () => {
    fc.assert(
      fc.property(arbitrary, (input) => {
        const out = clean(input);
        // Only tags can carry a handler. Text such as "onclick=" is inert once `<` is escaped.
        const tags = (out.match(/<[^>]*>/g) ?? []).join('');
        const markup = tags.replace(/="[^"]*"/g, '=""');
        for (const bad of BAD.slice(0, 4)) expect(markup).not.toMatch(bad);
        expect(tags).not.toMatch(/javascript:|url\(\s*['"]?https?:/i);
        expect(out).not.toMatch(/<script|<iframe|<style/i);
      }),
      { numRuns: 400 },
    );
  });

  it('is idempotent', () => {
    fc.assert(
      fc.property(arbitrary, (input) => {
        const once = clean(input);
        expect(clean(once)).toBe(once);
      }),
      { numRuns: 300 },
    );
  });
});

describe('refused style declarations', () => {
  it('drops only the refused declaration and names it', () => {
    // A number in an author custom property is kept since the Level 3 opening, a url never.
    const r = sanitizeHtml('<div style="color:#fff;--d:url(x);--i:3;margin:4px">x</div>');
    expect(r.html).toBe('<div style="color:#fff;--i:3;margin:4px">x</div>');
    expect(r.problems).toEqual([
      {
        code: 'E_TRUST_HTML_STYLE',
        params: {
          tag: 'div',
          reason: '--d: a custom property takes a number, a length or a colour',
        },
      },
    ]);
  });
});

describe('count-up attributes', () => {
  it('keeps a numeric start value and a known easing and refuses anything else', () => {
    expect(clean('<p data-anim="count-up" data-from="10.5" data-ease="linear">1</p>')).toBe(
      '<p data-anim="count-up" data-from="10.5" data-ease="linear">1</p>',
    );
    expect(clean('<p data-from="1e9" data-ease="bounce">1</p>')).toBe('<p>1</p>');
  });
});
