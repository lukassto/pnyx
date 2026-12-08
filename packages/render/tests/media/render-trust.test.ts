import { describe, expect, it } from 'vitest';
import type { Slide } from '@pnyx/core';
import { renderDeck } from '../../src/output/render';
import type { RenderOptions } from '../../src/types';
import { STARTER, STARTER_ASSETS, deckWith, fileOf, mustRender, mustTheme } from '../fixtures/deck';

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
const embed = slide({ type: 'demo', id: 'dash', url: 'http://localhost:5173', mode: 'embed' });
const accept = (...hosts: string[]): RenderOptions => ({ network: { accept: hosts } });
const csp = (page: string): string =>
  (/Content-Security-Policy" content="([^"]*)"/.exec(page)?.[1] ?? '').replaceAll('&#39;', "'");
const render = (slides: Slide[], options: RenderOptions = {}) =>
  mustRender(deckWith(slides), 'cyan-mint', options);

describe('where the accepted hosts came from', () => {
  it('names the source in the notice', () => {
    const out = render([youtube], {
      network: { accept: ['youtube'], sources: { youtube: 'the flag --accept-network' } },
    });
    const note = out.warnings.find((w) => w.code === 'E_TRUST_NET_ACCEPTED');
    expect(note?.message).toContain('(from the flag --accept-network)');
  });
});

describe('a deck that runs its own scripts', () => {
  const custom = { ...STARTER.meta, trust: 'custom' as const };
  it('never gets a frame: accepted hosts are ignored and the slides are links', () => {
    const result = renderDeck({
      deck: { meta: custom, slides: [youtube, embed] },
      theme: mustTheme('cyan-mint'),
      options: accept('youtube', 'http://localhost:5173'),
      assets: STARTER_ASSETS,
    });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const page = fileOf(result.value, 'index.html');
    expect(csp(page)).not.toContain('frame-src');
    expect(page).not.toContain('data-pnx-embed');
    expect(page).not.toContain('name="referrer"');
    const codes = result.value.warnings.map((w) => w.code);
    expect(codes).toContain('E_TRUST_NET_CUSTOM_REFUSED');
    expect(codes).not.toContain('E_TRUST_NET_ACCEPTED');
    expect(result.value.network.accepted).toEqual([]);
  });
});

describe('links of a player card', () => {
  it('open in a new window so the deck never navigates away', () => {
    const page = fileOf(render([youtube]), 'index.html');
    expect(page).toMatch(
      /class="pnx-facade-link" href="[^"]*" target="_blank" rel="noopener noreferrer"/,
    );
    const armed = fileOf(render([youtube], accept('youtube')), 'index.html');
    expect(armed).toMatch(
      /class="pnx-facade-link" href="[^"]*" target="_blank" rel="noopener noreferrer"/,
    );
  });
});

describe('titles and labels of frames', () => {
  it('are plain text, not inline markup', () => {
    const page = fileOf(
      render(
        [
          slide({
            type: 'demo',
            id: 'd',
            title: 'The **bold** [link](https://example.org) demo',
            url: 'http://localhost:5173',
            mode: 'embed',
          }),
        ],
        accept('http://localhost:5173'),
      ),
      'index.html',
    );
    expect(page).toContain('data-pnx-embed-title="The bold link demo"');
  });
});
