import { describe, expect, it } from 'vitest';
import { SLIDE_TYPES, SlideSchema } from '../../src/schema/slide';
import { validateSlide } from '../../src/validate/slide';
import { VALID_SLIDES, clone } from '../fixtures/slides';

const codes = (raw: unknown): string[] => {
  const result = validateSlide(raw, 1);
  return result.ok ? [] : result.error.map((i) => i.code);
};

describe('every slide type', () => {
  it('has a fixture', () => {
    expect(Object.keys(VALID_SLIDES).sort()).toEqual([...SLIDE_TYPES].sort());
  });

  it.each(SLIDE_TYPES)('%s: the valid fixture passes', (type) => {
    expect(SlideSchema.safeParse(VALID_SLIDES[type]).success).toBe(true);
  });

  it.each(SLIDE_TYPES)('%s: an unknown field is refused with a hint', (type) => {
    const slide = { ...clone(VALID_SLIDES[type]), notess: 'x' };
    const result = validateSlide(slide, 3);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error[0]).toMatchObject({
        code: 'E_SCHEMA_UNKNOWN_FIELD',
        slide: 3,
        path: 'notess',
      });
      expect(result.error[0]?.fix).toContain('notes');
    }
  });

  it.each(SLIDE_TYPES)('%s: id, notes, timing, pointer and marks are accepted', (type) => {
    const slide = {
      ...clone(VALID_SLIDES[type]),
      id: 'my-id',
      notes: 'Say this.',
      timing: 30,
      pointer: { x: 0.5, y: 0.5 },
      marks: [{ x: 0.1, y: 0.1, w: 0.2, h: 0.2, label: 'here' }],
    };
    expect(SlideSchema.safeParse(slide).success).toBe(true);
  });

  it.each(SLIDE_TYPES)('%s: wrong types for the first required field are reported', (type) => {
    const slide = clone(VALID_SLIDES[type]);
    const key = Object.keys(slide).find((k) => k !== 'type')!;
    slide[key] = 12345;
    expect(codes(slide).length).toBeGreaterThan(0);
  });
});

describe('invalid cases', () => {
  it('rejects an unknown type and lists the allowed ones', () => {
    const result = validateSlide({ type: 'banner', title: 'x' }, 2);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error[0]?.code).toBe('E_SCHEMA_UNKNOWN_SLIDE_TYPE');
      expect(result.error[0]?.fix).toContain('"cards"');
    }
  });

  it('reports a missing required field with its path', () => {
    const result = validateSlide({ type: 'title' }, 4);
    expect(result.ok ? [] : result.error).toEqual([
      expect.objectContaining({ code: 'E_SCHEMA_REQUIRED', path: 'title', slide: 4 }),
    ]);
  });

  it('rejects an invalid id', () => {
    expect(codes({ ...VALID_SLIDES.title, id: 'Not A Slug' })).toEqual(['E_SCHEMA_INVALID_SLUG']);
  });

  it('rejects a table with ragged rows and a bad highlight', () => {
    expect(codes({ ...VALID_SLIDES.table, rows: [['1', '2'], ['3']] })).toEqual([
      'E_SCHEMA_TABLE_ROW_WIDTH',
    ]);
    expect(codes({ ...VALID_SLIDES.table, highlight: 3 })).toEqual([
      'E_SCHEMA_TABLE_HIGHLIGHT_RANGE',
    ]);
  });

  it('rejects code highlights outside the code', () => {
    expect(codes({ ...VALID_SLIDES.code, highlight: [3] })).toEqual([
      'E_SCHEMA_HIGHLIGHT_OUT_OF_RANGE',
    ]);
  });

  it('rejects unsafe urls and paths', () => {
    expect(codes({ ...VALID_SLIDES.qr, url: 'javascript:alert(1)' })).toEqual([
      'E_SCHEMA_UNSAFE_URL',
    ]);
    expect(codes({ ...VALID_SLIDES.image, images: [{ src: '../secret.png', alt: 'x' }] })).toEqual([
      'E_SCHEMA_UNSAFE_PATH',
    ]);
    expect(codes({ ...VALID_SLIDES.image, images: [{ src: 'a.png' }] })).toEqual([
      'E_SCHEMA_REQUIRED',
    ]);
  });

  it('rejects HTML, hidden characters and multi-line titles', () => {
    expect(codes({ ...VALID_SLIDES.title, title: '<script>x</script>' })).toEqual([
      'E_SCHEMA_HTML_NOT_ALLOWED',
    ]);
    expect(codes({ ...VALID_SLIDES.title, title: 'a\u202eb' })).toEqual([
      'E_SCHEMA_FORBIDDEN_CHARS',
    ]);
    expect(codes({ ...VALID_SLIDES.title, title: 'a\u200bb' })).toEqual([
      'E_SCHEMA_FORBIDDEN_CHARS',
    ]);
    expect(codes({ ...VALID_SLIDES.title, title: 'a\nb' })).toEqual([
      'E_SCHEMA_MULTILINE_NOT_ALLOWED',
    ]);
    expect(codes({ ...VALID_SLIDES.title, title: '[x](javascript:alert(1))' })).toEqual([
      'E_SCHEMA_UNSAFE_LINK',
    ]);
  });

  it('rejects notes with a separator line', () => {
    expect(codes({ ...VALID_SLIDES.title, notes: 'a\n---\nb' })).toEqual([
      'E_SCHEMA_NOTES_RESERVED',
    ]);
  });

  it('rejects out-of-range timing and pointers', () => {
    expect(codes({ ...VALID_SLIDES.title, timing: 1 })).toEqual(['E_SCHEMA_OUT_OF_RANGE']);
    expect(codes({ ...VALID_SLIDES.title, pointer: { x: 2, y: 0 } })).toEqual([
      'E_SCHEMA_OUT_OF_RANGE',
    ]);
  });
});
