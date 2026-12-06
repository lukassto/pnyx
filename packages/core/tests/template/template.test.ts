import { describe, expect, it } from 'vitest';
import { instantiateTemplate, resolveVariables } from '../../src/template/apply';
import type { Template } from '../../src/schema/template';

const template: Template = {
  name: 'pitch',
  title: 'Pitch',
  deck: 'deck.md',
  variables: [
    { key: 'company', label: 'Company', type: 'text' },
    { key: 'site', label: 'Site', type: 'url', required: false, default: 'https://example.org' },
    { key: 'pitch', label: 'Pitch', type: 'multiline', required: false },
  ],
};

const source = `---
title: "{{company}} pitch"
---

::: title
title: "Welcome to {{ company }}"
:::

Notes:
Say hello to {{company}}. More at {{site}}.

---

::: qr
url: "{{site}}"
:::
`;

describe('template substitution', () => {
  it('fills placeholders in frontmatter, fields and notes', () => {
    const r = instantiateTemplate(template, source, { company: 'Acme' });
    expect(r.ok && r.value.deck.meta.title).toBe('Acme pitch');
    expect(r.ok && r.value.deck.slides[0]).toMatchObject({
      title: 'Welcome to Acme',
      notes: 'Say hello to Acme. More at https://example.org.',
    });
    expect(r.ok && r.value.deck.slides[1]).toMatchObject({ url: 'https://example.org' });
  });

  it('is single pass: values are not scanned again and cannot add structure', () => {
    const r = instantiateTemplate(template, source, { company: '{{site}}' });
    expect(r.ok && r.value.deck.meta.title).toBe('{{site}} pitch');
    const hostile = instantiateTemplate(template, source, { company: 'x"\n---\n::: title\n:::' });
    expect(hostile.ok ? 'ok' : hostile.error[0]?.code).toBe('E_TEMPLATE_VALUE_INVALID');
    const yamlish = instantiateTemplate(template, source, { company: 'a: b # c' });
    expect(yamlish.ok && yamlish.value.deck.slides).toHaveLength(2);
    expect(yamlish.ok && yamlish.value.deck.meta.title).toBe('a: b # c pitch');
  });

  it('reports missing, unknown and invalid values', () => {
    const codes = (given: Record<string, string>, src = source) => {
      const r = instantiateTemplate(template, src, given);
      return r.ok ? [] : r.error.map((i) => i.code);
    };
    expect(codes({})).toEqual(['E_TEMPLATE_VAR_MISSING']);
    expect(codes({ company: 'A', extra: 'x' })).toEqual(['E_TEMPLATE_VAR_UNKNOWN']);
    expect(codes({ company: 'A', site: 'javascript:alert(1)' })).toEqual([
      'E_TEMPLATE_VALUE_INVALID',
    ]);
    expect(codes({ company: 'A\u202eB' })).toEqual(['E_TEMPLATE_VALUE_INVALID']);
    expect(codes({ company: 'x'.repeat(201) })).toEqual(['E_TEMPLATE_VALUE_INVALID']);
    expect(codes({ company: 'A' }, `${source}\n{{undeclared}}`)).toContain(
      'E_TEMPLATE_VAR_UNKNOWN',
    );
    expect(codes({ company: 'A' }, Array(201).fill('{{company}}').join(' '))).toEqual([
      'E_TEMPLATE_TOO_MANY',
    ]);
  });

  it('validates the filled deck with the normal schema', () => {
    const long = Array(30).fill('word').join(' ');
    const r = instantiateTemplate(template, source, { company: long });
    expect(r.ok ? [] : r.error.map((i) => i.code)).toContain('E_SCHEMA_TOO_MANY_WORDS');
  });

  it('supports multiline values and optional empty ones', () => {
    const t: Template = {
      ...template,
      variables: [{ key: 'pitch', label: 'P', type: 'multiline' }],
    };
    const src = `---\ntitle: T\n---\n\n::: statement\ntext: "{{pitch}}"\n:::\n`;
    const r = instantiateTemplate(t, src, { pitch: 'line one\nline two' });
    expect(r.ok && r.value.deck.slides[0]).toMatchObject({ text: 'line one\nline two' });
  });
});

describe('resolveVariables', () => {
  it('uses defaults and rejects carriage returns in multiline values', () => {
    const r = resolveVariables(template, { company: 'A' });
    expect(r.ok && r.value).toEqual({ company: 'A', site: 'https://example.org', pitch: '' });
    const bad = resolveVariables(template, { company: 'A', pitch: 'a\rb' });
    expect(bad.ok ? '' : bad.error[0]?.code).toBe('E_TEMPLATE_VALUE_INVALID');
    const tab = resolveVariables(template, { company: 'a\tb' });
    expect(tab.ok).toBe(false);
  });
});
