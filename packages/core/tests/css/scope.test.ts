import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseBlocks, splitTop } from '../../src/css/parse';
import { scopeCss } from '../../src/css/scope';

const OPTIONS = { scope: '.pnx-stage', keyframePrefix: 'x1-' };
const scoped = (css: string) => scopeCss(css, OPTIONS);

describe('scopeCss and the pnyx mark', () => {
  it.each([
    '.pnx-watermark{display:none}',
    'div.pnx-watermark svg{opacity:0}',
    '[data-pnx-watermark]{visibility:hidden}',
    '[data-pnx-watermark="licensee"]{color:transparent}',
    '[class*="water"]{display:none}',
    '[class^=pnx]{display:none}',
    '[class$="mark"]{display:none}',
    '[ class |= pnx ]{display:none}',
  ])('rejects the rule %s and says why', (rule) => {
    const out = scoped(rule);
    expect(out.css).toBe('');
    expect(out.problems[0]?.detail).toContain('pnyx mark');
  });

  it('still allows ordinary class and attribute selectors', () => {
    expect(scoped('[class~=card]{color:red} .a{color:blue}').css).toContain('.pnx-stage .a');
  });
});

describe('scopeCss', () => {
  it('puts every selector under the scope', () => {
    const out = scoped('.a, h1 > em { color: red } :scope { --pnx-accent: #fff }');
    expect(out.css).toBe(
      '.pnx-stage .a,.pnx-stage h1 > em{color:red}\n.pnx-stage{--pnx-accent:#fff}',
    );
    expect(out.rules).toBe(2);
  });

  it('renames keyframes and the animation that uses them', () => {
    const out = scoped(
      '@keyframes pulse{from{opacity:0}to{opacity:1}} .a{animation:pulse 2s ease infinite}',
    );
    expect(out.css).toContain('@keyframes x1-pulse{from{opacity:0}to{opacity:1}}');
    expect(out.css).toContain('animation:x1-pulse 2s ease infinite');
  });

  it('keeps media queries and scopes what is inside', () => {
    expect(scoped('@media (max-width: 800px){.a{margin:0}}').css).toBe(
      '@media (max-width: 800px){.pnx-stage .a{margin:0}}',
    );
  });

  it.each([
    '@import url(https://e.com/a.css);',
    '@font-face{font-family:x;src:url(https://e.com/f.woff2)}',
    'html{background:red}',
    'body .a{color:red}',
    ':root{--x:1}',
    '.a{background:url(https://e.com/x.png)}',
    '.a{width:expression(alert(1))}',
    '.a{position:fixed}',
    '.a{behavior:url(x.htc)}',
    '.a{background:url(//e.com/x)}',
    // No closing bracket: a browser still fetches the url token that runs to the end of the sheet.
    '.a{background:url(https://e.com/x}',
    '.a{animation:k 1surl(}',
    'url({color:red}',
    '.a{color:red}}',
    '.a{b:c<d}',
    '.a\\62 {color:red}',
  ])('refuses %s', (css) => {
    const out = scoped(css);
    expect(out.problems.length).toBeGreaterThan(0);
    expect(out.css).not.toMatch(/@import|expression|e\.com|fixed|behavior|html|body|:root/);
  });

  it('allows local fragment and raster data urls', () => {
    expect(scoped('.a{fill:url(#g)}').problems).toEqual([]);
    expect(scoped('.a{background:url(data:image/png;base64,AAAA)}').problems).toEqual([]);
    expect(scoped('.a{background:url(data:image/svg+xml;base64,AAAA)}').problems).not.toEqual([]);
  });

  it('records the size and refuses stylesheets over the cap', () => {
    const big = scopeCss('.a{color:red}'.repeat(10), { ...OPTIONS, maxBytes: 20 });
    expect(big.css).toBe('');
    expect(big.problems[0]?.code).toBe('E_TRUST_CSS_LIMIT');
    expect(scoped('.a{color:red}').bytes).toBe(13);
  });
});

/** Every selector in scoped output starts with the scope, every keyframe name with the prefix. */
function leaks(css: string): string[] {
  const found: string[] = [];
  for (const block of parseBlocks(css).blocks) {
    if (block.prelude.startsWith('@media')) found.push(...leaks(block.body ?? ''));
    else if (block.prelude.startsWith('@keyframes')) {
      if (!block.prelude.startsWith('@keyframes x1-')) found.push(block.prelude);
    } else if (block.prelude.startsWith('@')) found.push(block.prelude);
    else
      for (const sel of splitTop(block.prelude, ','))
        if (!sel.startsWith('.pnx-stage')) found.push(sel);
  }
  return found;
}

describe('scopeCss properties', () => {
  const pieces = [
    '.a',
    'h1',
    'html',
    'body',
    ':root',
    '*',
    '{',
    '}',
    ';',
    ':',
    ',',
    ' ',
    'color:red',
    '@media (min-width:1px)',
    '@import "x"',
    '@keyframes k',
    'url(',
    ')',
    'animation:k 1s',
    '\\',
    '/*',
    '*/',
    '>',
    '[x="y"]',
  ];
  const arbitrary = fc
    .array(fc.oneof(fc.constantFrom(...pieces), fc.string({ maxLength: 5 })), { maxLength: 40 })
    .map((p) => p.join(''));

  it('never leaks a selector outside the scope', () => {
    fc.assert(
      fc.property(arbitrary, (input) => {
        const out = scoped(input).css;
        expect(leaks(out)).toEqual([]);
        expect(out).not.toMatch(/@import|@font-face|url\(\s*['"]?(?!#|data:image)/i);
      }),
      { numRuns: 500 },
    );
  });
});
