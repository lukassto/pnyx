import { describe, expect, it } from 'vitest';
import type { Slide } from '@pnyx/core';
import { createIconRegistry } from '../../src/icons/registry';
import type { Layout, LayoutRegistry } from '../../src/layouts/registry';
import {
  layoutKey,
  layoutProblem,
  missingVideoProblem,
  trustProblem,
  unknownIconProblems,
} from '../../src/output/slide-problems';

const slide = (extra: object): Slide => ({ id: 's1', ...extra }) as Slide;
const layout = (type: string, def?: object): Layout =>
  ({ type, fields: [], css: '', render: () => '', ...(def ? { def } : {}) }) as unknown as Layout;
const registry = (...layouts: Layout[]): LayoutRegistry => ({
  resolve: (type) => layouts.find((l) => l.type === type),
  list: () => layouts,
});

describe('layoutKey', () => {
  it('uses the layout name of custom slides and the type otherwise', () => {
    expect(layoutKey(slide({ type: 'custom', layout: 'hero' }))).toBe('hero');
    expect(layoutKey(slide({ type: 'title' }))).toBe('title');
  });
});

describe('trustProblem', () => {
  it('flags html and custom slides below extended', () => {
    expect(trustProblem(slide({ type: 'html' }), 3, 'strict')?.code).toBe('E_TRUST_REQUIRED');
    expect(trustProblem(slide({ type: 'html' }), 3, 'extended')).toBeUndefined();
    expect(trustProblem(slide({ type: 'title' }), 3, 'strict')).toBeUndefined();
  });
});

describe('layoutProblem', () => {
  it('accepts a known layout', () => {
    const l = layout('title');
    expect(layoutProblem(slide({ type: 'title' }), 1, l, registry(l))).toBeUndefined();
  });
  it('names the unknown built-in type', () => {
    const l = layout('title');
    const issue = layoutProblem(slide({ type: 'nope' }), 2, undefined, registry(l));
    expect(issue?.code).toBe('E_SCHEMA_UNKNOWN_SLIDE_TYPE');
    expect(issue?.slide).toBe(2);
    // Every placeholder of the fix is filled, so the agent reads the list and no "{allowed}".
    expect(issue?.fix).toBe('Use one of "title".');
  });
  it('lists the template layouts for an unknown custom layout', () => {
    const templ = layout('hero', {});
    const issue = layoutProblem(
      slide({ type: 'custom', layout: 'x' }),
      1,
      undefined,
      registry(templ, layout('title')),
    );
    expect(issue?.code).toBe('E_TEMPLATE_UNKNOWN_LAYOUT');
    expect(JSON.stringify(issue)).toContain('hero');
  });
  it('rejects a custom slide whose layout has no template', () => {
    const l = layout('title');
    expect(layoutProblem(slide({ type: 'custom', layout: 'title' }), 1, l, registry(l))?.code).toBe(
      'E_TEMPLATE_UNKNOWN_LAYOUT',
    );
  });
});

describe('unknownIconProblems', () => {
  it('suggests close names', () => {
    const [issue] = unknownIconProblems(['chek'], createIconRegistry(), 4);
    expect(issue?.code).toBe('E_RENDER_ICON_UNKNOWN');
    expect(issue?.slide).toBe(4);
    expect(JSON.stringify(issue)).toContain('check');
  });
});

describe('missingVideoProblem', () => {
  it('warns only for a video background that resolved to nothing', () => {
    expect(missingVideoProblem({ background: 'video:a.mp4' }, [], 1)?.code).toBe(
      'E_RENDER_IMAGE_MISSING',
    );
    expect(missingVideoProblem({ background: 'video:a.mp4' }, ['media'], 1)).toBeUndefined();
    expect(missingVideoProblem({ background: 'aurora' }, [], 1)).toBeUndefined();
  });
});
