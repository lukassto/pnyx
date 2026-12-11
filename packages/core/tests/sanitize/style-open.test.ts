import { describe, expect, it } from 'vitest';
import { sanitizeHtml } from '../../src/sanitize/html';
import { cleanStyle } from '../../src/sanitize/values';

describe('the open part of an inline style', () => {
  it('keeps an author custom property with a number or a length', () => {
    expect(cleanStyle('--i: 3; --delay: 120ms; --x:-12.5px; --w: 40%').value).toBe(
      '--i:3;--delay:120ms;--x:-12.5px;--w:40%',
    );
  });
  it('refuses any other value in an author custom property', () => {
    for (const value of [
      'url(x)',
      'red',
      'calc(1px + 2px)',
      '1px)',
      'expression(alert(1))',
      '"text"',
      '1px !important',
      '\\75rl(x)',
      '1e9999px',
      '',
    ]) {
      const r = cleanStyle(`--i: ${value}`);
      expect(r.value, value).toBe('');
      expect(r.reasons.length, value).toBe(1);
    }
  });
  it('keeps the own rule for pnyx tokens and refuses odd names', () => {
    expect(cleanStyle('--pnx-accent: #ff0000').value).toBe('--pnx-accent:#ff0000');
    for (const name of ['--', '--1x', '--x_y', `--${'a'.repeat(30)}`, '-x'])
      expect(cleanStyle(`${name}: 1`).value, name).toBe('');
  });
  it('keeps a motion path built from path data only', () => {
    expect(cleanStyle("offset-path: path('M0 0 L100 50 C10 20 30 40 5 5Z')").value).toBe(
      "offset-path:path('M0 0 L100 50 C10 20 30 40 5 5Z')",
    );
    expect(cleanStyle('offset-distance: 40%; offset-rotate: auto 90deg').value).toBe(
      'offset-distance:40%;offset-rotate:auto 90deg',
    );
  });
  it('refuses a motion path that is not plain path data', () => {
    for (const value of [
      'url(#a)',
      "path('M0 0') url(x)",
      'path("M0 0\')',
      'ray(45deg)',
      "path('javascript:alert(1)')",
      "path('M0 0</style>')",
    ]) {
      const r = cleanStyle(`offset-path: ${value}`);
      expect(
        r.value.includes('url') || r.value.includes('javascript') || r.value.includes('<'),
        value,
      ).toBe(false);
      expect(r.value.startsWith('offset-path'), value).toBe(false);
    }
  });
  it('splits a smuggled second declaration off and judges it alone', () => {
    expect(cleanStyle("offset-path: path('M0 0'); background:url(x)").value).toBe(
      "offset-path:path('M0 0')",
    );
  });
  it('allows clip shapes and timing, never a url', () => {
    expect(
      cleanStyle('clip-path: inset(0 0 0 50%); animation-delay: calc(var(--i) * 80ms)').value,
    ).toBe('clip-path:inset(0 0 0 50%);animation-delay:calc(var(--i) * 80ms)');
    expect(cleanStyle('clip-path: url(#c)').value).toBe('');
  });
  it('carries the allowed values through the html sanitizer, escaped in the attribute', () => {
    const out = sanitizeHtml(
      `<div style="--i: 2; offset-path: path('M0 0 L10 10'); --j: url(x)">x</div>`,
    );
    expect(out.html).toContain('--i:2');
    expect(out.html).toContain('offset-path:path(&#39;M0 0 L10 10&#39;)');
    expect(out.html).not.toContain('url(');
  });
});
