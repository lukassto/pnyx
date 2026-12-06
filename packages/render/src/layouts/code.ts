// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS, parseHighlightSpec, stepsOfLine } from '@pnyx/core';
import { anim } from '../css/animations';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import type { CodeToken } from '../types';
import { defineLayout } from './define';
import { head } from './parts';

const token = (t: CodeToken): Html =>
  t.kind === undefined
    ? text(t.text)
    : html`<span class="tk-${text(t.kind)}">${text(t.text)}</span>`;

/**
 * Step highlighting: the panel has one marker per later step, and the runtime builds markers like
 * any other `data-build` element. CSS reads the markers with :has(), so no script is needed. Rules
 * of later steps come later and have the same weight, so the latest built step wins.
 */
const stepCss = (): string => {
  const rules: string[] = [];
  for (let g = 1; g <= DEFAULTS.visuals.maxHighlightSteps; g += 1) {
    const at = `.pnx-code .pnx-code-panel[data-steps]${g === 1 ? '' : `:has(.pnx-hl-mark[data-build="${g - 1}"].is-built)`}`;
    rules.push(
      `${at} .pnx-ln:not([data-g~="${g}"]){opacity:.4;background:none;box-shadow:none}`,
      `${at} .pnx-ln[data-g~="${g}"]{opacity:1;background:color-mix(in srgb,var(--pnx-accent) 14%,transparent);box-shadow:inset 5px 0 0 var(--pnx-accent)}`,
    );
  }
  return rules.join('\n');
};

export const codeLayout = defineLayout('code', {
  fields: ['title', 'language', 'code', 'caption', 'highlight'],
  css: `
.pnx-code .pnx-code-wrap{width:100%;display:flex;flex-direction:column;min-height:76%}
.pnx-code .pnx-code-panel{width:100%;flex:1;min-height:45%;display:flex;flex-direction:column;background:var(--pnx-surface);border:var(--pnx-bd);border-radius:var(--pnx-radius-card);overflow:hidden}
.pnx-code .pnx-code-bar{display:flex;align-items:center;gap:12px;padding:18px 28px;background:var(--pnx-bg-alt);border-bottom:var(--pnx-bd);font-family:var(--pnx-font-mono);font-size:22px;color:var(--pnx-muted)}
.pnx-code .pnx-code-bar i{width:14px;height:14px;border-radius:50%;background:var(--pnx-line)}
.pnx-code .pnx-code-bar span{margin-left:auto;letter-spacing:.06em;text-transform:uppercase}
.pnx-code pre{margin:0;padding:32px 0;flex:1;display:flex;flex-direction:column;justify-content:center;font-family:var(--pnx-font-mono);font-size:30px;line-height:1.6;overflow:hidden}
.pnx-code .pnx-code-panel[data-lines="long"] pre{padding:20px 0;line-height:1.42}
.pnx-code .pnx-ln{display:block;padding:0 36px 0 0;white-space:pre;position:relative;min-height:1.4em}
.pnx-code .pnx-ln::before{content:attr(data-n);display:inline-block;width:84px;padding-right:28px;text-align:right;color:var(--pnx-dim)}
.pnx-code .pnx-ln[data-hl]{background:color-mix(in srgb,var(--pnx-accent) 14%,transparent);box-shadow:inset 5px 0 0 var(--pnx-accent)}
.pnx-code .pnx-ln{transition:opacity .25s}
.pnx-code .pnx-hl-mark{position:absolute;width:0;height:0;overflow:hidden}
${stepCss()}
.pnx-print .pnx-code .pnx-code-panel[data-steps] .pnx-ln{opacity:1!important;background:none!important;box-shadow:none!important}
.pnx-print .pnx-code .pnx-code-panel[data-steps] .pnx-ln[data-g]{background:color-mix(in srgb,var(--pnx-accent) 14%,transparent)!important;box-shadow:inset 5px 0 0 var(--pnx-accent)!important}
.pnx-code .pnx-caption{margin-top:24px;font-size:26px;color:var(--pnx-muted)}
.pnx-code .tk-keyword{color:var(--pnx-accent)}.pnx-code .tk-string{color:var(--pnx-good)}
.pnx-code .tk-comment{color:var(--pnx-muted);font-style:italic}.pnx-code .tk-number,.pnx-code .tk-type{color:var(--pnx-accent-alt)}
.pnx-code .tk-function{color:var(--pnx-accent-alt)}.pnx-code .tk-punctuation{color:var(--pnx-muted)}`,
  render: (slide, ctx) => {
    const plain = slide.code.replace(/\n$/, '').split('\n');
    const lines = ctx.highlight?.(slide.code.replace(/\n$/, ''), slide.language);
    const spec =
      typeof slide.highlight === 'string' ? parseHighlightSpec(slide.highlight) : undefined;
    const groups = spec?.ok === true ? spec.groups : undefined;
    const marked = new Set(Array.isArray(slide.highlight) ? slide.highlight : []);
    const rows = plain.map((line, index) => {
      const tokens = lines?.[index];
      const content = tokens === undefined ? text(line) : join(tokens.map(token));
      const own = groups === undefined ? [] : stepsOfLine(groups, index + 1);
      const flag = marked.has(index + 1) ? html` data-hl="1"` : NONE;
      const steps = own.length === 0 ? NONE : html` data-g="${text(own.join(' '))}"`;
      return html`<span class="pnx-ln" data-n="${index + 1}" ${flag}${steps}>${content}</span>`;
    });
    return html`${head(slide.title)}
      <div class="pnx-body">
        <div class="pnx-code-wrap">
          <div class="pnx-code-panel" ${anim()} data-lines="${text(plain.length > 10 ? 'long' : 'short')}"${groups === undefined ? NONE : html` data-steps="${groups.length}"`}>
            ${join((groups ?? []).slice(1).map((_, i) => html`<i class="pnx-hl-mark" data-build="${i + 1}" aria-hidden="true"></i>`))}
            <div class="pnx-code-bar"><i></i><i></i><i></i><span>${text(slide.language)}</span></div>
            <pre><code>${join(rows)}</code></pre>
          </div>
          ${
            slide.caption === undefined
              ? NONE
              : html`<p class="pnx-caption" ${anim()}>${inline(slide.caption)}</p>`
          }
        </div>
      </div>`;
  },
});
