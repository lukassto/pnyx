// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { describe, expect, it } from 'vitest';
import { formatPath, valueAt } from '../../src/issues/zod-path';

describe('formatPath', () => {
  it('joins keys with dots and indexes with brackets', () => {
    expect(formatPath(['slides', 2, 'items', 0, 'title'])).toBe('slides[2].items[0].title');
    expect(formatPath([])).toBe('');
  });
});

describe('valueAt', () => {
  const root = { a: { b: [10, { c: 'x' }] } };

  it('follows keys and indexes', () => {
    expect(valueAt(root, ['a', 'b', 1, 'c'])).toBe('x');
  });

  it('returns undefined when the path leaves the value', () => {
    expect(valueAt(root, ['a', 'z', 'q'])).toBeUndefined();
    expect(valueAt('text', ['length'])).toBeUndefined();
  });
});
