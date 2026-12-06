import { describe, expect, it } from 'vitest';
import { renderDeck } from '../../src/output/render';
import { createShikiHighlight } from '../../src/shiki/index';
import { deckWith, fileOf, mustTheme, slideOf } from '../fixtures/deck';

describe('shiki adapter', () => {
  it('turns code into token kinds that the theme CSS colours', async () => {
    const highlight = await createShikiHighlight(['typescript', 'bash']);
    const lines = highlight('const answer = 42; // done', 'ts');
    const kinds = new Map((lines?.[0] ?? []).map((t) => [t.text.trim(), t.kind]));
    expect(kinds.get('const')).toBe('keyword');
    expect(kinds.get('42')).toBe('number');
    expect(kinds.get('// done')).toBe('comment');
    expect(highlight('x', 'brainfuck')).toBeUndefined();
    expect(highlight('echo hi', 'sh')).toBeDefined();
  });

  it('feeds the code layout without any script', async () => {
    const highlight = await createShikiHighlight(['typescript']);
    const slide = {
      ...slideOf('code'),
      language: 'typescript',
      code: 'const a = "<b>";\n',
    } as never;
    const result = renderDeck({
      deck: deckWith([slide]),
      theme: mustTheme('cyan-mint'),
      highlight,
    });
    const page = result.ok ? fileOf(result.value, 'index.html') : '';
    expect(page).toContain('<span class="tk-keyword">const</span>');
    expect(page).toContain('&lt;b&gt;');
    expect(page).not.toContain('<b>');
  });
});
