import { describe, expect, it } from 'vitest';
import {
  cleanClass,
  cleanHref,
  cleanId,
  cleanInt,
  cleanNum,
  cleanPaint,
  cleanPath,
  cleanSrc,
  cleanText,
} from '../../src/sanitize/values';

const kept = (r: { value: string } | { reason: string }) => ('value' in r ? r.value : undefined);
const why = (r: { value: string } | { reason: string }) => ('reason' in r ? r.reason : undefined);

describe('cleanClass', () => {
  it('keeps valid names and drops reserved prefixes, bad characters and blanks', () => {
    expect(kept(cleanClass('  a   b-c  _d '))).toBe('a b-c _d');
    expect(kept(cleanClass('ok pnx-secret s-1 9bad has.dot'))).toBe('ok');
  });
  it('lets the public hooks through and refuses a list of only reserved names', () => {
    expect(kept(cleanClass('pnx-heading pnx-lead'))).toBe('pnx-heading pnx-lead');
    expect(why(cleanClass('pnx-wm s-slide'))).toContain('reserved');
    expect(why(cleanClass('   '))).toContain('no usable class name');
  });
  it('refuses names longer than 48 characters', () => {
    expect(why(cleanClass('a'.repeat(49)))).toBeDefined();
    expect(kept(cleanClass('a'.repeat(48)))).toBe('a'.repeat(48));
  });
});

describe('cleanId', () => {
  it('accepts a plain id and refuses reserved, empty and odd ids', () => {
    expect(kept(cleanId('my-id_1'))).toBe('my-id_1');
    expect(why(cleanId('pnx-root'))).toBe('invalid or reserved id');
    expect(why(cleanId('s-title'))).toBe('invalid or reserved id');
    expect(why(cleanId(''))).toBe('invalid or reserved id');
    expect(why(cleanId('a b'))).toBe('invalid or reserved id');
    expect(kept(cleanId('pnx-heading'))).toBe('pnx-heading');
  });
});

describe('cleanHref', () => {
  it('accepts fragments, https, mailto and relative links', () => {
    for (const v of [
      '#top',
      '#a-1_b',
      'https://example.com/x?y=1',
      'mailto:a@b.co',
      'docs/page.html',
    ])
      expect(kept(cleanHref(v)), v).toBe(v);
  });
  it('refuses scripts, data, protocol relative, empty and hidden characters', () => {
    for (const v of [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,x',
      '//evil.example',
      'http://example.com',
      '',
      'https://exa​mple.com',
      'a\tb',
    ])
      expect(why(cleanHref(v)), JSON.stringify(v)).toContain('only https');
  });
  it('refuses a bare hash with a space in it', () => {
    expect(why(cleanHref('#a b'))).toContain('only https');
  });
});

describe('cleanSrc', () => {
  it('accepts a local file and each raster data URI', () => {
    expect(kept(cleanSrc('img/a.png'))).toBe('img/a.png');
    for (const t of ['png', 'jpeg', 'gif', 'webp'])
      expect(kept(cleanSrc(`data:image/${t};base64,QUJD`))).toBeDefined();
    expect(kept(cleanSrc('data:image/png;base64,QUJDRA=='))).toBeDefined();
  });
  it('refuses SVG data, other schemes, escapes and non base64 data', () => {
    for (const v of [
      'data:image/svg+xml;base64,QUJD',
      'data:image/png;charset=utf8,abc',
      'data:image/png;base64,QU JD',
      'data:image/png;base64,',
      'https://example.com/a.png',
      '../a.png',
      '/abs.png',
      'img/../a.png',
      '.hidden/a.png',
    ])
      expect(why(cleanSrc(v)), v).toContain('deck folder');
  });
});

describe('cleanPaint', () => {
  it('accepts colour words, hex, functional colours and local urls', () => {
    for (const v of [
      'none',
      'currentColor',
      'transparent',
      'red',
      '#fff',
      '#ff00ff80',
      'rgb(1, 2, 3)',
      'rgba(1,2,3,0.5)',
      'hsl(120, 50%, 50%)',
      'url(#grad-1)',
    ])
      expect(kept(cleanPaint(v)), v).toBe(v);
  });
  it('refuses external urls, expressions, short or long words and bad hex', () => {
    for (const v of [
      'url(https://x.example/a.svg)',
      'url(#a b)',
      'javascript:1',
      'ab',
      'a'.repeat(21),
      '#12',
      '#123456789',
      'rgb(1,2,3);x',
      'red blue',
    ])
      expect(why(cleanPaint(v)), v).toBe('not a plain colour or local url(#id)');
  });
});

describe('cleanNum, cleanPath, cleanInt, cleanText', () => {
  it('cleanNum accepts numbers with units and refuses script words', () => {
    for (const v of ['10', '1.5em', '-3 4', '50%', 'translate(1,2)', ''])
      expect(kept(cleanNum(v)), v).toBe(v);
    for (const v of ['javascript(1)', 'url(x)', 'EXPRESSION(1)', '1;2', 'a<b', 'x'.repeat(201)])
      expect(why(cleanNum(v)), v).toBe('unexpected characters');
  });
  it('cleanPath accepts path commands and refuses everything else', () => {
    expect(kept(cleanPath('M0 0L10 10 C1,2 3,4 5,6z'))).toBeDefined();
    expect(kept(cleanPath('M1e-3 2E+4'))).toBeDefined();
    expect(why(cleanPath('M0 0 <script>'))).toBe('not a path');
    expect(why(cleanPath('M0 0 X'))).toBe('not a path');
    expect(why(cleanPath(`M${'1'.repeat(4000)}`))).toBe('not a path');
  });
  it('cleanInt accepts one to four digits only', () => {
    expect(kept(cleanInt('0'))).toBe('0');
    expect(kept(cleanInt('9999'))).toBe('9999');
    for (const v of ['', '12345', '-1', '1.5', '1a', ' 1'])
      expect(why(cleanInt(v)), v).toBe('not a whole number');
  });
  it('cleanText truncates long text and refuses hidden characters', () => {
    expect(kept(cleanText('hello'))).toBe('hello');
    expect(kept(cleanText('x'.repeat(500)))).toHaveLength(400);
    expect(why(cleanText('a‮b'))).toBe('hidden characters');
    expect(why(cleanText('a​b'))).toBe('hidden characters');
  });
});
