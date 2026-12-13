import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { parseDeck } from '@pnyx/core';
import type { Deck, Slide } from '@pnyx/core';
import { renderDeck } from '../../src/output/render';
import { diagramKey, diagramRequests } from '../../src/diagram/request';
import { deckWith, fileOf, mustTheme, png } from '../fixtures/deck';

function slides(body: string): Slide[] {
  const parsed = parseDeck(`---\nschemaVersion: 1\ntitle: T\nlang: en\n---\n\n${body}`);
  if (!parsed.ok) throw new Error(JSON.stringify(parsed.error));
  return parsed.value.deck.slides;
}
const page = (deck: Deck, assets = {}, extra = {}): string => {
  const result = renderDeck({ deck, theme: mustTheme('cyan-mint'), assets, ...extra });
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return fileOf(result.value, 'index.html');
};
const chart = (kind: string, extra = ''): Slide[] =>
  slides(
    `::: chart\nid: c\nkind: ${kind}\nlabels: [A, B, C]\nseries:\n  - name: One\n    values: [3, 5, 4]\n${extra}:::\n`,
  );

describe('inline icons', () => {
  const card = (title: string): Deck =>
    deckWith(
      slides(
        `::: cards\nid: c\ncards:\n  - title: "${title}"\n    text: Body one.\n  - title: Two\n    text: Body two.\n:::\n`,
      ),
    );
  it('draws registry icons, with or without the pack', () => {
    const html = page(card(':icon{lucide:rocket} Go :icon{shield}'));
    expect(html.match(/class="pnx-inline-icon"/g)?.length).toBe(2);
    expect(html).not.toContain(':icon');
  });
  it('fails with close names for an unknown icon', () => {
    const result = renderDeck({ deck: card(':icon{rockt}'), theme: mustTheme('cyan-mint') });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error[0]?.code).toBe('E_RENDER_ICON_UNKNOWN');
      expect(result.error[0]?.message).toContain('"rocket"');
    }
  });
  it('never turns arbitrary text into markup', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 30 }), (text) => {
        const safe = text.replace(/["\\\n\r\t]/g, '');
        let deck: Deck;
        try {
          deck = card(`:icon{${safe}} ${safe}`);
        } catch {
          return true;
        }
        const result = renderDeck({ deck, theme: mustTheme('cyan-mint') });
        if (!result.ok) return true;
        const html = fileOf(result.value, 'index.html');
        return !/<script|onerror=/i.test(html.replace(/<script[^>]*>[\s\S]*?<\/script>/g, ''));
      }),
      { numRuns: 60 },
    );
  });
});

describe('slide language and frames', () => {
  it('sets lang on a slide that differs from the deck', () => {
    const html = page(
      deckWith(
        slides(
          '::: statement\nid: s\nlang: de\ntext: Hallo.\n:::\n\n---\n\n::: statement\nid: t\nlang: en\ntext: Hi.\n:::\n',
        ),
      ),
    );
    expect(html).toContain('id="s-s" data-index="0" data-type="statement" lang="de"');
    expect(html).not.toContain('id="s-t" data-index="1" data-type="statement" lang=');
  });
  it('writes frame and effect, with per-image overrides', () => {
    const html = page(
      deckWith(
        slides(
          '::: image\nid: i\nframe: browser\neffect: duotone\nimages:\n  - src: images/overview.png\n    alt: A\n    frame: device\n:::\n',
        ),
      ),
      { 'images/overview.png': png() },
    );
    expect(html).toContain('data-frame="device" data-effect="duotone"');
    expect(html).toContain('class="pnx-duo"');
  });
});

describe('code steps', () => {
  const code = deckWith(
    slides(
      '::: code\nid: k\nlanguage: ts\ncode: |\n  a;\n  b;\n  c;\n  d;\nhighlight: 1-2|3|4\n:::\n',
    ),
  );
  it('marks lines with their steps and counts the build steps', () => {
    const html = page(code);
    expect(html).toContain('data-n="1"  data-g="1"');
    expect(html).toContain('data-g="2"');
    expect(html.match(/class="pnx-hl-mark" data-build="\d"/g)).toHaveLength(2);
    expect(html).toContain('"steps":2');
    expect(html).toContain('data-steps="3"');
  });
  it('keeps the line list working', () => {
    const html = page(
      deckWith(slides('::: code\nid: k\nlanguage: ts\ncode: |\n  a;\n  b;\nhighlight: [2]\n:::\n')),
    );
    expect(html).toContain('data-hl="1"');
    expect(html).not.toContain('data-steps');
  });
});

describe('chart slides', () => {
  it.each(['bar', 'line', 'donut'])('%s: draws SVG with a title and a text summary', (kind) => {
    const html = page(deckWith(chart(kind)));
    expect(html).toContain('class="pnx-chart-svg"');
    expect(html).toMatch(/<desc id="s-c--d">[^<]*A: 3[^<]*B: 5/);
    expect(html).toContain('role="img"');
  });
  it('is deterministic and uses no random ids', () => {
    const deck = deckWith(chart('line'));
    expect(page(deck)).toBe(page(deck));
  });
  it('uses direct labels and no legend, and highlights with the accent', () => {
    const html = page(deckWith(chart('bar', 'highlight: 2\n')));
    expect(html.match(/data-c="hl"/g)?.length).toBeGreaterThan(0);
    expect(html).toContain('data-c="mute"');
    expect(html).not.toMatch(/legend/i);
  });
  it('escapes hostile labels', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('<script>x</script>', '"><img src=x onerror=1>', '&amp;<b>'),
        (label) => {
          const [slide] = chart('bar');
          const hostile = { ...slide, labels: [label, 'B', 'C'] } as unknown as Slide;
          const html = page(deckWith([hostile]));
          return (
            !html.includes(label) ||
            !/<(script|img)\b/.test(html.split('<svg class="pnx-chart-svg"')[1] ?? '')
          );
        },
      ),
    );
  });
});

describe('diagram slides', () => {
  // A sequence diagram is outside the flowchart subset that pnyx draws itself, so it needs the port.
  const diagram = deckWith(
    slides('::: diagram\nid: d\ntitle: Flow\nsource: |\n  sequenceDiagram\n    A->>B: hi\n:::\n'),
  );
  const flow = deckWith(
    slides('::: diagram\nid: f\ntitle: Flow\nsource: |\n  flowchart LR\n    A --> B\n:::\n'),
  );
  it('draws a flowchart itself, without a port or a request', () => {
    const result = renderDeck({ deck: flow, theme: mustTheme('cyan-mint') });
    expect(result.ok && result.value.warnings).toEqual([]);
    const html = result.ok ? fileOf(result.value, 'index.html') : '';
    expect(html).toContain('class="pnx-diagram-svg"');
    expect(html).toContain('class="fl-node"');
    expect(diagramRequests(flow, mustTheme('cyan-mint'))).toEqual([]);
  });
  const svg =
    '<svg viewBox="0 0 400 200" width="100%"><defs><marker id="dgm_m"><path d="M0 0L5 5"/></marker></defs><style>x{}</style><g><path d="M0 0L9 9" marker-end="url(#dgm_m)" stroke="rgb(1, 2, 3)"/><text x="1" y="2" fill="rgb(1, 2, 3)" font-size="28px">Hi</text></g><foreignObject><div>no</div></foreignObject></svg>';
  it('shows a placeholder and a warning without a renderer', () => {
    const result = renderDeck({ deck: diagram, theme: mustTheme('cyan-mint') });
    expect(result.ok && result.value.warnings.map((w) => w.code)).toContain(
      'E_RENDER_DIAGRAM_NO_RENDERER',
    );
    expect(result.ok && fileOf(result.value, 'index.html')).toContain('pnx-diagram-missing');
  });
  it('asks the port with tokens, source and size, and sanitizes what comes back', () => {
    let seen: unknown;
    const html = page(diagram, {}, { diagrams: (request: unknown) => ((seen = request), svg) });
    expect(seen).toMatchObject({ slide: 'd', kind: 'sequenceDiagram', size: { w: 1728 } });
    expect(html).toContain('class="pnx-diagram-svg"');
    expect(html).not.toMatch(/foreignObject|<style>x/);
    expect(html).toContain('marker-end="url(#s-d--dg_m)"');
    expect(html).toContain('id="s-d--dg_m"');
  });
  it('takes a precomputed picture from the assets', () => {
    const html = page(diagram, { 'diagrams/d.svg': new TextEncoder().encode(svg) });
    expect(html).toContain('class="pnx-diagram-svg"');
  });
  it('refuses a picture that is not one svg', () => {
    const result = renderDeck({
      deck: diagram,
      theme: mustTheme('cyan-mint'),
      diagrams: () => '<div>hi</div>',
    });
    expect(result.ok).toBe(false);
    expect(!result.ok && result.error[0]?.code).toBe('E_RENDER_DIAGRAM_UNSAFE');
  });
  it('lists requests and keys that change with theme and source', () => {
    const [a] = diagramRequests(diagram, mustTheme('cyan-mint'));
    const [b] = diagramRequests(diagram, mustTheme('clean-light'));
    if (a === undefined || b === undefined) throw new Error('requests');
    expect(diagramKey(a, 'v1')).not.toBe(diagramKey(b, 'v1'));
    expect(diagramKey(a, 'v1')).toBe(diagramKey(a, 'v1'));
    expect(diagramKey(a, 'v1')).not.toBe(diagramKey(a, 'v2'));
  });
});
