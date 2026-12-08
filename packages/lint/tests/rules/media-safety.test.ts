import { parseDeck } from '@pnyx/core';
import { renderDeck, resolveTheme } from '@pnyx/render';
import { describe, expect, it } from 'vitest';
import { cspMissing, externalUrl } from '../../src/rules/safety';
import { deck } from '../fixtures/measure';
import { STARTER_ASSETS } from '../fixtures/render';

const SOURCE = `---
title: Media
---

::: video
id: recording
youtube: a1B2c3D4ecQ
poster: images/overview.png
:::

Notes:
Say it.

---
::: demo
id: dash
url: http://localhost:5173
mode: embed
:::

Notes:
Show it.
`;

describe('the output of a deck with accepted hosts', () => {
  const parsed = parseDeck(SOURCE);
  const theme = resolveTheme('cyan-mint');
  if (!parsed.ok || !theme.ok) throw new Error('fixture');
  const out = renderDeck({
    deck: parsed.value.deck,
    theme: theme.value,
    options: { network: { accept: ['youtube', 'http://localhost:5173'] } },
    assets: STARTER_ASSETS,
  });
  if (!out.ok) throw new Error(JSON.stringify(out.error));
  const files = out.value.files
    .filter((f) => typeof f.content === 'string')
    .map((f) => ({ path: f.path, text: f.content as string }));

  it('holds the player and demo addresses, and the page is not flagged as loading from the network', () => {
    const index = files.find((f) => f.path === 'index.html')?.text ?? '';
    expect(index).toContain('data-pnx-embed="https://www.youtube-nocookie.com/embed/');
    expect(index).toContain('href="https://www.youtube.com/watch?v=');
    expect(externalUrl.check(deck([{}], { files }))).toEqual([]);
    expect(cspMissing.check(deck([{}], { files }))).toEqual([]);
  });
});
