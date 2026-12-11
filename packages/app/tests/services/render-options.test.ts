import { ok } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import type { BrowserPort } from '../../src/ports';
import { shotsService } from '../../src/services/shots';
import { parseViewport, resolveViewport } from '../../src/services/viewport';
import { makeDeps, VALID_DECK } from '../../src/testing/deps';
import { fakeBrowser } from '../../src/testing/fake-browser';

const THREE = `${VALID_DECK}\n---\n\n::: statement\nid: third\ntext: A third point.\n:::\n\nNotes:\nEnd.\n`;

/** The fake browser, recording the window size of every page. */
function sizedBrowser() {
  const { port, log } = fakeBrowser();
  const sizes: unknown[] = [];
  const wrapped: BrowserPort = {
    ...port,
    launch: async () => {
      const session = await port.launch();
      if (!session.ok) return session;
      return ok({
        ...session.value,
        newPage: (size) => (sizes.push(size), session.value.newPage(size)),
      });
    },
  };
  return { port: wrapped, log, sizes };
}

describe('parseViewport', () => {
  it('reads WxH and single sides', () => {
    expect(parseViewport({ size: '1280x720' })).toEqual(ok({ width: 1280, height: 720 }));
    expect(parseViewport({ size: ' 800 X 600 ' })).toEqual(ok({ width: 800, height: 600 }));
    expect(parseViewport({ width: '1280' })).toEqual(ok({ width: 1280 }));
    expect(parseViewport({ height: '720' })).toEqual(ok({ height: 720 }));
    expect(parseViewport({})).toEqual(ok(undefined));
  });

  it.each([
    { size: '1280' },
    { size: '1280x' },
    { size: '0x720' },
    { size: '99999x720' },
    { size: '1280x720', width: '800' },
    { width: '-5' },
    { height: 'big' },
  ])('refuses %o with E_CLI_SIZE_INVALID and the allowed range', (input) => {
    const r = parseViewport(input);
    expect(!r.ok && r.error[0]?.code).toBe('E_CLI_SIZE_INVALID');
    expect(!r.ok && r.error[0]?.fix).toMatch(/1280x720.*100 to 7680/);
  });

  it('fills a missing side from the stage', () => {
    const stage = { width: 1920, height: 1080 };
    expect(resolveViewport({ width: 1280 }, stage)).toEqual({ width: 1280, height: 720 });
    expect(resolveViewport({ height: 540 }, stage)).toEqual({ width: 960, height: 540 });
    expect(resolveViewport(undefined, stage)).toEqual(stage);
  });
});

describe('shotsService slide choice and window size', () => {
  const base = { deck: 'deck.md', output: 'dist', contactSheet: false, dir: 's' };

  it('renders the slides of a range at the requested size', async () => {
    const { port, sizes } = sizedBrowser();
    const { deps } = makeDeps({ 'deck.md': THREE }, { browser: port });
    const r = await shotsService(deps, {
      ...base,
      slides: '1,3',
      viewport: { width: 1280, height: 720 },
    });
    expect(r.ok && r.value.files.map((f) => f.path)).toEqual([
      's/01-opening.png',
      's/03-third.png',
    ]);
    expect(sizes).toEqual([{ width: 1280, height: 720 }]);
  });

  it('renders a list of ids only, and refuses a range beyond the deck', async () => {
    const { port } = sizedBrowser();
    const { deps } = makeDeps({ 'deck.md': THREE }, { browser: port });
    const ids = await shotsService(deps, { ...base, ids: ['third', 'point'] });
    expect(ids.ok && ids.value.files.map((f) => f.path)).toEqual([
      's/02-point.png',
      's/03-third.png',
    ]);
    const beyond = await shotsService(deps, { ...base, slides: '2-9' });
    expect(!beyond.ok && beyond.error[0]?.code).toBe('E_CLI_RANGE_INVALID');
  });
});
