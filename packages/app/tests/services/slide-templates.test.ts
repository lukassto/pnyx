import { SLIDE_TYPES, validateDeckInput } from '@pnyx/core';
import { describe, expect, it } from 'vitest';
import { slideTemplate, TEMPLATE_TYPES } from '../../src/services/slide-templates';

describe('slide templates', () => {
  it.each(TEMPLATE_TYPES)('%s is a valid slide', (type) => {
    const slide = slideTemplate(type);
    const r = validateDeckInput({ meta: { title: 'T' }, slides: [slide] });
    expect(r.ok ? [] : r.error.map((i) => `${i.code} ${i.path}`)).toEqual([]);
  });
  it('covers every slide type except those that need a file', () => {
    expect(SLIDE_TYPES.filter((t) => !TEMPLATE_TYPES.includes(t)).sort()).toMatchInlineSnapshot(`
      [
        "image",
        "video",
      ]
    `);
  });
  it('has no template for an unknown type', () => {
    expect(slideTemplate('nope')).toBeUndefined();
  });
});
