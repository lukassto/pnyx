import { describe, expect, it } from 'vitest';
import { closest } from '../../src/issues/suggest';
import { validateSlide } from '../../src/validate/slide';

const fixes = (raw: unknown): (string | undefined)[] => {
  const result = validateSlide(raw, 1);
  return result.ok
    ? []
    : result.error.filter((i) => i.code === 'E_SCHEMA_UNKNOWN_FIELD').map((i) => i.fix);
};

describe('unknown field hints point at the fix', () => {
  it('names the nearest field and the own fields of the slide type', () => {
    const [fix] = fixes({ type: 'table', cols: ['A', 'B'], rows: [['1', '2']] });
    expect(fix).toBe(
      'Did you mean "columns"? Fields of a table slide: title, columns, rows, highlight, plus id, notes and the look fields.',
    );
  });

  it('maps a field name of another format and lists the keys allowed inside a nested object', () => {
    const [fix] = fixes({
      type: 'cards',
      cards: [
        { title: 'A', body: 'x' },
        { title: 'B', text: 'y' },
      ],
    });
    expect(fix).toMatch(/^Did you mean "text"\? Allowed here: title, text, icon, tone/);
  });

  it('suggests a near spelling inside a nested object', () => {
    const [fix] = fixes({
      type: 'cards',
      cards: [
        { title: 'A', txet: 'x' },
        { title: 'B', text: 'y' },
      ],
    });
    expect(fix).toMatch(/^Did you mean "text"\? Allowed here: /);
  });
});

describe('closest', () => {
  it('leaves a key without a near name as remove or spell, still listing the keys', () => {
    const [fix] = fixes({
      type: 'cards',
      cards: [
        { title: 'A', text: 'x', zzzzzzzz: 1 },
        { title: 'B', text: 'y' },
      ],
    });
    expect(fix).toMatch(/^Remove it or check the spelling\. Allowed here: /);
  });

  it('counts a shortening that shares the start as near', () => {
    expect(closest('cols', ['rows', 'columns'])).toBe('columns');
    expect(closest('titlex', ['title', 'text'])).toBe('title');
    expect(closest('zebra', ['title', 'text'])).toBeUndefined();
  });
});

describe('unknown slide type hint', () => {
  it('starts with the nearest type before the full list', () => {
    const result = validateSlide({ type: 'statementx', text: 'Hello' }, 1);
    const fix = result.ok ? '' : (result.error[0]?.fix ?? '');
    expect(fix).toMatch(/^Did you mean "statement"\? Use one of "title", /);
  });
});
