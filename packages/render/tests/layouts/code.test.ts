import { describe, expect, it } from 'vitest';
import type { Slide } from '@pnyx/core';
import { createShikiHighlight } from '../../src/shiki/index';
import { deckWith, fileOf, mustRender } from '../fixtures/deck';

const MANIFEST = [
  'apiVersion: apps/v1',
  'kind: Deployment',
  'metadata:',
  '  name: shop',
  'spec:',
  '  replicas: 3',
  '  selector:',
  '    matchLabels: { app: shop }',
].join('\n');

const code = (extra: Record<string, unknown>): Slide =>
  ({
    type: 'code',
    id: 'manifest',
    title: 'A manifest',
    language: 'yaml',
    code: MANIFEST,
    notes: '',
    ...extra,
  }) as unknown as Slide;

const pageOf = (slide: Slide): string => fileOf(mustRender(deckWith([slide])), 'index.html');

/** The markup of the one slide, without the stylesheet that also mentions the classes. */
const slideHtml = (page: string): string => page.slice(page.indexOf('<section'));

describe('code layout', () => {
  it('shows callouts tied to their lines, with the range in words', () => {
    const page = slideHtml(
      pageOf(
        code({
          filename: 'deployment.yaml',
          callouts: [
            { lines: '6', title: 'replicas', text: 'Desired Pod count.' },
            { lines: '2,8', title: 'kind + labels', text: 'Two lines.' },
            { lines: '3-4', title: 'metadata', text: 'A range.' },
          ],
        }),
      ),
    );
    expect(page).toContain('data-callouts="3"');
    expect(page).toContain('<span class="pnx-code-file">deployment.yaml</span>');
    expect(page).toContain('>line 6<');
    expect(page).toContain('>lines 2, 8<');
    expect(page).toContain('>lines 3 to 4<');
    const marked = [...page.matchAll(/data-n="(\d+)"\s*data-hl/g)].map((m) => Number(m[1]));
    expect(marked).toEqual([2, 3, 4, 6, 8]);
    expect(page).toContain('data-focus="1"');
  });

  it('sizes the code from its lines and leaves short code large', () => {
    expect(slideHtml(pageOf(code({})))).toContain('<pre style="font-size:30px">');
    const long = Array.from({ length: 24 }, (_, i) => `key${i}: value`).join('\n');
    const callouts = [{ lines: '1', title: 'first', text: 'The first line.' }];
    expect(slideHtml(pageOf(code({ code: long, callouts })))).toContain(
      '<pre style="font-size:22px">',
    );
  });

  it('lights a callout in the steps whose lines it shares', () => {
    const page = slideHtml(
      pageOf(
        code({
          highlight: '6|7-8|2',
          callouts: [
            { lines: '8', title: 'labels', text: 'Second step.' },
            { lines: '1', title: 'version', text: 'No step.' },
          ],
        }),
      ),
    );
    expect(page).toMatch(/class="pnx-card pnx-callout" data-g="2"/);
    expect(page).toMatch(/class="pnx-card pnx-callout"\s+data-anim/);
    expect(page).toContain('data-steps="3"');
    expect(page).not.toContain('data-hl');
  });

  it('escapes the file name and callout text and drops raw HTML', () => {
    const page = slideHtml(
      pageOf(
        code({
          filename: 'a<b>&"c".yaml',
          callouts: [{ lines: '1', title: '`<img src=x>`', text: 'Uses `<script>` safely.' }],
        }),
      ),
    );
    expect(page).toContain('a&lt;b&gt;&amp;&quot;c&quot;.yaml');
    expect(page).toContain('&lt;img src=x&gt;');
    expect(page).not.toContain('<img src=x>');
    expect(page).not.toContain('<script>');
  });

  it('drops a callout with a hostile line spec that bypassed the schema', () => {
    const page = slideHtml(
      pageOf(code({ callouts: [{ lines: '1"><script>x</script>', title: 'x', text: 'y' }] })),
    );
    expect(page).not.toContain('<script>x');
    expect(page).not.toContain('pnx-callout');
    expect(page).not.toContain('data-callouts');
  });
});

describe('code highlighting', () => {
  it('colours YAML keys as keys and leaves plain values as ink', async () => {
    const highlight = await createShikiHighlight(['yaml', 'json', 'dockerfile']);
    const [line] = highlight('replicas: 3\nname: web', 'yml') ?? [];
    const kinds = new Map((line ?? []).map((t) => [t.text.trim(), t.kind]));
    expect(kinds.get('replicas')).toBe('key');
    expect(kinds.get('3')).toBe('number');
    const second = highlight('name: web', 'yaml')?.[0] ?? [];
    expect(second.find((t) => t.text === 'web')?.kind).toBeUndefined();
    const json = highlight('{ "a": "b" }', 'json')?.[0] ?? [];
    expect(json.filter((t) => t.kind === 'key').map((t) => t.text)).toContain('a');
    expect(highlight('FROM node:22', 'docker')?.[0]?.[0]?.kind).toBe('keyword');
  });
});
