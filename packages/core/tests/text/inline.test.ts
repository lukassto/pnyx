import { describe, expect, it } from 'vitest';
import { inlineToPlain, parseInline } from '../../src/text/inline';

describe('parseInline', () => {
  it('parses bold, italic, code and links into an AST', () => {
    const { nodes, problems } = parseInline('a **b** *c* _d_ `e` [f](https://x.org)');
    expect(problems).toEqual([]);
    expect(nodes.map((n) => n.t)).toEqual([
      'text',
      'strong',
      'text',
      'em',
      'text',
      'em',
      'text',
      'code',
      'text',
      'link',
    ]);
  });

  it('nests emphasis inside bold and keeps escapes literal', () => {
    const { nodes } = parseInline('**a *b* c** \\*no\\*');
    expect(nodes[0]).toEqual({
      t: 'strong',
      c: [
        { t: 'text', v: 'a ' },
        { t: 'em', c: [{ t: 'text', v: 'b' }] },
        { t: 'text', v: ' c' },
      ],
    });
    expect(inlineToPlain(nodes)).toBe('a b c *no*');
  });

  it('leaves unclosed markers and snake_case alone', () => {
    expect(inlineToPlain(parseInline('2 * 3 and snake_case_name **open').nodes)).toBe(
      '2 * 3 and snake_case_name **open',
    );
  });

  it('keeps raw HTML as plain text and reports it', () => {
    const { nodes, problems } = parseInline('<script>alert(1)</script> and <b>x</b>');
    expect(problems.map((p) => p.code)).toContain('E_SCHEMA_HTML_NOT_ALLOWED');
    expect(nodes.every((n) => n.t === 'text')).toBe(true);
    expect(inlineToPlain(nodes)).toContain('<script>');
  });

  it('allows an escaped angle bracket', () => {
    expect(parseInline('a \\<b> c').problems).toEqual([]);
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,x',
    'vbscript:x',
    'JaVaScRiPt:alert(1)',
    '//evil.example',
    'java\tscript:x',
  ])('refuses the link target %s', (href) => {
    const { nodes, problems } = parseInline(`[click](${href})`);
    expect(problems).toEqual([{ code: 'E_SCHEMA_UNSAFE_LINK', href }]);
    expect(nodes.some((n) => n.t === 'link')).toBe(false);
    expect(inlineToPlain(nodes)).toBe('click');
  });

  it.each(['https://example.org/a?b=1#c', 'mailto:a@b.org', 'docs/a.md', '#top', './x', '../x'])(
    'accepts %s',
    (href) => {
      const { nodes, problems } = parseInline(`[l](${href})`);
      expect(problems).toEqual([]);
      expect(nodes[0]).toMatchObject({ t: 'link', href });
    },
  );

  it('does not nest links', () => {
    const { nodes } = parseInline('[a [b](https://x.org)](https://y.org)');
    expect(JSON.stringify(nodes).match(/"link"/g)?.length ?? 0).toBeLessThanOrEqual(1);
  });

  it('code spans protect their content', () => {
    const { nodes, problems } = parseInline('`<b>**x**</b>`');
    expect(problems).toEqual([]);
    expect(nodes).toEqual([{ t: 'code', v: '<b>**x**</b>' }]);
  });
});
