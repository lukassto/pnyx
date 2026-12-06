import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { validateSlide } from '../../src/validate/slide';
import { parseInline } from '../../src/text/inline';
import { checkDiagramSource } from '../../src/diagram/source';
import { parseHighlightSpec } from '../../src/text/highlight-spec';
import { VALID_SLIDES, clone } from '../fixtures/slides';

const codes = (raw: unknown): string[] => {
  const result = validateSlide(raw, 1);
  return result.ok ? [] : result.error.map((i) => i.code);
};
const chart = (patch: Record<string, unknown>): Record<string, unknown> => ({
  ...clone(VALID_SLIDES.chart),
  ...patch,
});
const code = (patch: Record<string, unknown>): Record<string, unknown> => ({
  type: 'code',
  language: 'ts',
  code: 'a\nb\nc\nd\ne',
  ...patch,
});

describe('chart slide', () => {
  it('accepts numbers and numeric strings, labels as numbers', () => {
    expect(
      codes(
        chart({
          labels: [2023, 2024, '2025'],
          series: [{ values: [1, '2.5', 3] }],
          highlight: undefined,
        }),
      ),
    ).toEqual([]);
  });
  it('requires one value per label', () => {
    expect(codes(chart({ series: [{ values: [1, 2] }] }))).toEqual(['E_SCHEMA_CHART_POINTS']);
  });
  it('refuses text and negative bars', () => {
    expect(codes(chart({ series: [{ values: [1, 'many', 3, 4] }] }))).toEqual([
      'E_SCHEMA_CHART_VALUE',
    ]);
    expect(codes(chart({ series: [{ values: [1, -2, 3, 4] }] }))).toEqual(['E_SCHEMA_CHART_VALUE']);
    expect(
      codes(chart({ kind: 'line', series: [{ values: [1, -2, 3, 4] }], highlight: undefined })),
    ).toEqual([]);
  });
  it('names series of a multi series chart and rejects donuts with several', () => {
    const two = [{ values: [1, 2, 3, 4] }, { name: 'B', values: [1, 2, 3, 4] }];
    expect(codes(chart({ kind: 'line', series: two, highlight: undefined }))).toEqual([
      'E_SCHEMA_CHART_SHAPE',
    ]);
    expect(
      codes(
        chart({
          kind: 'donut',
          series: two.map((s) => ({ ...s, name: 'x' })),
          highlight: undefined,
        }),
      ),
    ).toEqual(['E_SCHEMA_CHART_SHAPE']);
  });
  it('limits points, series and bars', () => {
    const labels = Array.from({ length: 13 }, (_, i) => `L${i}`);
    expect(
      codes(chart({ labels, series: [{ values: labels.map(() => 1) }], highlight: undefined })),
    ).toContain('E_SCHEMA_TOO_MANY_ITEMS');
    const series = Array.from({ length: 6 }, (_, i) => ({ name: `S${i}`, values: [1, 2, 3, 4] }));
    expect(codes(chart({ kind: 'line', series, highlight: undefined }))).toContain(
      'E_SCHEMA_TOO_MANY_ITEMS',
    );
  });
  it('accepts numeric series names and highlights them when quoted', () => {
    const series = [
      { name: 2024, values: [1, 2, 3, 4] },
      { name: 2025, values: [2, 3, 4, 5] },
    ];
    expect(codes(chart({ kind: 'line', series, highlight: '2025' }))).toEqual([]);
    expect(codes(chart({ kind: 'line', series, highlight: 2025 }))).not.toEqual([]);
  });
  it('checks the highlight against labels and series', () => {
    expect(codes(chart({ highlight: 9 }))).toEqual(['E_SCHEMA_CHART_HIGHLIGHT']);
    expect(codes(chart({ highlight: 'Q2' }))).toEqual([]);
    expect(codes(chart({ highlight: 'nope' }))).toEqual(['E_SCHEMA_CHART_HIGHLIGHT']);
    expect(codes(chart({ highlight: true }))).toEqual(['E_SCHEMA_INVALID_FORMAT']);
  });
});

describe('diagram slide', () => {
  const diagram = (source: string): Record<string, unknown> => ({ type: 'diagram', source });
  it('accepts every allowed kind', () => {
    for (const head of [
      'flowchart TD',
      'sequenceDiagram',
      'stateDiagram-v2',
      'erDiagram',
      'classDiagram',
      'gantt',
      'journey',
      'pie',
      'quadrantChart',
      'timeline',
      'mindmap',
    ])
      expect(codes(diagram(`${head}\n  A --> B`))).toEqual([]);
  });
  it('refuses other kinds, directives, clicks and styles', () => {
    expect(codes(diagram('gitGraph\n commit'))).toEqual(['E_SCHEMA_DIAGRAM_KIND']);
    expect(codes(diagram('%%{init: {"theme":"dark"}}%%\nflowchart TD\n A-->B'))).toContain(
      'E_SCHEMA_DIAGRAM_FORBIDDEN',
    );
    expect(codes(diagram('flowchart TD\n A-->B\n click A callback'))).toEqual([
      'E_SCHEMA_DIAGRAM_FORBIDDEN',
    ]);
    expect(codes(diagram('flowchart TD\n A-->B\n style A fill:#f00'))).toEqual([
      'E_SCHEMA_DIAGRAM_FORBIDDEN',
    ]);
    expect(codes(diagram('flowchart TD\n A["<img src=x onerror=1>"]'))).toContain(
      'E_SCHEMA_DIAGRAM_FORBIDDEN',
    );
  });
  it('limits size and estimated nodes', () => {
    expect(codes(diagram(`flowchart TD\n${'A-->B\n'.repeat(400)}`))).toContain(
      'E_SCHEMA_TEXT_TOO_LONG',
    );
    const many = Array.from({ length: 45 }, (_, i) => `  N${i} --> N${i + 1}`).join('\n');
    expect(codes(diagram(`flowchart TD\n${many}`))).toEqual(['E_SCHEMA_DIAGRAM_TOO_BIG']);
    expect(checkDiagramSource('flowchart LR\n A-->B-->C').nodes).toBe(3);
  });
});

describe('code highlight steps', () => {
  it('parses steps, parts and ranges', () => {
    expect(parseHighlightSpec('1-3|5|7-9')).toEqual({
      ok: true,
      groups: [[[1, 3]], [[5, 5]], [[7, 9]]],
    });
    expect(parseHighlightSpec('1,3|2')).toMatchObject({ ok: true });
    for (const bad of ['', '3-1', '0', 'a', '1||2', '1-', '1|2|3|4|5|6|7|8|9'])
      expect(parseHighlightSpec(bad).ok).toBe(false);
  });
  it('validates a spec against the code', () => {
    expect(codes(code({ highlight: '1-2|4' }))).toEqual([]);
    expect(codes(code({ highlight: '1-2|9' }))).toEqual(['E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE']);
    expect(codes(code({ highlight: '1-x' }))).toEqual(['E_SCHEMA_HIGHLIGHT_SPEC']);
    expect(codes(code({ highlight: [1, 2] }))).toEqual([]);
    expect(codes(code({ highlight: [9] }))).toEqual(['E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE']);
  });
});

describe('per-slide language and frames', () => {
  it('validates the language tag', () => {
    for (const lang of ['de', 'ru-RU', 'zh-Hant-TW', 'en-GB'])
      expect(codes({ ...clone(VALID_SLIDES.statement), lang })).toEqual([]);
    expect(codes({ ...clone(VALID_SLIDES.statement), lang: 'German' })).toEqual([
      'E_SCHEMA_LANG_INVALID',
    ]);
  });
  it('accepts frame and effect on image slides and images', () => {
    const image = clone(VALID_SLIDES.image) as { images: Record<string, unknown>[] };
    image.images[0] = { ...image.images[0], frame: 'device' };
    expect(codes({ ...image, frame: 'browser', effect: 'duotone' })).toEqual([]);
    expect(codes({ ...image, frame: 'fancy' })).toEqual(['E_SCHEMA_INVALID_VALUE']);
  });
});

describe('inline icons', () => {
  it('parses both spellings into icon nodes', () => {
    expect(parseInline('Go :icon{lucide:rocket} now :icon{star}').nodes).toEqual([
      { t: 'text', v: 'Go ' },
      { t: 'icon', pack: 'lucide', name: 'rocket' },
      { t: 'text', v: ' now ' },
      { t: 'icon', name: 'star' },
    ]);
  });
  it('reports a malformed icon and keeps it as text', () => {
    const r = parseInline(':icon{<b>}');
    expect(r.nodes).toEqual([{ t: 'text', v: ':icon{<b>}' }]);
    expect(r.problems[0]?.code).toBe('E_SCHEMA_ICON_INVALID');
  });
  it('never produces anything but allowed node types for arbitrary text', () => {
    fc.assert(
      fc.property(fc.string({ unit: 'binary' }), (text) => {
        const walk = (nodes: ReturnType<typeof parseInline>['nodes']): boolean =>
          nodes.every((n) =>
            n.t === 'icon'
              ? /^[a-z][a-z0-9-]*$/.test(n.name) &&
                (n.pack === undefined || /^[a-z][a-z0-9-]*$/.test(n.pack))
              : 'c' in n
                ? walk(n.c)
                : true,
          );
        return walk(parseInline(`:icon{${text}} ${text}`).nodes);
      }),
    );
  });
});
