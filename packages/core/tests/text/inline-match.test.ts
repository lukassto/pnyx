// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { describe, expect, it } from 'vitest';
import { findEmphasisEnd, matchIcon, matchLink } from '../../src/text/inline-match';

describe('matchIcon', () => {
  it('reads a packed and an unpacked icon', () => {
    expect(matchIcon(':icon{lucide:rocket}', 0)?.node).toEqual({
      t: 'icon',
      pack: 'lucide',
      name: 'rocket',
    });
    expect(matchIcon('x :icon{rocket}', 2)?.node).toEqual({ t: 'icon', name: 'rocket' });
  });

  it('keeps the raw text and no node for an invalid name', () => {
    const found = matchIcon(':icon{Not Valid}', 0);
    expect(found?.node).toBeUndefined();
    expect(found?.raw).toBe('Not Valid');
  });

  it('returns undefined without a closing brace', () => {
    expect(matchIcon(':icon{rocket', 0)).toBeUndefined();
  });
});

describe('matchLink', () => {
  it('keeps balanced parentheses in the target', () => {
    const link = matchLink('[a](https://x.org/a_(b))!', 0);
    expect(link).toEqual({ label: 'a', href: 'https://x.org/a_(b)', end: 24 });
  });

  it('returns undefined when the target never closes', () => {
    expect(matchLink('[a](b', 0)).toBeUndefined();
  });
});

describe('findEmphasisEnd', () => {
  it('finds the closing mark', () => {
    expect(findEmphasisEnd('*ab* c', 0, '*')).toBe(3);
  });

  it('ignores escaped marks and padded content', () => {
    expect(findEmphasisEnd('*a\\* b', 0, '*')).toBe(-1);
    expect(findEmphasisEnd('* a*', 0, '*')).toBe(-1);
  });

  it('does not close an underscore inside a word', () => {
    expect(findEmphasisEnd('_a_b', 0, '_')).toBe(-1);
  });
});
