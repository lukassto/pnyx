import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults';
import { stepCommandLines } from '../../src/schema/command';
import { validateSlide } from '../../src/validate/slide';
import { slideItemCount } from '../../src/notes/items';
import type { Slide } from '../../src/schema/slide';
import { VALID_SLIDES, clone } from '../fixtures/slides';

const codes = (raw: unknown): string[] => {
  const r = validateSlide(raw, 1);
  return r.ok ? [] : r.error.map((i) => i.code);
};
const words = (n: number): string => Array.from({ length: n }, (_, i) => `w${i}`).join(' ');
const lines = (n: number, length = 10): string =>
  Array.from({ length: n }, () => 'x'.repeat(length)).join('\n');

const steps = (count: number, command?: string, extra: object = {}) => ({
  type: 'steps',
  steps: Array.from({ length: count }, (_, i) => ({
    title: `Step ${i + 1}`,
    ...(command === undefined ? {} : { command }),
  })),
  ...extra,
});
const list = (count: number, item: object = {}) => ({
  type: 'list',
  items: Array.from({ length: count }, (_, i) => ({ text: `Point ${i + 1}`, ...item })),
});

describe('step commands', () => {
  it('takes one to three short lines, with continuation lines', () => {
    expect(codes(steps(3, 'kubectl scale deploy/web \\\n  --replicas=5'))).toEqual([]);
    expect(codes(steps(3, lines(3, DEFAULTS.text.commandLine)))).toEqual([]);
    expect(codes(steps(3, 'make build\n'))).toEqual([]);
  });

  it('refuses a fourth line, a line that is too long, tabs and hidden characters', () => {
    expect(codes(steps(3, lines(4)))).toContain('E_SCHEMA_CODE_TOO_MANY_LINES');
    expect(codes(steps(3, 'x'.repeat(DEFAULTS.text.commandLine + 1)))).toContain(
      'E_SCHEMA_CODE_LINE_TOO_LONG',
    );
    expect(codes(steps(3, 'make\tbuild'))).toContain('E_SCHEMA_FORBIDDEN_CHARS');
    expect(codes(steps(3, 'make ‮build'))).toContain('E_SCHEMA_FORBIDDEN_CHARS');
    expect(codes(steps(3, ''))).not.toEqual([]);
  });

  it('gives each command one line less for every step beyond three', () => {
    expect([3, 4, 5].map(stepCommandLines)).toEqual([3, 2, 1]);
    expect(codes(steps(4, lines(2)))).toEqual([]);
    expect(codes(steps(4, lines(3)))).toEqual(Array(4).fill('E_SCHEMA_STEPS_COMMAND_LINES'));
    expect(codes(steps(5, lines(1)))).toEqual([]);
    expect(codes(steps(5, lines(2)))).toEqual(Array(5).fill('E_SCHEMA_STEPS_COMMAND_LINES'));
  });

  it('refuses commands on a ring', () => {
    expect(codes(steps(4, 'make', { flow: 'cycle' }))).toEqual(
      Array(4).fill('E_SCHEMA_STEPS_CYCLE_COMMAND'),
    );
  });

  it('takes a caption under the row with the caption word limit', () => {
    expect(codes(steps(3, undefined, { caption: 'One line to take away' }))).toEqual([]);
    expect(codes(steps(3, undefined, { caption: words(DEFAULTS.words.caption + 1) }))).toContain(
      'E_SCHEMA_TOO_MANY_WORDS',
    );
  });
});

describe('card code and numbers', () => {
  const cards = (extra: object, slide: object = {}) => {
    const value = clone(VALID_SLIDES.cards) as { cards: object[] };
    return { ...value, cards: value.cards.map((c) => ({ ...c, ...extra })), ...slide };
  };

  it('takes one short code line and a numbered flag', () => {
    expect(codes(cards({ code: 'docker run --rm web:1.4.2' }, { numbered: true }))).toEqual([]);
  });

  it('refuses a long or multi-line code and a numbered value that is not a boolean', () => {
    expect(codes(cards({ code: 'x'.repeat(DEFAULTS.text.cardCode + 1) }))).toContain(
      'E_SCHEMA_TEXT_TOO_LONG',
    );
    expect(codes(cards({ code: 'a\nb' }))).toContain('E_SCHEMA_MULTILINE_NOT_ALLOWED');
    expect(codes(cards({}, { numbered: 'yes' }))).not.toEqual([]);
  });
});

describe('list slide', () => {
  it('takes three to eight items with optional icon, description and tone', () => {
    expect(codes(clone(VALID_SLIDES.list))).toEqual([]);
    expect(codes(list(DEFAULTS.items.list.min))).toEqual([]);
    expect(codes(list(DEFAULTS.items.list.max, { description: 'A line', tone: 'good' }))).toEqual(
      [],
    );
  });

  it('refuses too few or too many items, long texts and unknown fields', () => {
    expect(codes(list(DEFAULTS.items.list.min - 1))).not.toEqual([]);
    expect(codes(list(DEFAULTS.items.list.max + 1))).not.toEqual([]);
    expect(codes(list(3, { text: words(DEFAULTS.words.listItem + 1) }))).toContain(
      'E_SCHEMA_TOO_MANY_WORDS',
    );
    expect(codes(list(3, { description: words(DEFAULTS.words.listDescription + 1) }))).toContain(
      'E_SCHEMA_TOO_MANY_WORDS',
    );
    expect(codes(list(3, { tone: 'loud' }))).not.toEqual([]);
    expect(codes(list(3, { emphasis: true }))).not.toEqual([]);
    expect(codes(list(3, { text: '<b>raw</b>' }))).toContain('E_SCHEMA_HTML_NOT_ALLOWED');
  });

  it('counts its items for point cues', () => {
    const r = validateSlide(list(5), 1);
    expect(r.ok && slideItemCount(r.value as Slide)).toBe(5);
  });
});

describe('demo command', () => {
  it('takes a command as text to show, with the same line limits', () => {
    const demo = { ...clone(VALID_SLIDES.demo), command: 'kubectl get pods -w' };
    expect(codes(demo)).toEqual([]);
    expect(codes({ ...demo, command: lines(4) })).toContain('E_SCHEMA_CODE_TOO_MANY_LINES');
  });
});
