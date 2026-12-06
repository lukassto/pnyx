// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  checkLayoutData,
  errorIssue,
  expandComponentTags,
  parseTemplate,
  renderTemplate,
  sanitizeHtml,
  scopeCss,
  validateLayoutDef,
  warningIssue,
} from '@pnyx/core';
import type { Issue, Slide } from '@pnyx/core';
import { staticHtml } from '../html/safe';
import type { LayoutContext } from '../layouts/context';
import type { Layout } from '../layouts/registry';
import { createHost } from './host';
import type { TemplateLayoutSource } from './types';

/** The layout built from a template source, or the issues that prevented it. */
export interface MadeLayout {
  readonly layout: Layout | undefined;
  readonly issues: readonly Issue[];
}

const asRecord = (slide: Slide): Record<string, unknown> =>
  slide.type === 'custom'
    ? { ...(slide.data ?? {}) }
    : { ...(slide as unknown as Record<string, unknown>) };

/**
 * Builds a layout from `layout.html`, `layout.css` and `layout.pnyx`. The template runs with the
 * slide data, its output goes through the HTML sanitizer, and the CSS is scoped to the slides of
 * this layout, so a layout cannot touch another slide or the page.
 */
export function createTemplateLayout(
  source: TemplateLayoutSource,
  components: Readonly<Record<string, string>>,
): MadeLayout {
  const where = { path: `layouts/${source.name}` };
  const def = validateLayoutDef(source.yaml);
  if (!def.ok)
    return {
      layout: undefined,
      issues: def.error.map((i) => ({
        ...i,
        path: `${where.path}/${source.file ?? 'layout.pnyx'}`,
      })),
    };
  const template = expandComponentTags(source.html);
  try {
    parseTemplate(template);
  } catch (error) {
    const problem = (
      error as {
        problem?: {
          code: 'E_TEMPLATE_SYNTAX' | 'E_TEMPLATE_LIMIT';
          params: Record<string, string | number>;
        };
      }
    ).problem;
    if (problem === undefined) throw error;
    return { layout: undefined, issues: [errorIssue(problem.code, problem.params, where)] };
  }
  const scoped = scopeCss(source.css ?? '', {
    scope: `.pnx-slide[data-layout="${source.name}"]`,
    keyframePrefix: `pnx-k-${source.name}-`,
  });
  const issues: Issue[] = scoped.problems.map((p) =>
    warningIssue(p.code, { detail: p.detail }, { path: `${where.path}/layout.css` }),
  );
  const renderChecked: NonNullable<Layout['renderChecked']> = (slide, ctx: LayoutContext) => {
    const found: Issue[] = [];
    const data = asRecord(slide);
    if (slide.type === 'custom')
      for (const detail of checkLayoutData(def.value, data))
        found.push(errorIssue('E_TEMPLATE_DATA', { layout: source.name, detail }, where));
    const run = renderTemplate(template, data, createHost(ctx, components));
    for (const p of run.problems) found.push(errorIssue(p.code, p.params, where));
    const clean = sanitizeHtml(run.html);
    for (const p of clean.problems) found.push(warningIssue(p.code, p.params, where));
    return { html: staticHtml(clean.html), issues: found };
  };
  const layout: Layout = {
    type: source.name,
    fields: Object.keys(def.value.fields),
    css: scoped.css,
    template: true,
    def: def.value,
    render: (slide, ctx) => renderChecked(slide, ctx).html,
    renderChecked,
  };
  return { layout, issues };
}
