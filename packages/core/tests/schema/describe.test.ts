import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { shapeOf } from '../../src/schema/describe-shape';
import { describeSlideTypes, expectationAt } from '../../src/schema/describe';
import { EXTENDED_SLIDE_TYPES, SLIDE_TYPES } from '../../src/schema/slide';
import { validateSlide } from '../../src/validate/slide';

const described = describeSlideTypes();
const by = (type: string) => described.find((d) => d.type === type);

describe('slide type descriptions', () => {
  it('cover every type of the schema, so new types appear without edits here', () => {
    expect(described.map((d) => d.type).sort()).toEqual(
      [...SLIDE_TYPES, ...EXTENDED_SLIDE_TYPES].sort(),
    );
  });

  it('give an example that passes the schema for every type', () => {
    for (const { type, example } of described) {
      const checked = validateSlide(example, 1);
      expect(checked.ok, `${type}: ${JSON.stringify(checked)}`).toBe(true);
    }
  });

  it('show nested shapes, not only field names', () => {
    const cards = by('cards')?.fields.find((f) => f.name === 'cards');
    expect(cards).toMatchObject({ required: true });
    expect(cards?.shape).toContain('{ title: string (max 40 chars, max 5 words)');
    expect(cards?.shape).toContain('tone?: "neutral" | "accent" | "good" | "bad"');
    expect(cards?.shape).toContain('2 to 6 items');
    expect(cards?.shape).toContain('max 8 words with 4 or more cards');
    expect(by('compare')?.fields.find((f) => f.name === 'left')?.shape).toContain('items: array');
    const events = by('timeline')?.fields.find((f) => f.name === 'events');
    expect(events?.shape).toContain('label: string');
    expect(events?.shape).not.toContain('date');
  });

  it('mark optional fields and leave the common fields out', () => {
    const title = by('title');
    expect(title?.fields.find((f) => f.name === 'subtitle')?.required).toBe(false);
    expect(title?.fields.map((f) => f.name)).not.toContain('notes');
    expect(title?.fields.map((f) => f.name)).not.toContain('id');
  });

  it('say what an element of a list expects', () => {
    const found = expectationAt('cards', ['cards', 0]);
    expect(found?.keys).toEqual(['title', 'text', 'icon?', 'tone?', 'image?', 'code?', 'animate?']);
    expect(JSON.stringify(found?.example)).toContain('"title"');
    expect(expectationAt('cards', ['nope'])).toBeUndefined();
  });
});

describe('shapeOf numbers', () => {
  it('names bounds only when there are some', () => {
    expect(shapeOf(z.number())).toBe('number');
    expect(shapeOf(z.number().min(0).max(1))).toBe('number 0 to 1');
    expect(shapeOf(z.number().max(12))).toBe('number at most 12');
    expect(shapeOf(z.number().min(2))).toBe('number at least 2');
  });
});

describe('out of range messages', () => {
  it('reads a missing bound as at most or at least', () => {
    const big = validateSlide(
      {
        id: 'c',
        type: 'chart',
        kind: 'bar',
        title: 'T',
        labels: ['a', 'b'],
        series: [{ name: 's', values: [1, 2] }],
        highlight: 99,
      },
      1,
    );
    const message = big.ok ? '' : big.error.map((i) => i.message).join(' ');
    expect(message).not.toContain('between -');
    expect(message).toContain('at most');
  });
});
