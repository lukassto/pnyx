import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { expandComponentTags } from '../../src/layout-lang/components';
import { renderTemplate } from '../../src/layout-lang/eval';
import type { TemplateHost } from '../../src/layout-lang/types';

const host: TemplateHost = {
  md: (v) => `<em>${v.replace(/</g, '&lt;')}</em>`,
  icon: (n) => (n === 'rocket' ? '<svg></svg>' : undefined),
  asset: (p) => (p === 'a.png' ? 'assets/a.png' : undefined),
  partial: (n) => (n === 'chip' ? '<b>{{label}}</b>' : n === 'loop' ? '{{> loop}}' : undefined),
};
const run = (src: string, data: Record<string, unknown> = {}) => renderTemplate(src, data, host);

describe('layout template language', () => {
  it('escapes fields and renders markdown through the host', () => {
    expect(run('<p>{{a}}</p>{{{md b}}}', { a: '<img onerror=x>', b: 'hi' }).html).toBe(
      '<p>&lt;img onerror=x&gt;</p><em>hi</em>',
    );
  });

  it('loops, conditions, else and index', () => {
    const src =
      '{{#each items}}{{@number}}:{{name}};{{else}}none{{/each}}{{#if x}}Y{{else}}N{{/if}}{{#unless x}}U{{/unless}}';
    expect(run(src, { items: [{ name: 'a' }, { name: 'b' }] }).html).toBe('1:a;2:b;NU');
    expect(run(src, { items: [], x: 'yes' }).html).toBe('noneY');
  });

  it('reads outer fields inside loops and plain list items as this', () => {
    expect(run('{{#each l}}{{t}}-{{this}} {{/each}}', { l: ['a', 'b'], t: 'k' }).html).toBe(
      'k-a k-b ',
    );
  });

  it('inserts icons and assets, and reports missing ones', () => {
    expect(run('{{icon "rocket"}}<img src="{{asset "a.png"}}">').html).toBe(
      '<svg></svg><img src="assets/a.png">',
    );
    expect(run('{{icon "nope"}}{{asset "x.png"}}').problems.map((p) => p.params.kind)).toEqual([
      'icon',
      'asset',
    ]);
  });

  it('renders components with literal and bound props', () => {
    const src = expandComponentTags(
      '<pnx-component name="chip" label="{{t}}" /><pnx-component name="chip" label="x"></pnx-component>',
    );
    expect(run(src, { t: 'T' }).html).toBe('<b>T</b><b>x</b>');
    expect(run('{{> missing}}').problems[0]?.code).toBe('E_TEMPLATE_PARTIAL');
    expect(run('{{> loop}}').problems.some((p) => p.code === 'E_TEMPLATE_PARTIAL')).toBe(true);
  });

  it.each([
    '{{{a}}}',
    '{{a b}}',
    '{{#each}}x{{/each}}',
    '{{#if a}}x',
    '{{/if}}',
    '{{a.b.}}',
    '{{ constructor() }}',
    '{{#with a}}{{/with}}',
    '{{else}}',
    '{{a | upper}}',
    '{{> "x"}}',
    '{{',
  ])('rejects %s', (src) => {
    expect(run(src).problems[0]?.code).toBe('E_TEMPLATE_SYNTAX');
  });

  it('blocks prototype access', () => {
    expect(run('{{constructor}}{{__proto__}}{{a.constructor}}', { a: {} }).html).toBe('');
  });

  it('stops at the limits', () => {
    const items = Array.from({ length: 500 }, () => 'x');
    expect(run('{{#each i}}{{this}}{{/each}}', { i: items }).problems[0]?.code).toBe(
      'E_TEMPLATE_LIMIT',
    );
    expect(
      run('{{#each i}}{{#each i}}{{this}}{{/each}}{{/each}}', { i: items.slice(0, 50) }).problems[0]
        ?.code,
    ).toBe('E_TEMPLATE_LIMIT');
    expect(run('{{#if a}}'.repeat(20) + '{{/if}}'.repeat(20)).problems[0]?.code).toBe(
      'E_TEMPLATE_LIMIT',
    );
    expect(run('x'.repeat(30000)).problems[0]?.code).toBe('E_TEMPLATE_LIMIT');
  });
});

describe('layout template properties', () => {
  const pieces = [
    '{{',
    '}}',
    '{{{',
    '}}}',
    '#each a',
    '/each',
    '#if a',
    '/if',
    'else',
    'a',
    'this',
    ' ',
    '<b>',
    'md a',
    '> chip',
    'icon "rocket"',
  ];
  const source = fc
    .array(fc.oneof(fc.constantFrom(...pieces), fc.string({ maxLength: 4 })), { maxLength: 30 })
    .map((p) => p.join(''));

  it('always terminates, and text from data never becomes markup', () => {
    fc.assert(
      fc.property(source, fc.string({ maxLength: 20 }), (src, text) => {
        const out = run(src, { a: [text, text], t: text });
        expect(out.html.length).toBeLessThanOrEqual(120_000);
      }),
      { numRuns: 400 },
    );
    fc.assert(
      fc.property(fc.string({ maxLength: 30 }), (text) => {
        const html = run('<p>{{t}}</p>', { t: `<${text}>"'` }).html;
        expect(html.slice(3, -4)).not.toMatch(/[<>"']/);
      }),
      { numRuns: 200 },
    );
  });
});
