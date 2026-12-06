import { describe, expect, it } from 'vitest';
import { hasHiddenChars, hasLineBreak, hasTab } from '../../src/text/chars';
import { isLocalRef, isSafeUrl } from '../../src/text/url';

describe('isSafeUrl', () => {
  it.each([
    'https://a.org',
    'https://a.org:8443/x?y#z',
    'mailto:a@b.org',
    'mailto:a@b.org?subject=Hi',
    'a/b.md',
    '#id',
  ])('allows %s', (u) => {
    expect(isSafeUrl(u)).toBe(true);
  });
  it.each([
    '',
    'http://a.org',
    'javascript:alert(1)',
    'data:text/html;base64,AAAA',
    'file:///etc/passwd',
    '//a.org',
    'https://user@a.org',
    'https://a.org/ x',
    'https://a.org/"x',
    'a\\b',
    'https://a.org/\u202e',
    'https://a.org/\u200b',
    'mailto:',
  ])('refuses %j', (u) => {
    expect(isSafeUrl(u)).toBe(false);
  });
});

describe('isLocalRef', () => {
  it.each(['a.png', 'images/a b.png', 'a/b/c.svg'])('allows %s', (p) => {
    expect(isLocalRef(p)).toBe(true);
  });
  it.each([
    '/etc/passwd',
    '../a.png',
    'a/../b.png',
    'https://x/a.png',
    'c:/a.png',
    'a\\b.png',
    '.hidden',
    'a//b',
    'a.png?x',
    'a/./b',
    '',
  ])('refuses %j', (p) => {
    expect(isLocalRef(p)).toBe(false);
  });
});

describe('character checks', () => {
  it.each([
    '\u202e',
    '\u200b',
    '\u2066',
    '\ufeff',
    '\u0000',
    '\u0085',
    '\u00ad',
    '\u{e0041}',
    '\u2028',
  ])('flags %j', (c) => {
    expect(hasHiddenChars(`a${c}b`)).toBe(true);
  });
  it('accepts normal text, emoji and Cyrillic', () => {
    expect(hasHiddenChars('Привет, мир 👍 ünï')).toBe(false);
  });
  it('detects line breaks and tabs', () => {
    expect(hasLineBreak('a\nb')).toBe(true);
    expect(hasLineBreak('a\rb')).toBe(true);
    expect(hasTab('a\tb')).toBe(true);
    expect(hasHiddenChars('a\tb\nc')).toBe(false);
  });
});
