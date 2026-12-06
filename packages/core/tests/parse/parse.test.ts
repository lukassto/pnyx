import { describe, expect, it } from 'vitest';
import { parseDeck } from '../../src/parse/parse-deck';
import { serializeDeck } from '../../src/parse/serialize';
import { SMALL_DECK } from '../fixtures/decks';

function parse(source: string) {
  const result = parseDeck(source);
  if (!result.ok) throw new Error(JSON.stringify(result.error));
  return result.value;
}
const errors = (source: string) => {
  const result = parseDeck(source);
  return result.ok ? [] : [...result.error];
};

describe('parseDeck', () => {
  it('reads frontmatter, slides, ids and notes', () => {
    const { deck, warnings, declaredVersion } = parse(SMALL_DECK);
    expect(deck.meta).toMatchObject({
      title: 'Small deck',
      duration: 5,
      lang: 'en',
      schemaVersion: 1,
    });
    expect(deck.slides.map((s) => [s.type, s.id])).toEqual([
      ['title', 'opening'],
      ['cards', 'ideas'],
    ]);
    expect(deck.slides[0]?.notes).toBe('Say hello.\nThen continue.');
    expect(warnings).toEqual([]);
    expect(declaredVersion).toBe(1);
  });

  it('tolerates CRLF, a BOM and trailing separators', () => {
    const crlf = `\ufeff${SMALL_DECK.replace(/\n/g, '\r\n')}\r\n---\r\n`;
    expect(parse(crlf).deck).toEqual(parse(SMALL_DECK).deck);
  });

  it('keeps YAML 1.2 semantics: no, yes and on stay strings', () => {
    const { deck } = parse(
      `---\ntitle: T\n---\n\n::: title\ntitle: no\nsubtitle: on\nauthor: yes\n:::\n`,
    );
    expect(deck.slides[0]).toMatchObject({ title: 'no', subtitle: 'on', author: 'yes' });
    expect(errors(`---\ntitle: T\n---\n\n::: title\ntitle: x\nauthor: 123\n:::\n`)[0]?.code).toBe(
      'E_SCHEMA_TYPE_MISMATCH',
    );
  });

  it('accepts a notes line with text on the same line and a --- inside a YAML string', () => {
    const { deck } = parse(
      `---\ntitle: T\n---\n\n::: statement\ntext: "a --- b"\n:::\nNotes: short\n`,
    );
    expect(deck.slides[0]?.notes).toBe('short');
  });

  it('generates unique ids from titles', () => {
    const src = `---\ntitle: T\n---\n\n::: section\ntitle: Same\n:::\n\n---\n\n::: section\ntitle: Same\n:::\n`;
    expect(parse(src).deck.slides.map((s) => s.id)).toEqual(['same', 'same-2']);
  });

  it('refuses a duplicate id with the number of the second slide', () => {
    const src = `---\ntitle: T\n---\n\n::: section\nid: a\ntitle: X\n:::\n\n---\n\n::: section\nid: a\ntitle: Y\n:::\n`;
    expect(errors(src)).toEqual([
      expect.objectContaining({ code: 'E_LINT_DUPLICATE_ID', severity: 'error', slide: 2 }),
    ]);
  });
});

describe('parse errors carry line numbers', () => {
  it('reports a missing frontmatter', () => {
    expect(errors('::: title\ntitle: x\n:::\n')[0]).toMatchObject({
      code: 'E_PARSE_FRONTMATTER_MISSING',
      line: 1,
    });
  });

  it('reports an unclosed frontmatter', () => {
    expect(errors('\n---\ntitle: x\n')[0]).toMatchObject({
      code: 'E_PARSE_FRONTMATTER_UNCLOSED',
      line: 2,
    });
  });

  it('reports the line of a bad field inside a slide', () => {
    const src = `---\ntitle: T\n---\n\n::: title\nid: one\ntitle: ok\nsubtitle: ${'x '.repeat(30)}\n:::\n`;
    expect(errors(src)[0]).toMatchObject({
      code: 'E_SCHEMA_TOO_MANY_WORDS',
      slide: 1,
      path: 'subtitle',
      line: 8,
    });
  });

  it('reports the line of a nested field and the slide number', () => {
    const src = `---\ntitle: T\n---\n\n::: statement\ntext: a\n:::\n\n---\n\n::: cards\ncards:\n  - title: A\n    text: b\n  - title: B\n    text: [x]\n:::\n`;
    expect(errors(src)[0]).toMatchObject({
      code: 'E_SCHEMA_TYPE_MISMATCH',
      slide: 2,
      path: 'cards[1].text',
      line: 16,
    });
  });

  it('reports an unknown slide type at the block line', () => {
    const src = `---\ntitle: T\n---\n\n::: banner\ntitle: x\n:::\n`;
    expect(errors(src)[0]).toMatchObject({
      code: 'E_SCHEMA_UNKNOWN_SLIDE_TYPE',
      slide: 1,
      line: 5,
    });
  });

  it('reports YAML syntax errors and duplicate keys with lines', () => {
    expect(errors(`---\ntitle: T\n---\n\n::: title\ntitle: [x\n:::\n`)[0]).toMatchObject({
      code: 'E_PARSE_YAML_SYNTAX',
      slide: 1,
    });
    const dup = errors(`---\ntitle: T\n---\n\n::: title\ntitle: a\ntitle: b\n:::\n`)[0];
    expect(dup).toMatchObject({ code: 'E_SCHEMA_DUPLICATE_KEY', slide: 1 });
    expect(dup?.line).toBe(7);
  });

  it('refuses anchors, aliases and custom tags', () => {
    const base = (body: string) => `---\ntitle: T\n---\n\n::: title\n${body}\n:::\n`;
    expect(errors(base('title: &a x\nsubtitle: *a'))[0]?.code).toBe('E_PARSE_YAML_SYNTAX');
    expect(errors(base('title: !!js/function x'))[0]?.code).toBe('E_PARSE_YAML_SYNTAX');
  });

  it('reports structure problems', () => {
    const head = '---\ntitle: T\n---\n\n';
    expect(errors(`${head}::: title\ntitle: x\n`)[0]).toMatchObject({
      code: 'E_PARSE_BLOCK_UNCLOSED',
      line: 5,
    });
    expect(errors(`${head}Just text\n`)[0]).toMatchObject({
      code: 'E_PARSE_BLOCK_MISSING',
      line: 5,
    });
    expect(errors(`${head}::: title\n- a\n- b\n:::\n`)[0]).toMatchObject({
      code: 'E_PARSE_BLOCK_NOT_MAPPING',
    });
    expect(errors(`${head}::: title\ntitle: x\n:::\nstray text\n`)[0]).toMatchObject({
      code: 'E_PARSE_TEXT_OUTSIDE_BLOCK',
      line: 8,
    });
    expect(errors(`${head}::: title\ntitle: x\nnotes: a\n:::\nNotes:\nb\n`)[0]?.code).toBe(
      'E_PARSE_NOTES_DUPLICATE',
    );
    expect(errors('---\ntitle: T\n---\n')[0]?.code).toBe('E_SCHEMA_NO_SLIDES');
  });

  it('reports every slide, not just the first', () => {
    const src = `---\ntitle: T\n---\n\n::: title\n:::\n\n---\n\n::: nope\n:::\n`;
    expect(errors(src).map((i) => i.slide)).toEqual([1, 2]);
  });

  it('reports frontmatter schema errors with the file line', () => {
    const issue = errors(`---\ntitle: T\nlang: EN_us\n---\n\n::: section\ntitle: x\n:::\n`)[0];
    expect(issue).toMatchObject({ code: 'E_SCHEMA_INVALID_FORMAT', path: 'meta.lang', line: 3 });
  });

  it('refuses too many slides and oversized sources', () => {
    const slide = '::: section\ntitle: x\n:::\n';
    const many = `---\ntitle: T\n---\n\n${Array(61).fill(slide).join('\n---\n\n')}`;
    expect(errors(many).map((i) => i.code)).toContain('E_SCHEMA_TOO_MANY_SLIDES');
    expect(errors('x'.repeat(1_000_001))[0]?.code).toBe('E_PARSE_SOURCE_TOO_LARGE');
  });
});

describe('serializeDeck', () => {
  it('is canonical and idempotent', () => {
    const once = serializeDeck(parse(SMALL_DECK).deck);
    expect(serializeDeck(parse(once).deck)).toBe(once);
    expect(parse(once).deck).toEqual(parse(SMALL_DECK).deck);
  });

  it('writes ids, fixed key order and the Notes section', () => {
    const text = serializeDeck(parse(SMALL_DECK).deck);
    expect(text).toContain(
      '::: title\nid: opening\ntitle: Hello world\nsubtitle: A first slide\n:::\n\nNotes:\nSay hello.\nThen continue.\n',
    );
    expect(
      text.startsWith('---\nschemaVersion: 1\ntitle: Small deck\nlang: en\nduration: 5\n---\n\n'),
    ).toBe(true);
    expect(text.endsWith('\n')).toBe(true);
  });

  it('quotes values that would change meaning', () => {
    const src = `---\ntitle: T\n---\n\n::: title\ntitle: "no"\nsubtitle: "a: b # c"\nauthor: "123"\ndate: "---"\n:::\n`;
    const text = serializeDeck(parse(src).deck);
    expect(parse(text).deck.slides[0]).toMatchObject({
      title: 'no',
      subtitle: 'a: b # c',
      author: '123',
      date: '---',
    });
  });

  it('keeps multi-line code and a line that looks like a block marker', () => {
    const src = `---\ntitle: T\n---\n\n::: code\nlanguage: md\ncode: |\n  ::: title\n  ---\n  x\n:::\n`;
    const deck = parse(src).deck;
    const again = parse(serializeDeck(deck)).deck;
    expect(again).toEqual(deck);
    expect(again.slides[0]).toMatchObject({ code: '::: title\n---\nx\n' });
  });
});
