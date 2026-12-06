import Ajv2020 from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { generateJsonSchemas } from '../../src/schema/json-schema';
import { SLIDE_TYPES } from '../../src/schema/slide';
import { VALID_SLIDES, clone } from '../fixtures/slides';

const schemas = generateJsonSchemas();
const ajv = new Ajv2020({ strict: false, allErrors: true });

describe('generated JSON Schema', () => {
  it('produces draft 2020-12 documents that survive JSON round trip', () => {
    for (const doc of Object.values(schemas)) {
      expect((doc as Record<string, unknown>).$schema).toBe(
        'https://json-schema.org/draft/2020-12/schema',
      );
      expect(JSON.parse(JSON.stringify(doc))).toEqual(doc);
    }
  });

  it('compiles with a real validator', () => {
    for (const doc of Object.values(schemas)) expect(() => ajv.compile(doc)).not.toThrow();
  });

  it('describes every slide type in the slide schema', () => {
    const text = JSON.stringify(schemas.slide);
    for (const type of SLIDE_TYPES) expect(text).toContain(`"const":"${type}"`);
  });

  it('accepts the valid fixtures and refuses broken ones', () => {
    const validate = ajv.compile(schemas.slide);
    for (const type of SLIDE_TYPES) expect(validate(VALID_SLIDES[type]), type).toBe(true);
    expect(validate({ type: 'title' })).toBe(false);
    expect(validate({ ...clone(VALID_SLIDES.title), extra: 1 })).toBe(false);
    expect(validate({ type: 'banner' })).toBe(false);
  });

  it('validates a whole deck and frontmatter', () => {
    const deck = ajv.compile(schemas.deck);
    expect(deck({ meta: { title: 'T' }, slides: [VALID_SLIDES.title] })).toBe(true);
    expect(deck({ meta: {}, slides: [] })).toBe(false);
    const front = ajv.compile(schemas.frontmatter);
    expect(front({ title: 'T', theme: 'cyan-mint' })).toBe(true);
    expect(front({ title: 'T', unknown: 1 })).toBe(false);
  });

  it('exposes limits in the schema', () => {
    const text = JSON.stringify(schemas.slide);
    expect(text).toContain('"maxItems"');
    expect(text).toContain('"maxLength"');
  });
});
