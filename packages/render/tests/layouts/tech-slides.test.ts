import { describe, expect, it } from 'vitest';
import type { Slide } from '@pnyx/core';
import { MARK_DEFAULTS as M } from '../../src/config/defaults';
import { cardsLayout } from '../../src/layouts/cards';
import { COMMAND_CSS } from '../../src/layouts/command';
import { listLayout } from '../../src/layouts/list';
import { deckWith, fileOf, mustRender } from '../fixtures/deck';

const HOSTILE = '<script>alert(1)</script> & "q" \'s\' </pre><img src=x onerror=alert(1)>';

/** The markup of the first slide of a one-slide deck. */
function render(slide: Record<string, unknown>): string {
  const page = fileOf(
    mustRender(deckWith([{ id: 'x', notes: '', ...slide } as unknown as Slide])),
    'index.html',
  );
  const start = page.indexOf('<section class="pnx-slide');
  return page.slice(start, page.indexOf('</section>', start));
}

/** No tag or attribute from the hostile text survives, only its escaped form. */
function escaped(markup: string): void {
  expect(markup).not.toContain('<script>alert');
  expect(markup).not.toContain('<img src=x');
  expect(markup).not.toContain('</pre><img');
  expect(markup).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
}

const steps = (extra: Record<string, unknown> = {}) => ({
  type: 'steps',
  title: 'Three steps',
  steps: [
    { title: 'Scale', text: 'More pods', command: 'kubectl scale deploy/web \\\n  --replicas=5' },
    {
      title: 'Roll',
      command: 'kubectl rollout status deploy/web\nkubectl rollout undo deploy/web',
    },
    { title: 'Check' },
  ],
  caption: 'A rollout stalls safely',
  ...extra,
});

describe('steps with commands', () => {
  it('puts each command in a panel with a prompt per line and none on a continuation', () => {
    const html = render(steps());
    expect(html).toContain('data-cmd');
    expect(html.match(/<pre class="pnx-cmd">/g)).toHaveLength(2);
    expect(html.match(/class="pnx-cmd-prompt"/g)).toHaveLength(3);
    expect(html).toContain('<span class="pnx-cmd-line" data-cont>--replicas=5</span>');
    expect(html).toContain('<p class="pnx-caption"');
    expect(html).toMatch(/<span class="pnx-step-num" aria-hidden="true">1<\/span>/);
  });

  it('escapes commands and captions', () => {
    const html = render(
      steps({
        steps: [{ title: 'A', command: HOSTILE }, { title: 'B' }, { title: 'C' }],
        caption: HOSTILE.replace('</pre>', ''),
      }),
    );
    escaped(html);
  });

  it('keeps the row free of the command marker when no step has a command', () => {
    const html = render({ type: 'steps', steps: [{ title: 'A' }, { title: 'B' }, { title: 'C' }] });
    expect(html).not.toContain('data-cmd');
    expect(html).not.toContain('pnx-cmd');
  });
});

describe('cards', () => {
  const cards = (card: Record<string, unknown>, extra: Record<string, unknown> = {}) => ({
    type: 'cards',
    cards: [
      { title: 'One', text: 'First', ...card },
      { title: 'Two', text: 'Second', tone: 'bad' },
      { title: 'Three', text: 'Third', tone: 'good' },
      { title: 'Four', text: 'Fourth' },
    ],
    ...extra,
  });

  it('shows code in a panel, escaped, and places the second row explicitly', () => {
    const html = render(cards({ code: HOSTILE.replace('</pre>', '') }));
    escaped(html);
    expect(html).toContain('<pre class="pnx-card-code"><code>');
    expect(html).toContain('data-size="m"');
    expect(html.match(/data-row="2"/g)).toHaveLength(2);
  });

  it('marks a tone with a sign in the accent chip instead of a coloured tab', () => {
    const html = render(cards({}));
    expect(html.match(/class="pnx-icon-chip"/g)).toHaveLength(2);
    expect(cardsLayout.css).not.toContain('--pnx-bad');
    expect(cardsLayout.css).not.toContain('::before');
    expect(cardsLayout.css).toContain('--pnx-tone:var(--pnx-accent)');
  });

  it('numbers the cards in their chips when asked', () => {
    const html = render(cards({ icon: 'star' }, { numbered: true }));
    expect(html.match(/pnx-card-no">\d<\/span>/g)).toHaveLength(4);
  });

  it('draws titles in the ink colour, never weaker than the body', () => {
    expect(cardsLayout.css).toMatch(/\.pnx-card-title\{[^}]*color:var\(--pnx-ink\)/);
  });
});

describe('list slide', () => {
  const list = (count: number, item: Record<string, unknown> = {}) => ({
    type: 'list',
    title: 'Points',
    items: Array.from({ length: count }, (_, i) => ({ text: `Point ${i + 1}`, ...item })),
  });

  it('sets up to five items in one column and more in two', () => {
    expect(render(list(5))).toMatch(/data-cols="1"\s+data-rows="5"/);
    const two = render(list(7));
    expect(two).toMatch(/data-cols="2"\s+data-rows="4"/);
    expect(two.match(/data-first/g)).toHaveLength(1);
  });

  it('escapes item texts and descriptions', () => {
    const html = render(list(3, { description: HOSTILE.replace('</pre>', '') }));
    escaped(html);
    expect(html.match(/class="pnx-list-bar"/g)).toHaveLength(3);
  });

  it('marks tones with a sign and an icon from the registry, and drops an unknown icon name', () => {
    const html = render({
      type: 'list',
      items: [
        { text: 'Good', tone: 'good' },
        { text: 'Bad', tone: 'bad' },
        { text: 'Missing icon', icon: 'no-such-icon-name' },
      ],
    });
    expect(html.match(/class="pnx-icon-chip"/g)).toHaveLength(2);
    expect(html).not.toContain('no-such-icon-name');
    expect(listLayout.css).not.toContain('--pnx-bad');
  });
});

describe('demo', () => {
  it('shows the command calmly and keeps the opener a small link', () => {
    const html = render({
      type: 'demo',
      title: 'Scale live',
      url: 'https://example.org',
      command: 'kubectl get pods -w',
    });
    expect(html).toContain('pnx-demo-stage');
    expect(html).toContain('<pre class="pnx-cmd">');
    expect(html).toContain('class="pnx-demo-open"');
    expect(html).toContain('pnx-demo-dot');
  });

  it('escapes the command', () => {
    escaped(render({ type: 'demo', app: 'Terminal', command: HOSTILE.slice(0, 40) }));
  });
});

describe('shared command panel and mark', () => {
  it('styles the command panel from tokens only', () => {
    expect(COMMAND_CSS).not.toMatch(/#[0-9a-f]{3,8}\b/i);
    expect(COMMAND_CSS).toContain('user-select:none');
  });

  it('draws the mark beside the word, in the muted colour and no taller than a line of body text', () => {
    const html = fileOf(
      mustRender(deckWith([{ type: 'statement', id: 'a', notes: '', text: 'Hi' } as never])),
      'index.html',
    );
    const mark = /<div class="pnx-watermark"[\s\S]*?<\/div>/.exec(html)?.[0] ?? '';
    expect(mark).toContain('flex-direction:row!important');
    expect(mark).toContain('color:var(--pnx-muted)!important');
    expect(M.logoHeight).toBeLessThanOrEqual(40);
  });
});
