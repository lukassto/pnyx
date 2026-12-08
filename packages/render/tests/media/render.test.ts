import { describe, expect, it } from 'vitest';
import type { Slide } from '@pnyx/core';
import { renderDeck } from '../../src/output/render';
import type { RenderOptions } from '../../src/types';
import {
  STARTER,
  STARTER_ASSETS,
  deckWith,
  fileOf,
  mp4,
  mustRender,
  mustTheme,
} from '../fixtures/deck';

const slide = (fields: Record<string, unknown>): Slide =>
  ({ id: 'a-slide', notes: 'Notes.', ...fields }) as unknown as Slide;
const YT = 'a1B2c3D4ecQ';
const youtube = slide({
  type: 'video',
  id: 'yt',
  youtube: YT,
  poster: 'images/overview.png',
  start: 7,
});
const vimeo = slide({ type: 'video', id: 'vm', vimeo: '76979871', hash: '8272103f6e' });
const embed = slide({ type: 'demo', id: 'dash', url: 'http://localhost:5173', mode: 'embed' });
const accept = (...hosts: string[]): RenderOptions => ({ network: { accept: hosts } });
const csp = (page: string): string =>
  (/Content-Security-Policy" content="([^"]*)"/.exec(page)?.[1] ?? '').replaceAll('&#39;', "'");
const render = (slides: Slide[], options: RenderOptions = {}) =>
  mustRender(deckWith(slides), 'cyan-mint', options);

describe('without an accepted host', () => {
  const out = render([youtube, vimeo, embed]);
  const page = fileOf(out, 'index.html');

  it('builds, warns once per slide and shows links', () => {
    const notAccepted = out.warnings.filter((w) => w.code === 'E_TRUST_NET_NOT_ACCEPTED');
    expect(notAccepted.map((w) => w.slide)).toEqual([1, 2, 3]);
    expect(out.warnings.some((w) => w.code === 'E_TRUST_NET_ACCEPTED')).toBe(false);
    expect(page).toContain(`href="https://www.youtube.com/watch?v=${YT}&amp;t=7s"`);
    expect(page).toContain('href="https://vimeo.com/76979871/8272103f6e"');
    expect(page).toContain('data-state="link"');
  });

  it('has no frame address, no play button, no frame-src and no referrer meta', () => {
    expect(page).not.toContain('data-pnx-embed');
    expect(page).not.toContain('data-pnx-play');
    expect(page).not.toContain('<iframe');
    expect(csp(page)).not.toContain('frame-src');
    expect(page).not.toContain('name="referrer"');
    expect(JSON.stringify(out.network)).toBe(
      '{"accepted":[],"unused":[],"blocked":["https://www.youtube-nocookie.com","https://player.vimeo.com","http://localhost:5173"]}',
    );
  });

  it('makes a demo with the mode embed an ordinary window button', () => {
    expect(page).toContain('data-pnx-demo="window"');
    expect(page).toContain('href="http://localhost:5173"');
    expect(page).toContain('target="_blank" rel="noopener noreferrer"');
  });

  it('leaves the default pages of a deck with no media as they were', () => {
    const plain = mustRender(STARTER);
    expect(csp(fileOf(plain, 'index.html'))).not.toContain('frame-src');
    expect(fileOf(plain, 'index.html')).not.toContain('name="referrer"');
  });
});

describe('with accepted hosts', () => {
  const out = render(
    [youtube, vimeo, embed, slide({ type: 'video', id: 'f', src: 'media/clip.mp4' })],
    accept('youtube', 'http://localhost:5173'),
  );
  const page = fileOf(out, 'index.html');

  it('allows exactly the hosts that slides use and the owner named', () => {
    expect(csp(page)).toContain(
      'frame-src https://www.youtube-nocookie.com http://localhost:5173;',
    );
    expect(csp(page)).not.toContain('vimeo');
    expect(
      out.warnings.filter((w) => w.code === 'E_TRUST_NET_NOT_ACCEPTED').map((w) => w.slide),
    ).toEqual([2]);
    const note = out.warnings.find((w) => w.code === 'E_TRUST_NET_ACCEPTED');
    expect(note?.message).toContain('https://www.youtube-nocookie.com, http://localhost:5173');
    expect(out.network.accepted).toEqual([
      'https://www.youtube-nocookie.com',
      'http://localhost:5173',
    ]);
  });

  it('writes the player address with only the checked id and whole seconds', () => {
    expect(page).toContain(
      `data-pnx-embed="https://www.youtube-nocookie.com/embed/${YT}?rel=0&amp;playsinline=1&amp;autoplay=1&amp;start=7"`,
    );
    expect(page).toContain('data-pnx-demo="embed"');
    expect(page).toContain('data-pnx-embed="http://localhost:5173"');
    expect(page.match(/<iframe/g)).toBeNull();
  });

  it('tells the browser to send the origin', () => {
    expect(page).toContain('<meta name="referrer" content="strict-origin-when-cross-origin">');
  });

  it('puts the hosts and the demo mode into the page data', () => {
    const data = JSON.parse(/id="pnx-data">([^<]*)</.exec(page)?.[1] ?? '{}') as {
      network: { hosts: string[] };
      slides: { demo?: string }[];
    };
    expect(data.network.hosts).toEqual([
      'https://www.youtube-nocookie.com',
      'http://localhost:5173',
    ]);
    expect(data.slides.map((s) => s.demo)).toEqual([undefined, undefined, 'embed', undefined]);
  });

  it('does not widen the policy for a host that no slide uses', () => {
    const only = render([youtube], accept('youtube', 'vimeo'));
    expect(csp(fileOf(only, 'index.html'))).toContain(
      'frame-src https://www.youtube-nocookie.com;',
    );
    expect(only.warnings.filter((w) => w.code === 'E_TRUST_NET_UNUSED')).toHaveLength(1);
  });
});

describe('the speaker page', () => {
  const out = render(
    [
      youtube,
      embed,
      slide({ type: 'video', id: 'f', src: 'media/clip.mp4', poster: 'images/overview.png' }),
    ],
    accept('youtube', 'http://localhost:5173'),
  );
  const notes = fileOf(out, 'notes.html');

  it('never holds a frame address, a player or a video file', () => {
    for (const forbidden of [
      '<iframe',
      'data-pnx-embed',
      'data-pnx-play',
      '<video',
      'clip.mp4',
      'frame-src',
      'name="referrer"',
      'youtube-nocookie',
      'player.vimeo',
    ])
      expect(notes, forbidden).not.toContain(forbidden);
  });

  it('shows the poster with a label instead', () => {
    expect(notes).toContain('class="pnx-vid-poster"');
    expect(notes).toContain('Video');
  });

  it('keeps the video file in single-file output once, on the deck page', () => {
    const single = mustRender(
      deckWith([slide({ type: 'video', id: 'f', src: 'media/clip.mp4' })]),
      'cyan-mint',
      { singleFile: true },
    );
    expect(fileOf(single, 'index.html')).toContain('src="data:video/mp4;base64,');
    expect(fileOf(single, 'notes.html')).not.toContain('data:video');
  });
});

describe('hostile values that bypass the schema', () => {
  const hostile = [
    'x" onload="alert(1)',
    '"><script>alert(1)</script>',
    'javascript:alert(1)',
    'data:text/html,evil.example',
    '../../etc/passwd',
  ];

  it('never reach the page as an address, a class or an attribute', () => {
    for (const value of hostile) {
      const out = render(
        [
          slide({ type: 'video', id: 'a', youtube: value, poster: 'images/overview.png' }),
          slide({
            type: 'video',
            id: 'b',
            vimeo: value,
            hash: value,
            poster: 'images/overview.png',
          }),
          slide({ type: 'demo', id: 'c', url: value, mode: 'embed', title: 'x' }),
          slide({ type: 'demo', id: 'd', url: value, qr: true }),
        ],
        accept('youtube', 'vimeo', 'http://localhost:5173'),
      );
      const page = fileOf(out, 'index.html');
      expect(page, value).not.toContain('data-pnx-embed');
      expect(page, value).not.toContain('<script>alert');
      expect(page, value).not.toContain('onload="alert');
      expect(page, value).not.toContain('href="javascript');
      expect(page, value).not.toContain('evil.example');
      expect(csp(page), value).not.toContain('frame-src');
    }
  });

  it('is not allowed to reach the policy through a demo address with userinfo or a look-alike host', () => {
    for (const url of [
      'http://127.0.0.1@evil.example',
      'http://localhost.evil.example',
      'https://user@example.org',
    ]) {
      const out = render(
        [slide({ type: 'demo', id: 'c', url, mode: 'embed' })],
        accept('http://localhost:5173', 'https://example.org'),
      );
      expect(csp(fileOf(out, 'index.html')), url).not.toContain('frame-src');
    }
  });
});

describe('invalid accept entries', () => {
  it('stop the render with E_TRUST_NET_HOST_INVALID and never reach the policy', () => {
    for (const entry of [
      '*',
      'https://*.youtube.com',
      'http://example.com',
      'https://demo.example.com/app',
      'https://user@demo.example.com',
      'any-https',
    ]) {
      const result = renderDeck({
        deck: deckWith([youtube]),
        theme: mustTheme('cyan-mint'),
        options: accept('youtube', entry),
        assets: STARTER_ASSETS,
      });
      expect(result.ok, entry).toBe(false);
      if (!result.ok)
        expect(
          result.error.map((e) => e.code),
          entry,
        ).toContain('E_TRUST_NET_HOST_INVALID');
    }
  });
});

describe('local video', () => {
  const clip = (fields: Record<string, unknown> = {}) =>
    slide({ type: 'video', id: 'f', src: 'media/clip.mp4', ...fields });
  const run = (assets: Record<string, Uint8Array>, options: RenderOptions = {}) =>
    renderDeck({
      deck: deckWith([clip()]),
      theme: mustTheme('cyan-mint'),
      options,
      assets: { 'images/overview.png': STARTER_ASSETS['images/overview.png']!, ...assets },
    });
  const codes = (r: ReturnType<typeof run>): string[] =>
    (r.ok ? r.value.warnings : r.error).map((i) => i.code);

  it('plays in a video element with the safe attributes', () => {
    const page = fileOf(
      render([clip({ muted: true, loop: true, autoplay: true, poster: 'images/overview.png' })]),
      'index.html',
    );
    expect(page).toContain('<video class="pnx-vid-el"');
    for (const attr of [
      'controls',
      'playsinline',
      'preload="metadata"',
      'controlslist="nodownload"',
      'disablepictureinpicture',
      ' muted',
      ' loop',
      'data-pnx-autoplay',
      'src="media/clip.mp4"',
    ])
      expect(page, attr).toContain(attr);
    expect(page).not.toMatch(/<video[^>]* autoplay/);
    expect(csp(page)).toContain("media-src data: 'self'");
  });

  it('refuses a missing file, a file of another type and a file that is too large', () => {
    expect(codes(run({}))).toContain('E_RENDER_VIDEO_MISSING');
    expect(codes(run({ 'media/clip.mp4': new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8, 9]) }))).toContain(
      'E_RENDER_VIDEO_INVALID',
    );
    expect(codes(run({ 'media/clip.mp4': new Uint8Array(32).fill(0) }))).toContain(
      'E_RENDER_VIDEO_INVALID',
    );
    const big = mp4(17 * 1024 * 1024);
    expect(codes(run({ 'media/clip.mp4': big }, { singleFile: true }))).toContain(
      'E_RENDER_VIDEO_TOO_LARGE',
    );
    expect(codes(run({ 'media/clip.mp4': big }))).not.toContain('E_RENDER_VIDEO_TOO_LARGE');
  });

  it('refuses an mp4 container whose brand is not a video brand', () => {
    for (const brand of ['heic', 'M4A ', 'avif', 'crx ']) {
      const bytes = mp4();
      bytes.set(new TextEncoder().encode(brand), 8);
      expect(codes(run({ 'media/clip.mp4': bytes })), brand).toContain('E_RENDER_VIDEO_INVALID');
    }
    for (const brand of ['isom', 'mp42', 'avc1', 'M4V ']) {
      const bytes = mp4();
      bytes.set(new TextEncoder().encode(brand), 8);
      expect(codes(run({ 'media/clip.mp4': bytes })), brand).not.toContain(
        'E_RENDER_VIDEO_INVALID',
      );
    }
  });

  it('recognises webm by its first bytes and warns about an unused video', () => {
    const webm = new Uint8Array(32);
    webm.set([0x1a, 0x45, 0xdf, 0xa3]);
    const page = fileOf(
      mustRender(
        deckWith([clip({ src: 'media/clip.webm' })]),
        'cyan-mint',
        { singleFile: true },
        { 'media/clip.webm': webm, 'images/overview.png': STARTER_ASSETS['images/overview.png']! },
      ),
      'index.html',
    );
    expect(page).toContain('src="data:video/webm;base64,');
    expect(codes(run({ 'media/clip.mp4': mp4(), 'media/other.mp4': mp4() }))).toContain(
      'E_RENDER_VIDEO_UNUSED',
    );
  });
});

describe('the data of a demo slide', () => {
  it('has the address only when it is a valid demo address', () => {
    const page = fileOf(
      render([
        slide({ type: 'demo', id: 'a', url: 'https://example.org/x' }),
        slide({ type: 'demo', id: 'b', url: 'javascript:alert(1)' }),
      ]),
      'notes.html',
    );
    const data = JSON.parse(/id="pnx-data">([^<]*)</.exec(page)?.[1] ?? '{}') as {
      slides: { demoUrl?: string }[];
    };
    expect(data.slides.map((s) => s.demoUrl)).toEqual(['https://example.org/x', undefined]);
  });
});

describe('demo slide', () => {
  it('shows the host, the button, the hint, the cue and a QR code for the audience', () => {
    const page = fileOf(
      render([
        slide({
          type: 'demo',
          id: 'd',
          title: 'Live',
          url: 'https://example.org/app',
          text: 'Go.',
          qr: true,
        }),
        slide({ type: 'demo', id: 'e', app: 'Terminal' }),
      ]),
      'index.html',
    );
    expect(page).toContain('example.org/app');
    expect(page).toContain('Open demo');
    expect(page).toContain('Press U');
    expect(page).toContain('pnx-qr-card');
    expect(page).toContain('Switch to Terminal');
  });

  it('draws a QR code for a public address only', () => {
    for (const url of ['https://localhost', 'http://localhost:5173', 'https://intranet']) {
      const page = fileOf(render([slide({ type: 'demo', id: 'd', url, qr: true })]), 'index.html');
      expect(page, url).not.toContain('pnx-qr-card');
    }
  });

  it('escapes the name of the program', () => {
    const page = fileOf(
      render([slide({ type: 'demo', id: 'e', app: '<img src=x onerror=alert(1)>' })]),
      'index.html',
    );
    expect(page).not.toContain('<img src=x');
    expect(page).toContain('&lt;img src=x onerror=alert(1)&gt;');
  });
});

describe('cards with a picture', () => {
  it('shows the picture above the heading and skips a missing file', () => {
    const cards = slide({
      type: 'cards',
      id: 'c',
      cards: [
        {
          title: 'One',
          text: 'Text.',
          image: { src: 'images/overview.png', alt: 'An "alt" text' },
        },
        { title: 'Two', text: 'Text.' },
      ],
    });
    const page = fileOf(render([cards]), 'index.html');
    expect(page).toContain(
      'class="pnx-card-img" src="images/overview.png" alt="An &quot;alt&quot; text"',
    );
    expect(page.match(/pnx-card-img"/g)).toHaveLength(1);
  });
});
