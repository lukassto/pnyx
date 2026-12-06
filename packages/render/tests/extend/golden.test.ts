import { describe, expect, it } from 'vitest';
import { HEAD, LAYOUT_HTML, LAYOUT_YAML, deckOf, page, render } from './fixtures';

const section = (out: string, n = 0): string => {
  const parts = out.split('<section ').slice(1);
  const one = `<section ${parts[n] ?? ''}`;
  return one.slice(0, one.indexOf('</section>') + 10).replace(/></g, '>\n<');
};

const project = {
  layouts: [
    { name: 'hero', html: LAYOUT_HTML, css: '.hero-h{color:var(--pnx-accent)}', yaml: LAYOUT_YAML },
  ],
  components: { chip: '<span class="chip">{{label}}</span>' },
};

describe.each(['cyan-mint', 'warm-editorial'] as const)('extension goldens with %s', (theme) => {
  it('html slide', async () => {
    const deck = deckOf(
      `${HEAD()}::: html\ntitle: Raw\nhtml: |\n  <div class="two"><p data-anim="pop">One</p><svg viewBox="0 0 8 8"><circle cx="4" cy="4" r="3" fill="currentColor"/></svg></div>\n:::\n`,
    );
    await expect(section(page(render(deck, {}, theme)))).toMatchFileSnapshot(
      `../__golden__/extend/${theme}/html.html`,
    );
  });

  it('template layout slide', async () => {
    const deck = deckOf(
      `${HEAD()}::: custom\nlayout: hero\ndata:\n  heading: Hello\n  points:\n    - "a *b*"\n  cards:\n    - { t: One, d: x }\n:::\n`,
    );
    await expect(section(page(render(deck, { project }, theme)))).toMatchFileSnapshot(
      `../__golden__/extend/${theme}/custom.html`,
    );
  });

  it('slide with a look', async () => {
    const deck = deckOf(
      `${HEAD('strict')}::: statement\ntext: Look\nbackground: mesh\nclass: lead\ntransition: slide-left\nstyle:\n  accent: "#ff3366"\n:::\n`,
    );
    await expect(section(page(render(deck, {}, theme)))).toMatchFileSnapshot(
      `../__golden__/extend/${theme}/look.html`,
    );
  });
});

describe('background media', () => {
  it('allows media in the CSP only when a video is used', () => {
    const deck = deckOf(
      `${HEAD('strict')}::: statement\ntext: V\nbackground: video:clips/loop.mp4\n:::\n`,
    );
    const withVideo = render(deck, {
      assets: { 'clips/loop.mp4': new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]) },
    });
    expect(page(withVideo)).toContain('media-src data:');
    expect(page(withVideo)).toContain('<video class="pnx-bg-media"');
    expect(page(render(deckOf(`${HEAD('strict')}::: statement\ntext: V\n:::\n`)))).not.toContain(
      'media-src',
    );
  });

  it('inlines images used as background', () => {
    const deck = deckOf(
      `${HEAD('strict')}::: statement\ntext: I\nbackground: image:images/bg.png\n:::\n`,
    );
    expect(page(render(deck))).toContain('<img class="pnx-bg-media" src="data:image/png;base64,');
  });
});
