import { describe, expect, it } from 'vitest';
import { parseOrigin } from '../../src/media/origin';
import { acceptedOrigin } from '../../src/media/network';

const parse = (value: string) => parseOrigin(value, 300);

describe('addresses of demos', () => {
  it('takes https for any host and http for this computer only', () => {
    expect(parse('https://demo.example.com/app?x=1#top')?.origin).toBe('https://demo.example.com');
    expect(parse('https://Demo.Example.com:443/')?.origin).toBe('https://demo.example.com');
    expect(parse('https://demo.example.com:8443')?.origin).toBe('https://demo.example.com:8443');
    expect(parse('http://localhost:5173')).toMatchObject({
      origin: 'http://localhost:5173',
      loopback: true,
    });
    expect(parse('http://127.0.0.1:3000/x')?.origin).toBe('http://127.0.0.1:3000');
    expect(parse('http://[::1]:3000/')?.origin).toBe('http://[::1]:3000');
    expect(parse('http://[::1]')?.loopback).toBe(true);
    expect(parse('https://localhost:5173')?.loopback).toBe(false);
  });

  it('calls only https on a dotted name public, so a QR code needs one', () => {
    expect(parse('https://demo.example.com')?.public).toBe(true);
    expect(parse('https://localhost')?.public).toBe(false);
    expect(parse('https://intranet')?.public).toBe(false);
    expect(parse('http://localhost:5173')?.public).toBe(false);
    expect(parse('http://127.0.0.1:3000')?.public).toBe(false);
  });

  it('refuses other schemes, hidden sources of confusion and hosts that only look local', () => {
    const bad = [
      'javascript:alert(1)',
      'JaVaScRiPt:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'file:///etc/passwd',
      'ftp://example.com',
      'ws://localhost:5173',
      '//example.com',
      'example.com',
      '/relative',
      'http://example.com',
      'http://evil.com',
      'http://localhost.evil.com',
      'http://localhost.',
      'http://localhostx',
      'http://127.0.0.1.evil.com',
      'http://127.0.0.1@evil.com',
      'http://localhost@evil.com',
      'https://user@example.com',
      'https://user:pw@example.com',
      'https://example.com@evil.com',
      'http://[::2]',
      'http://[::ffff:127.0.0.1]',
      'http://0.0.0.0:3000',
      'http://127.1',
      'http://2130706433',
      'https://example.com.',
      'https://exаmple.com',
      'https://‮example.com',
      'https://exa mple.com',
      'https://example.com\\@evil.com',
      'https://*.example.com',
      'https://example.com:0',
      'https://2130706433',
      'https://127.0.0.1',
      'https://192.168.0.1/x',
      'https://0x7f.1',
      'https://0x7f000001',
      'https://example.0x1',
      'https://[::1]',
      'https://[2001:db8::1]',
      'https://a..b.example',
      'https://.example.com',
      'https://-a.example.com',
      'https://a-.example.com',
      'https://example.com:65536',
      'https://example.com:99999999',
      'https://example.com/\u0000',
      'https://example.com/a b',
      'https://example.com/"onload=1',
      '',
    ];
    for (const value of bad) expect(parse(value), JSON.stringify(value)).toBeUndefined();
    expect(parseOrigin(`https://example.com/${'a'.repeat(300)}`, 300)).toBeUndefined();
  });
});

describe('accepted hosts', () => {
  it('knows the presets and exact origins', () => {
    expect(acceptedOrigin('youtube')).toBe('https://www.youtube-nocookie.com');
    expect(acceptedOrigin('vimeo')).toBe('https://player.vimeo.com');
    expect(acceptedOrigin('https://demo.example.com')).toBe('https://demo.example.com');
    expect(acceptedOrigin('http://localhost:5173')).toBe('http://localhost:5173');
    expect(acceptedOrigin('http://127.0.0.1:3000')).toBe('http://127.0.0.1:3000');
    expect(acceptedOrigin('https://demo.example.com:443')).toBe('https://demo.example.com');
  });

  it('refuses wildcards, "everything", paths, user names and plain http', () => {
    const bad = [
      '*',
      'any',
      'any-https',
      'all',
      'https',
      'https://*',
      'https://*.youtube.com',
      'https://*.example.com',
      '*.example.com',
      'http://example.com',
      'https://demo.example.com/',
      'https://demo.example.com/app',
      'https://demo.example.com?x=1',
      'https://user@demo.example.com',
      'YouTube',
      'youtube.com',
      'youtu.be',
      'http://localhost.evil.com',
      'localhost:5173',
      'data:',
      'javascript:alert(1)',
      '',
      ' youtube',
      'youtube ',
    ];
    for (const entry of bad) expect(acceptedOrigin(entry), JSON.stringify(entry)).toBeUndefined();
  });

  it('keeps the presets apart from names that only inherit from objects', () => {
    for (const entry of ['constructor', '__proto__', 'toString', 'hasOwnProperty'])
      expect(acceptedOrigin(entry), entry).toBeUndefined();
  });
});
