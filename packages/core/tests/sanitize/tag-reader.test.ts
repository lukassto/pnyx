// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { describe, expect, it } from 'vitest';
import { endTagName, indexAfter, readTag, skipElement } from '../../src/sanitize/tag-reader';

describe('readTag', () => {
  it('reads quoted, bare and valueless attributes', () => {
    const tag = readTag(`<A href="x y" id=b hidden>rest`, 0);
    expect(tag.name).toBe('a');
    expect(tag.attrs).toEqual([
      { name: 'href', value: 'x y' },
      { name: 'id', value: 'b' },
      { name: 'hidden', value: '' },
    ]);
    expect(tag.end).toBe(26);
  });

  it('flags a self-closing slash', () => {
    expect(readTag('<br/>', 0).selfClosing).toBe(true);
    expect(readTag('<br />', 0).selfClosing).toBe(true);
  });

  it('reports -1 for an unclosed quote or tag', () => {
    expect(readTag('<a href="x>', 0).end).toBe(-1);
    expect(readTag('<a href=x', 0).end).toBe(-1);
  });
});

describe('skipElement', () => {
  it('jumps behind the matching end tag', () => {
    const src = '<script>a</script>tail';
    expect(skipElement(src, 8, 'script')).toBe(src.indexOf('tail'));
  });

  it('runs to the end when the element never closes', () => {
    expect(skipElement('<script>abc', 8, 'script')).toBe(11);
  });
});

describe('indexAfter and endTagName', () => {
  it('finds the index after a needle or the end', () => {
    expect(indexAfter('ab-->c', '-->', 0)).toBe(5);
    expect(indexAfter('ab', '-->', 0)).toBe(2);
  });

  it('reads the lower-case name of an end tag', () => {
    expect(endTagName('</DIV class=x>', 0)).toBe('div');
    expect(endTagName('</p', 0)).toBe('p');
  });
});
