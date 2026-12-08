import { describe, expect, it } from 'vitest';
import { embedUrl, parseVideoRef, watchUrl } from '../../src/media/video-ref';

const YT = 'a1B2c3D4ecQ';

describe('video ids', () => {
  it('takes the bare id of each site', () => {
    expect(parseVideoRef('youtube', YT)).toEqual({ provider: 'youtube', id: YT });
    expect(parseVideoRef('vimeo', '76979871')).toEqual({ provider: 'vimeo', id: '76979871' });
    expect(parseVideoRef('vimeo', '76979871', '8272103f6e')).toEqual({
      provider: 'vimeo',
      id: '76979871',
      hash: '8272103f6e',
    });
  });

  it('allows hyphens and underscores in a YouTube id', () => {
    expect(parseVideoRef('youtube', 'a1B2-c3_D4e')).toEqual({
      provider: 'youtube',
      id: 'a1B2-c3_D4e',
    });
  });

  it('reads a pasted link and keeps only the id', () => {
    for (const link of [
      `https://youtu.be/${YT}`,
      `https://www.youtube.com/watch?v=${YT}&t=5s`,
      `https://youtube.com/watch?v=${YT}`,
      `https://m.youtube.com/watch?v=${YT}`,
      `https://www.youtube.com/embed/${YT}`,
    ])
      expect(parseVideoRef('youtube', link), link).toEqual({ provider: 'youtube', id: YT });
    expect(parseVideoRef('vimeo', 'https://vimeo.com/76979871/8272103f6e')).toEqual({
      provider: 'vimeo',
      id: '76979871',
      hash: '8272103f6e',
    });
    expect(parseVideoRef('vimeo', 'https://player.vimeo.com/video/76979871?h=8272103f6e')).toEqual({
      provider: 'vimeo',
      id: '76979871',
      hash: '8272103f6e',
    });
  });

  it('refuses an id that could carry markup, a path or a query', () => {
    const hostile = [
      'x" onload="alert(1)',
      `${YT}"><script>`,
      `${YT}/..`,
      `${YT}?autoplay=1`,
      `${YT}#t=1`,
      `${YT} `,
      ` ${YT}`,
      'a1B2c3D4ec',
      'a1B2c3D4ecQQ',
      'a1B2c3D4ecé',
      'a1B2c3D4e‮Q',
      'a1B2c3D4e\u0000Q',
      '',
    ];
    for (const value of hostile) expect(parseVideoRef('youtube', value), value).toBeUndefined();
    for (const value of [
      '7697/9871',
      '7697?9871',
      '7697#1',
      '7697 9871',
      '٧٨',
      '1234567890123',
      'abc',
      '',
    ])
      expect(parseVideoRef('vimeo', value), value).toBeUndefined();
  });

  it('refuses a hash that is not hex, and a hash on YouTube is ignored', () => {
    for (const hash of ['xyz', '8272103f6e"', '0123456789abcdef0', '8272/10', ''])
      expect(parseVideoRef('vimeo', '76979871', hash), hash).toBeUndefined();
    expect(parseVideoRef('youtube', YT, 'abc')).toEqual({ provider: 'youtube', id: YT });
  });

  it('refuses links to other places, other schemes and links with a user name', () => {
    const links = [
      `http://youtu.be/${YT}`,
      `//youtu.be/${YT}`,
      `javascript:alert('${YT}')`,
      `data:text/html,${YT}`,
      `https://user@youtu.be/${YT}`,
      `https://user:pw@www.youtube.com/watch?v=${YT}`,
      `https://youtube.com.evil.example/watch?v=${YT}`,
      `https://evil.example/https://youtu.be/${YT}`,
      `https://www.youtube.com.evil.example/embed/${YT}`,
      `https://www.youtube.com/watch?v=${YT}\\evil`,
      `https://www.youtube.com/playlist?list=${YT}`,
      `https://www.youtube.com/embed/${YT}/extra`,
      `https://www.youtube.com/watch?v=x"onload=1`,
      `https://xn--youtu-6va.be/${YT}`,
      `https://youtu.be:8443/${YT}`,
      `https://www.youtube.com:444/watch?v=${YT}`,
      `https://vimeo.com:444/76979871`,
    ];
    for (const link of links) expect(parseVideoRef('youtube', link), link).toBeUndefined();
    expect(parseVideoRef('vimeo', `https://youtu.be/${YT}`)).toBeUndefined();
    expect(parseVideoRef('youtube', 'https://vimeo.com/76979871')).toBeUndefined();
  });
});

describe('player addresses', () => {
  it('builds the privacy address of YouTube with fixed parameters and whole seconds', () => {
    const ref = { provider: 'youtube', id: YT } as const;
    expect(embedUrl(ref)).toBe(
      'https://www.youtube-nocookie.com/embed/a1B2c3D4ecQ?rel=0&playsinline=1&autoplay=1',
    );
    expect(embedUrl(ref, { start: 12.9, end: 95 })).toBe(
      'https://www.youtube-nocookie.com/embed/a1B2c3D4ecQ?rel=0&playsinline=1&autoplay=1&start=12&end=95',
    );
  });

  it('builds the player address of Vimeo with the hash and the start', () => {
    expect(embedUrl({ provider: 'vimeo', id: '76979871' })).toBe(
      'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1',
    );
    expect(embedUrl({ provider: 'vimeo', id: '76979871', hash: '8272103f6e' }, { start: 30 })).toBe(
      'https://player.vimeo.com/video/76979871?autoplay=1&dnt=1&h=8272103f6e#t=30s',
    );
  });

  it('builds the page address for the link', () => {
    expect(watchUrl({ provider: 'youtube', id: YT }, { start: 5 })).toBe(
      'https://www.youtube.com/watch?v=a1B2c3D4ecQ&t=5s',
    );
    expect(watchUrl({ provider: 'vimeo', id: '76979871', hash: '8272103f6e' })).toBe(
      'https://vimeo.com/76979871/8272103f6e',
    );
  });
});
