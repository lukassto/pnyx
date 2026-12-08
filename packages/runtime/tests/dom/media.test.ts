// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { bootDeck } from '../../src/deck/main';
import { createFrame, isAllowedFrame } from '../../src/dom/frame';
import { createSession } from '../../src/logic/session';
import { selectTransports } from '../../src/logic/transport';
import { transportDeps } from '../../src/dom/env';
import { uiMessages } from '../../src/messages';
import { FakeChannel } from '../helpers/fakes';
import { key, makeEnv } from '../helpers/page';

const YT = 'https://www.youtube-nocookie.com/embed/a1B2c3D4ecQ?rel=0&playsinline=1&autoplay=1';
const DEMO = 'http://localhost:5173/';
const HOSTS = ['https://www.youtube-nocookie.com', 'http://localhost:5173'];
const mode = { print: false, isStatic: true, reduced: false };

function markup(embed: string, demo: string, hosts: string[] = HOSTS): string {
  const slides = [
    { id: 'plain', body: '<h2>Plain</h2><video src="clip.mp4"></video>' },
    {
      id: 'clip',
      body: `<div class="pnx-facade" data-pnx-embed="${embed}" data-pnx-embed-title="Player"><a class="pnx-facade-link" href="https://example.org/">Open</a><button type="button" data-pnx-play>Play</button></div>`,
    },
    {
      id: 'dash',
      body: `<a class="pnx-demo-open" href="${demo}" data-pnx-demo="embed" data-pnx-embed="${demo}" data-pnx-embed-title="Dashboard">Open demo</a>`,
    },
    {
      id: 'win',
      body: `<a class="pnx-demo-open" href="https://example.org/" data-pnx-demo="window">Open demo</a>`,
    },
  ];
  const data = {
    v: 1,
    deckId: 'media',
    title: 'Media',
    lang: 'en',
    aspect: { w: 1920, h: 1080 },
    durationSec: 60,
    theme: { name: 't', scheme: 'dark' },
    slides: slides.map((s, i) => ({
      id: s.id,
      index: i,
      type: 'cards',
      title: s.id,
      timingSec: 15,
      notesHtml: '',
      notesText: '',
    })),
    network: { hosts },
    ui: uiMessages('en'),
  };
  const sections = slides
    .map((s) => `<section class="pnx-slide" id="s-${s.id}">${s.body}</section>`)
    .join('');
  return `<main class="pnx-viewport"><div class="pnx-stage">${sections}</div></main><script type="application/json" id="pnx-data">${JSON.stringify(data)}</script>`;
}

let stop: (() => void) | null = null;
const boot = (embed = YT, demo = DEMO, hosts: string[] = HOSTS) => {
  const env = makeEnv(markup(embed, demo, hosts));
  stop = bootDeck(env, mode)!.destroy;
  return env;
};
const frames = (): HTMLIFrameElement[] => Array.from(document.querySelectorAll('iframe'));
const toast = (): string => document.querySelector('.pnx-toast')?.textContent ?? '';
const go = (n: number): void => {
  for (let i = 0; i < n; i++) key('PageDown');
};
const click = (selector: string): void => {
  document
    .querySelector<HTMLElement>(selector)!
    .dispatchEvent(new MouseEvent('click', { bubbles: true }));
};

beforeEach(() => FakeChannel.hubs.clear());
afterEach(() => {
  stop?.();
  stop = null;
  window.history.replaceState(null, '', '/');
});

describe('a player of a site', () => {
  it('creates no frame before the click', () => {
    boot();
    go(1);
    expect(frames()).toHaveLength(0);
  });

  it('creates exactly one frame with the sandbox, the permissions and the referrer rule', () => {
    boot();
    go(1);
    click('[data-pnx-play]');
    click('[data-pnx-play]');
    expect(frames()).toHaveLength(1);
    const [frame] = frames();
    expect(frame?.getAttribute('src')).toBe(YT);
    expect(frame?.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin');
    expect(frame?.getAttribute('allow')).toBe('autoplay; fullscreen; picture-in-picture');
    expect(frame?.getAttribute('referrerpolicy')).toBe('strict-origin-when-cross-origin');
    expect(frame?.getAttribute('title')).toBe('Player');
    expect(frame?.getAttribute('sandbox')).not.toMatch(/popups|forms|top-navigation|modals/);
  });

  it('removes the frame when the slide is left', () => {
    boot();
    go(1);
    click('[data-pnx-play]');
    expect(frames()).toHaveLength(1);
    go(1);
    expect(frames()).toHaveLength(0);
    key('PageUp');
    expect(document.querySelector('[data-playing]')).toBeNull();
  });

  it('refuses an address of another origin, with userinfo, or that is not https', () => {
    for (const bad of [
      'https://evil.example/embed/x',
      'https://www.youtube-nocookie.com@evil.example/embed/x',
      'https://user@www.youtube-nocookie.com/embed/x',
      'http://www.youtube-nocookie.com/embed/x',
      'javascript:alert(1)',
      'data:text/html,x',
    ]) {
      boot(bad);
      go(1);
      click('[data-pnx-play]');
      expect(frames(), bad).toHaveLength(0);
      expect(toast(), bad).toContain('not allowed');
      stop?.();
      FakeChannel.hubs.clear();
    }
  });

  it('does not start from a page that was opened from disk', () => {
    const env = boot();
    Object.defineProperty(env.win.location, 'protocol', { value: 'file:', configurable: true });
    go(1);
    click('[data-pnx-play]');
    expect(frames()).toHaveLength(0);
    expect(toast()).toContain('over http');
    Object.defineProperty(env.win.location, 'protocol', { value: 'http:', configurable: true });
  });

  it('does not start from a copy of the slide in the overview', () => {
    boot();
    key('g');
    click('.pnx-thumb [data-pnx-play]');
    expect(frames()).toHaveLength(0);
    expect(document.querySelector('.pnx-thumb video')).toBeNull();
  });

  it('plays and pauses a local video with K', () => {
    boot();
    const video = document.querySelector('video')!;
    const calls: string[] = [];
    let paused = true;
    Object.defineProperty(video, 'paused', { get: () => paused });
    Object.assign(video, {
      play: () => {
        calls.push('play');
        paused = false;
        return Promise.resolve();
      },
      pause: () => {
        calls.push('pause');
        paused = true;
      },
    });
    key('k');
    key('k');
    expect(calls).toEqual(['play', 'pause']);
  });

  it('pauses a local video when the slide is left', () => {
    boot();
    const video = document.querySelector('video')!;
    let paused = 0;
    Object.assign(video, { pause: () => paused++ });
    go(1);
    expect(paused).toBeGreaterThan(0);
  });

  it('loads a player with K, then points to its own controls', () => {
    boot();
    go(1);
    key('k');
    expect(frames()).toHaveLength(1);
    key('k');
    expect(toast()).toContain('controls of the player');
    go(2);
    key('k');
    expect(toast()).toContain('no video');
  });
});

describe('the demo', () => {
  it('opens inside the deck with U and returns to the same slide with U or Escape', () => {
    boot();
    go(2);
    const slide = document.querySelector('.pnx-slide.is-active')?.id;
    key('u');
    const overlay = document.querySelector('.pnx-demo-overlay');
    expect(overlay).not.toBeNull();
    const [frame] = frames();
    expect(frame?.getAttribute('src')).toBe(DEMO);
    expect(frame?.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin allow-forms');
    expect(frame?.getAttribute('referrerpolicy')).toBe('no-referrer');
    expect(frame?.getAttribute('allow')).toBe('fullscreen');
    expect(overlay?.querySelector('button')?.textContent).toBe('Back to the slides');
    key('u');
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
    expect(frames()).toHaveLength(0);
    expect(document.querySelector('.pnx-slide.is-active')?.id).toBe(slide);
    key('u');
    expect(document.querySelector('.pnx-demo-overlay')).not.toBeNull();
    key('Escape');
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
    expect(document.querySelector('.pnx-slide.is-active')?.id).toBe(slide);
  });

  it('closes with the Back bar of the deck', () => {
    boot();
    go(2);
    key('u');
    click('.pnx-demo-back');
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
  });

  it('closes when the slide changes', () => {
    boot();
    go(2);
    key('u');
    key('PageDown');
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
  });

  it('never opens an address of a host that was not accepted', () => {
    boot(YT, 'http://localhost:9999/');
    go(2);
    key('u');
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
    expect(frames()).toHaveLength(0);
  });

  it('says so on a slide without a demo and opens a window demo as a link click', () => {
    boot();
    key('u');
    expect(toast()).toContain('no demo');
    go(3);
    let opened = false;
    document.querySelector('[data-pnx-demo="window"]')!.addEventListener('click', (e) => {
      e.preventDefault();
      opened = true;
    });
    key('u');
    expect(opened).toBe(true);
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
  });
});

describe('frames', () => {
  const env = () => makeEnv('<main></main>');
  it('allows only the origins of the build', () => {
    const base = 'http://127.0.0.1:4173/index.html';
    expect(isAllowedFrame(YT, HOSTS, base)).toBe(true);
    expect(isAllowedFrame(DEMO, HOSTS, base)).toBe(true);
    for (const url of [
      '',
      'about:blank',
      '/relative',
      'https://evil.example/',
      'http://localhost:5174/',
      'https://localhost:5173/',
      'http://localhost:5173@evil.example/',
      'http://user:pw@localhost:5173/',
    ])
      expect(isAllowedFrame(url, HOSTS, base), url).toBe(false);
  });

  it('builds the frame of each kind from fixed rules', () => {
    const video = createFrame(env(), 'video', YT, 'T');
    const demo = createFrame(env(), 'demo', DEMO, 'T');
    expect(video.outerHTML).toContain('class="pnx-frame-video"');
    expect(demo.getAttribute('sandbox')).toBe('allow-scripts allow-same-origin allow-forms');
    expect(`${video.getAttribute('sandbox')} ${demo.getAttribute('sandbox')}`).not.toMatch(
      /popups|top-navigation|downloads|modals/,
    );
  });
});

describe('a way out when the player does not come', () => {
  const offline = (value: boolean): void => {
    Object.defineProperty(window.navigator, 'onLine', { value: !value, configurable: true });
  };
  afterEach(() => offline(false));

  it('asks nothing while the browser is offline and keeps the link', () => {
    boot();
    go(1);
    offline(true);
    click('[data-pnx-play]');
    expect(frames()).toHaveLength(0);
    expect(toast()).toContain('No connection');
    expect(document.querySelector('.pnx-slide.is-active .pnx-facade-link')).not.toBeNull();
    expect(document.querySelector('[data-playing]')).toBeNull();
  });

  it('takes a frame away that has not loaded in time and resets the facade', () => {
    const env = boot();
    go(1);
    click('[data-pnx-play]');
    expect(document.querySelector('[data-playing]')).not.toBeNull();
    env.clock.advance(12_000);
    expect(frames()).toHaveLength(0);
    expect(document.querySelector('[data-playing]')).toBeNull();
    expect(toast()).toContain('did not load');
  });

  it('keeps a frame that loaded and says once that the keys go to the player', () => {
    const env = boot();
    go(1);
    click('[data-pnx-play]');
    frames()[0]!.dispatchEvent(new Event('load'));
    expect(toast()).toContain('Keys now go to the player');
    env.clock.advance(12_000);
    expect(frames()).toHaveLength(1);
    key('PageUp');
    go(1);
    click('[data-pnx-play]');
    document.querySelector('.pnx-toast')?.remove();
    frames()[0]!.dispatchEvent(new Event('load'));
    expect(toast()).toBe('');
  });
});

describe('the origin of the deck itself', () => {
  it('is never framed, even when it is listed', () => {
    const own = window.location.origin;
    boot(`${own}/embed/x`, `${own}/app`, [own]);
    go(1);
    click('[data-pnx-play]');
    expect(frames()).toHaveLength(0);
    go(1);
    key('u');
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
    expect(isAllowedFrame(`${own}/x`, [own], `${own}/index.html`)).toBe(false);
  });
});

describe('a page opened from disk', () => {
  it('shows links at start, with no play button and no framed demo', () => {
    const env = makeEnv(markup(YT, DEMO));
    Object.defineProperty(env.win.location, 'protocol', { value: 'file:', configurable: true });
    stop = bootDeck(env, mode)!.destroy;
    expect(document.querySelector('[data-pnx-play]')).toBeNull();
    expect(document.querySelector('[data-pnx-embed]')).toBeNull();
    expect(document.querySelector('.pnx-facade')?.getAttribute('data-state')).toBe('link');
    expect(document.querySelector('[data-pnx-demo="embed"]')).toBeNull();
    Object.defineProperty(env.win.location, 'protocol', { value: 'http:', configurable: true });
  });
});

describe('the demo overlay', () => {
  it('has a link to open the page in a window and shows the address', () => {
    boot();
    go(2);
    key('u');
    const out = document.querySelector<HTMLAnchorElement>('.pnx-demo-out');
    expect(out?.getAttribute('href')).toBe(DEMO);
    expect(out?.getAttribute('target')).toBe('_blank');
    expect(out?.getAttribute('rel')).toBe('noopener noreferrer');
    expect(document.querySelector('.pnx-demo-url')?.textContent).toBe('localhost:5173/');
  });

  it('closes when the slide changes to another page of its own kind', () => {
    boot();
    go(2);
    key('u');
    expect(document.querySelector('.pnx-demo-overlay')).not.toBeNull();
    key('PageDown');
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
    expect(frames()).toHaveLength(0);
  });

  it('does not open from a state that the page found at start', () => {
    const env = makeEnv(markup(YT, DEMO));
    // A page of an earlier run left the flag set. Its snapshot arrives before the link is synced.
    const peer = createSession({
      deckId: 'media',
      id: 'old',
      limits: { total: 4, steps: [0, 0, 0, 0] },
      clock: env.clock,
      transports: selectTransports(transportDeps(env), 'media'),
    });
    peer.go({ t: 'goto', slide: 2 });
    peer.demo(true);
    stop = bootDeck(env, mode)!.destroy;
    expect(document.querySelector('.pnx-demo-overlay')).toBeNull();
    expect(frames()).toHaveLength(0);
  });
});
