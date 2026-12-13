import { describe, expect, it } from 'vitest';
import { DEFAULTS } from '../../src/config/defaults';
import { parseCalloutLines } from '../../src/schema/code-check';
import { CODE_FIT, codeCapacity, codeLineWidth, fitCode } from '../../src/text/code-fit';
import { validateSlide } from '../../src/validate/slide';

const codes = (raw: unknown): string[] => {
  const r = validateSlide(raw, 1);
  return r.ok ? [] : r.error.map((i) => i.code);
};
const lines = (n: number, text = 'key: value'): string =>
  Array.from({ length: n }, () => text).join('\n');
const callout = (spec: string, title = 'replicas', text = 'Desired Pod count.') => ({
  lines: spec,
  title,
  text,
});
const slide = (extra: Record<string, unknown>, code = lines(8)) => ({
  type: 'code',
  title: 'A manifest',
  language: 'yaml',
  code,
  ...extra,
});

describe('code slide callouts and file name', () => {
  it('accepts a file name and callouts on lines that exist', () => {
    expect(
      codes(
        slide({
          filename: 'deployment.yaml',
          callouts: [callout('6'), callout('2,4'), callout('7-8')],
        }),
      ),
    ).toEqual([]);
  });

  it.each(['6|7', 'a', '3-1', '0', '1,2,3,4,5', ' ', '1;2', '<b>1</b>', '1-2-3'])(
    'refuses the line spec %j with a code',
    (spec) => {
      expect(codes(slide({ callouts: [callout(spec)] }))).toContain('E_SCHEMA_CALLOUT_LINES');
    },
  );

  it('refuses callout lines past the end of the code with the line count in the issue', () => {
    const r = validateSlide(slide({ callouts: [callout('7-9')] }), 1);
    const issue = r.ok ? undefined : r.error[0];
    expect(issue?.code).toBe('E_SCHEMA_CALLOUT_OUT_OF_RANGE');
    expect(issue?.message).toContain('9');
    expect(issue?.fix).toContain('1 to 8');
    expect(issue?.path).toBe('callouts[0].lines');
  });

  it('limits the number of callouts and their words', () => {
    const many = Array.from({ length: DEFAULTS.items.callouts.max + 1 }, () => callout('1'));
    expect(codes(slide({ callouts: many }))).toContain('E_SCHEMA_TOO_MANY_ITEMS');
    const long = 'w '.repeat(DEFAULTS.words.calloutText + 1).trim();
    expect(codes(slide({ callouts: [callout('1', 'x', long)] }))).toContain(
      'E_SCHEMA_TOO_MANY_WORDS',
    );
    const title = 'w '.repeat(DEFAULTS.words.calloutTitle + 1).trim();
    expect(codes(slide({ callouts: [callout('1', title)] }))).toContain('E_SCHEMA_TOO_MANY_WORDS');
  });

  it('refuses raw HTML in callouts and line breaks in the file name', () => {
    expect(codes(slide({ callouts: [callout('1', '<script>x</script>')] }))).toContain(
      'E_SCHEMA_HTML_NOT_ALLOWED',
    );
    expect(codes(slide({ callouts: [callout('1', 'x', '<img src=x onerror=y>')] }))).toContain(
      'E_SCHEMA_HTML_NOT_ALLOWED',
    );
    expect(codes(slide({ filename: 'a\nb' }))).toContain('E_SCHEMA_MULTILINE_NOT_ALLOWED');
    expect(codes(slide({ callouts: [{ ...callout('1'), extra: 1 }] }))).not.toEqual([]);
  });

  it('parses callout lines into ranges', () => {
    expect(parseCalloutLines('6')).toEqual([[6, 6]]);
    expect(parseCalloutLines('8, 14')).toEqual([
      [8, 8],
      [14, 14],
    ]);
    expect(parseCalloutLines('20-22')).toEqual([[20, 22]]);
    expect(parseCalloutLines('1|2')).toBeUndefined();
  });
});

describe('code fit', () => {
  const space = { titleLines: 1, caption: false, callouts: true };

  it('fits 24 lines next to callouts under a title at the smallest readable size', () => {
    expect(fitCode({ lines: 24, longest: 50, ...space })).toEqual({
      size: CODE_FIT.minSize,
      fits: true,
    });
    expect(fitCode({ lines: 25, longest: 50, ...space }).fits).toBe(false);
    expect(fitCode({ lines: 28, longest: 50, ...space, titleLines: 0, callouts: false }).fits).toBe(
      true,
    );
  });

  it('grows short code up to the largest size and shrinks wide code', () => {
    expect(fitCode({ lines: 4, longest: 20, ...space }).size).toBe(CODE_FIT.maxSize);
    expect(fitCode({ lines: 4, longest: 76, ...space }).fits).toBe(false);
  });

  it('counts a tab as two columns', () => {
    expect(codeLineWidth('\t\tx')).toBe(5);
  });

  it('reports a slide that cannot hold the code, with how much it holds', () => {
    const r = validateSlide(slide({ caption: 'Under the code.' }, lines(24)), 1);
    const issue = r.ok ? undefined : r.error[0];
    expect(issue?.code).toBe('E_SCHEMA_CODE_TOO_BIG');
    const room = codeCapacity({ titleLines: 1, caption: true, callouts: false });
    expect(issue?.fix).toContain(`${room.lines} lines`);
    expect(codes(slide({}, lines(DEFAULTS.text.codeLines)))).toEqual(['E_SCHEMA_CODE_TOO_BIG']);
    expect(codes({ ...slide({}, lines(DEFAULTS.text.codeLines)), title: undefined })).toEqual([]);
  });
});
