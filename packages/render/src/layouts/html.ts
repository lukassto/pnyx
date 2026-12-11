// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { sanitizeHtml, warningIssue } from '@pnyx/core';
import type { Issue } from '@pnyx/core';
import { anim } from '../css/animations';
import { html, staticHtml } from '../html/safe';
import type { Html } from '../html/safe';
import { head } from './parts';
import type { Layout } from './registry';

/** Slide of the `extended` trust level: sanitized author HTML below an optional title. */
export const htmlLayout: Layout = {
  type: 'html',
  fields: ['title', 'html'],
  css: `
.pnx-html .pnx-html-body{position:relative;flex:1;min-height:0;width:100%;font-size:var(--pnx-fs-body);line-height:1.4}
.pnx-html .pnx-html-body p{margin:0 0 .6em}
.pnx-html .pnx-html-body :is(ul,ol):not([class]){padding-left:1.2em;list-style:revert;margin:0 0 .6em}
.pnx-html .pnx-html-body :is(h1,h2,h3){font-family:var(--pnx-font-heading);line-height:1.1;margin:0 0 .4em}
.pnx-html .pnx-html-body img,.pnx-html .pnx-html-body svg{max-width:100%;height:auto}`,
  renderChecked: (slide) => {
    if (slide.type !== 'html')
      throw new Error(`Layout "html" cannot render a "${slide.type}" slide.`);
    const clean = sanitizeHtml(slide.html);
    const issues: Issue[] = clean.problems.map((p) =>
      warningIssue(p.code, p.params, { path: 'html' }),
    );
    const body: Html = html`${head(slide.title)}<div class="pnx-body"><div class="pnx-html-body" ${anim()}>${staticHtml(clean.html)}</div></div>`;
    return { html: body, issues };
  },
  render: (slide, ctx) => htmlLayout.renderChecked?.(slide, ctx).html ?? html``,
};
