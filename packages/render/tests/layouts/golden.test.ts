import { describe, expect, it } from 'vitest';
import { SLIDE_TYPES } from '@pnyx/core';
import { createLayoutRegistry } from '../../src/layouts/registry';
import { BUILTIN_LAYOUTS } from '../../src/layouts/builtin';
import { deckWith, fileOf, mustRender, slideOf } from '../fixtures/deck';
import type { BuiltinThemeName } from '../../src/theme/builtin/index';

const THEMES: BuiltinThemeName[] = ['cyan-mint', 'warm-editorial'];

const section = (page: string): string => {
  const start = page.indexOf('<section class="pnx-slide');
  const end = page.indexOf('</section>', start) + '</section>'.length;
  return page.slice(start, end).replace(/></g, '>\n<');
};

describe.each(THEMES)('golden markup with %s', (theme) => {
  it.each(SLIDE_TYPES)('%s', async (type) => {
    const output = mustRender(deckWith([slideOf(type)]), theme);
    await expect(section(fileOf(output, 'index.html'))).toMatchFileSnapshot(
      `../__golden__/${theme}/${type}.html`,
    );
  });
});

describe('layout registry', () => {
  it('has a layout for every slide type and scopes its CSS to the type', () => {
    const registry = createLayoutRegistry({ builtin: BUILTIN_LAYOUTS });
    for (const type of SLIDE_TYPES) {
      const layout = registry.resolve(type);
      expect(layout, type).toBeDefined();
      const selectors = (layout?.css ?? '')
        .split('\n')
        .filter((line) => /^[.[]/.test(line))
        .map((line) => line.slice(0, line.indexOf('{')));
      for (const selector of selectors)
        for (const part of selector.split(','))
          expect(part, `${type}: ${part}`).toContain(`.pnx-${type}`);
    }
  });

  it('resolves project over theme over built-in', () => {
    const make = (label: string) => ({
      type: 'title',
      fields: [],
      css: '',
      render: () => label as never,
    });
    const registry = createLayoutRegistry({
      builtin: BUILTIN_LAYOUTS,
      theme: [make('theme')],
      project: [make('project')],
    });
    expect(registry.resolve('title')?.render({} as never, {} as never)).toBe('project');
    const noProject = createLayoutRegistry({ builtin: BUILTIN_LAYOUTS, theme: [make('theme')] });
    expect(noProject.resolve('title')?.render({} as never, {} as never)).toBe('theme');
    expect(registry.list().length).toBe(BUILTIN_LAYOUTS.length);
  });

  it('lets a project add a new layout name and rejects slides without a layout', () => {
    const registry = createLayoutRegistry({
      project: [{ type: 'poster', fields: [], css: '', render: () => '' as never }],
    });
    expect(registry.resolve('poster')).toBeDefined();
    expect(registry.resolve('title')).toBeUndefined();
  });
});
