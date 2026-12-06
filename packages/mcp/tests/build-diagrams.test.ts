import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ok } from '@pnyx/core';
import type { DiagramDrawPort } from '@pnyx/app';
import { afterEach, describe, expect, it } from 'vitest';
import { connect, data, textOf } from './helpers/client';
import type { Connected } from './helpers/client';
import { realWorkspace } from './helpers/real-services';

let session: Connected | undefined;
afterEach(async () => {
  await session?.close();
  session = undefined;
});

const DECK = `---
title: Diagram deck
lang: en
---

::: diagram
id: loop
title: The loop
source: |
  flowchart LR
    A[deck.md] --> B[index.html]
caption: One step
:::

Notes:
Say it in one sentence.
`;

// The layout gives every drawn id of a slide its own prefix, so the mark shows up renamed.
const fakeSvg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect id="dgm-fake" width="10" height="10"/></svg>';
const MARK = 'id="s-loop--dg-fake"';
const PLACEHOLDER = '<p class="pnx-diagram-missing">';

/** A workspace with a one-slide diagram deck, built through the MCP tool like an agent would. */
async function buildThroughMcp(diagrams?: DiagramDrawPort) {
  const ws = await realWorkspace(diagrams === undefined ? {} : { diagrams });
  session = await connect(ws.services);
  const call = (name: string, args: Record<string, unknown>) =>
    session?.client.callTool({ name, arguments: args }) ?? Promise.reject(new Error('no session'));
  await call('deck_new', { dir: 'talk' });
  await writeFile(join(ws.root, 'talk/deck.md'), DECK);
  const built = await call('deck_build', { deck: 'talk', noLint: true });
  expect(built.isError, textOf(built)).toBeFalsy();
  return { ws, built, html: await readFile(join(ws.root, 'talk/dist/index.html'), 'utf8') };
}

describe('deck_build and diagrams', () => {
  it('hands the diagrams of the deck to the drawing port, as pnyx build does', async () => {
    const asked: string[] = [];
    const diagrams: DiagramDrawPort = {
      draw: (requests) => {
        asked.push(...requests.map((r) => r.slide));
        return Promise.resolve(ok(new Map(requests.map((r) => [r.slide, fakeSvg]))));
      },
    };
    const { html } = await buildThroughMcp(diagrams);
    expect(asked).toEqual(['loop']);
    expect(html).toContain(MARK);
  });

  it('wires a drawing port by default, so a deck with a diagram never keeps the placeholder by mistake', async () => {
    const ws = await realWorkspace();
    expect(ws.deps.diagrams).toBeDefined();
  });

  // Needs the optional pieces. Without Mermaid or a Chromium the test stops here, like the CLI step does.
  it('draws a real Mermaid diagram when Mermaid and Chromium are installed', async (context) => {
    const probe = await (await realWorkspace()).deps.browser.probe();
    const mermaid = await import('mermaid').then(
      () => true,
      () => false,
    );
    if (!probe.playwright || !probe.chromium || !mermaid) return context.skip();
    const { html, built } = await buildThroughMcp();
    expect(html).toContain('<svg');
    expect(html).not.toContain(PLACEHOLDER);
    expect(data(built)).toMatchObject({ output: 'talk/dist' });
  });
});
