import { describe, expect, it } from 'vitest';
import { formatSlideNumber, layerShowsOn } from '../../src/schema/design';
import { describeSlideTypes } from '../../src/schema/describe';
import { DeckMetaSchema } from '../../src/schema/meta';
import { highlightedColumns } from '../../src/schema/slides-b';
import { slideFiles } from '../../src/media/files';
import type { Slide } from '../../src/schema/slide';
import { flowWarnings } from '../../src/validate/flow-warnings';
import { validateSlide } from '../../src/validate/slide';
import { validateTheme } from '../../src/validate/files';
import { VALID_SLIDES, clone } from '../fixtures/slides';

const codes = (raw: unknown): string[] => {
  const r = validateSlide(raw, 1);
  return r.ok ? [] : r.error.map((i) => i.code);
};
/** Warning codes of a slide that passed the schema, from the flow checks. */
const warnings = (raw: unknown): string[] => {
  const r = validateSlide(raw, 1);
  return r.ok ? flowWarnings(r.value as Slide, 1).map((i) => i.code) : ['invalid'];
};
const words = (n: number): string => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
const statement = (extra: object) => ({ ...clone(VALID_SLIDES.statement), ...extra });
const steps = (count: number, extra: object = {}, text = 'Short text') => ({
  type: 'steps',
  steps: Array.from({ length: count }, (_, i) => ({ title: `Step ${i + 1}`, text })),
  ...extra,
});

describe('layers', () => {
  it('accepts a placed, faded picture and the word none', () => {
    const layer = {
      image: 'assets/figure.svg',
      position: 'bottom-right',
      size: 80,
      opacity: 0.3,
      fade: 'left',
      blur: 4,
      scrim: 0.2,
      on: ['title', 'closing'],
    };
    expect(codes(statement({ layers: [layer] }))).toEqual([]);
    expect(codes(statement({ layers: 'none' }))).toEqual([]);
    expect(codes(statement({ layers: [{ image: 'a.png', on: 'content' }] }))).toEqual([]);
  });

  it('refuses paths that leave the deck folder or are no picture', () => {
    for (const image of ['../secret.png', '/etc/passwd.png', 'https://example.org/a.png'])
      expect(codes(statement({ layers: [{ image }] }))).toContain('E_SCHEMA_UNSAFE_PATH');
    expect(codes(statement({ layers: [{ image: 'notes.txt' }] }))).toEqual([
      'E_SCHEMA_LAYER_IMAGE',
    ]);
    expect(codes(statement({ layers: [{ image: 'a.svg" onload="x' }] }))).not.toEqual([]);
  });

  it('clamps every number and closes every name', () => {
    const bad = [
      { size: 100000 },
      { size: 1 },
      { opacity: 5 },
      { opacity: -1 },
      { blur: 1000 },
      { scrim: 1 },
      { position: 'anywhere' },
      { fade: 'diagonal' },
    ];
    for (const extra of bad)
      expect(codes(statement({ layers: [{ image: 'a.png', ...extra }] })).length).toBeGreaterThan(
        0,
      );
  });

  it('allows three layers, names unknown slide types and keeps the list short', () => {
    const one = { image: 'a.png' };
    expect(codes(statement({ layers: [one, one, one] }))).toEqual([]);
    expect(codes(statement({ layers: [one, one, one, one] }))).toEqual(['E_SCHEMA_TOO_MANY_ITEMS']);
    expect(codes(statement({ layers: [{ image: 'a.png', on: ['no-such-type'] }] }))).toEqual([
      'E_SCHEMA_LAYER_TYPE',
    ]);
  });

  it('decides where a layer shows', () => {
    expect(layerShowsOn(undefined, 'title')).toBe(true);
    expect(layerShowsOn('content', 'cards')).toBe(true);
    expect(layerShowsOn('content', 'title')).toBe(false);
    expect(layerShowsOn('content', 'closing')).toBe(false);
    expect(layerShowsOn(['title', 'section'], 'section')).toBe(true);
    expect(layerShowsOn('title', 'cards')).toBe(false);
  });

  it('lists layer pictures and background images as files of the slide', () => {
    const slide = statement({ background: 'image:img/bg.png', layers: [{ image: 'a.svg' }] });
    const checked = validateSlide(slide, 1);
    expect(checked.ok).toBe(true);
    if (checked.ok)
      expect(slideFiles(checked.value as Slide).images).toEqual(['img/bg.png', 'a.svg']);
  });
});

describe('slide number and progress', () => {
  const meta = (brand: object) =>
    DeckMetaSchema.safeParse({ schemaVersion: 1, title: 'T', brand }).success;

  it('accepts true, false, the tokens and plain text', () => {
    for (const slideNumber of [true, false, '{n} / {total}', 'Slide {nn} of {total}', '{n}'])
      expect(meta({ slideNumber }), String(slideNumber)).toBe(true);
    expect(meta({ progress: 'bar' })).toBe(true);
  });

  it('refuses markup, unknown tokens, a format without a number and long text', () => {
    for (const slideNumber of [
      '<script>{n}</script>',
      '{n} {x}',
      '{total}',
      '{n}{',
      '{n} `code`',
      '{n}‮',
      `{n} ${'x'.repeat(30)}`,
      '',
    ])
      expect(meta({ slideNumber }), slideNumber).toBe(false);
    expect(meta({ progress: 'dots' })).toBe(false);
  });

  it('fills the tokens', () => {
    expect(formatSlideNumber('{n} / {total}', 3, 15)).toBe('3 / 15');
    expect(formatSlideNumber('{nn}/{total}', 3, 15)).toBe('03/15');
    expect(formatSlideNumber('{n}{n}', 12, 15)).toBe('1212');
  });
});

describe('flows of steps', () => {
  it('takes the flow fields with their defaults left out', () => {
    expect(codes(steps(4, { flow: 'cycle', arrows: 'curve', animate: 'travel' }))).toEqual([]);
    expect(
      codes(steps(4, { animate: 'pulse', drive: 'auto', interval: 1800, repeat: 'loop' })),
    ).toEqual([]);
    expect(codes(steps(3, { animate: 'sequence' }))).toEqual([]);
  });

  it('refuses a ring of six and warns about long ring texts', () => {
    expect(codes(steps(6, { flow: 'cycle' }))).toEqual(['E_SCHEMA_TOO_MANY_ITEMS']);
    expect(codes(steps(4, { flow: 'cycle' }, words(11)))).toEqual([]);
    expect(warnings(steps(4, { flow: 'cycle' }, words(10)))).toEqual([]);
    expect(warnings(steps(4, { flow: 'cycle' }, words(11)))).toEqual(
      Array(4).fill('E_SCHEMA_STEPS_CYCLE_WORDS'),
    );
    expect(warnings(steps(4, {}, words(11)))).toEqual([]);
  });

  it('warns about drive fields that change nothing and refuses two drivers', () => {
    expect(warnings(steps(3, { drive: 'click' }))).toEqual(['E_SCHEMA_STEPS_DRIVE']);
    expect(warnings(steps(3, { animate: 'pulse', interval: 2000 }))).toEqual([
      'E_SCHEMA_STEPS_DRIVE',
    ]);
    expect(warnings(steps(3, { animate: 'pulse', drive: 'auto', interval: 2000 }))).toEqual([]);
    expect(codes(steps(3, { animate: 'pulse', drive: 'auto', build: 'items' }))).toEqual([
      'E_SCHEMA_STEPS_TWO_DRIVERS',
    ]);
    expect(codes(steps(3, { animate: 'pulse', drive: 'auto', interval: 100 }))).toEqual([
      'E_SCHEMA_OUT_OF_RANGE',
    ]);
    expect(codes(steps(3, { flow: 'spiral' }))).toEqual(['E_SCHEMA_INVALID_VALUE']);
  });

  it('shows the conditional word limits in the field lines', () => {
    const fields = describeSlideTypes();
    const shape = (type: string, name: string) =>
      fields.find((t) => t.type === type)?.fields.find((f) => f.name === name)?.shape;
    expect(shape('steps', 'steps')).toContain('max 10 words with flow: cycle (a warning)');
    expect(shape('cards', 'cards')).toContain('max 8 words with 4 or more cards');
  });
});

describe('table highlight', () => {
  const table = (highlight: unknown) => ({
    ...clone(VALID_SLIDES.table),
    columns: ['A', 'B', 'C'],
    rows: [['1', '2', '3']],
    highlight,
  });

  it('takes one column or a list of two that exist', () => {
    expect(codes(table(2))).toEqual([]);
    expect(codes(table([2, 3]))).toEqual([]);
    expect(codes(table([2, 4]))).toEqual(['E_SCHEMA_TABLE_HIGHLIGHT_RANGE']);
    expect(codes(table([1, 2, 3]))).toEqual(['E_SCHEMA_TOO_MANY_ITEMS']);
    expect(highlightedColumns(undefined)).toEqual([]);
    expect(highlightedColumns(2)).toEqual([2]);
    expect(highlightedColumns([1, 3])).toEqual([1, 3]);
  });
});

describe('theme design fields', () => {
  const base = {
    name: 'mine',
    mode: 'dark',
    colors: Object.fromEntries(
      [
        'bg',
        'bgAlt',
        'surface',
        'ink',
        'muted',
        'dim',
        'accent',
        'accentAlt',
        'good',
        'bad',
        'line',
      ].map((k) => [k, '#0a1122']),
    ),
    fonts: {
      body: { family: 'Inter', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
      heading: { family: 'Inter', fallback: 'sans-serif', cyrillicFallback: 'Manrope' },
      mono: { family: 'JetBrains Mono', fallback: 'monospace', cyrillicFallback: 'JetBrains Mono' },
    },
    scale: { title: 1, body: 1 },
    radius: { card: '1rem' },
  };
  const ok = (extra: object) => validateTheme({ ...base, ...extra }).ok;

  it('accepts layers, motion and the number fields', () => {
    expect(
      ok({
        layers: [{ image: 'assets/a.svg', on: 'content' }],
        motion: { transition: 'rise', enter: 'blur-in', stagger: 120, duration: 600 },
        brand: { slideNumber: true, slideNumberPosition: 'bottom-left', progress: 'bar' },
      }),
    ).toBe(true);
  });

  it('refuses values outside the ranges and names outside the lists', () => {
    expect(ok({ motion: { stagger: 1000 } })).toBe(false);
    expect(ok({ motion: { duration: 10 } })).toBe(false);
    expect(ok({ motion: { transition: 'morph' } })).toBe(false);
    expect(ok({ motion: { enter: 'Fade Up' } })).toBe(false);
    expect(ok({ brand: { progressSize: 400 } })).toBe(false);
    expect(ok({ brand: { slideNumberPosition: 'top-right' } })).toBe(false);
    expect(ok({ layers: [{ image: 'a.png', on: 'nothing' }] })).toBe(false);
  });
});
