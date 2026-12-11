// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ownAnim } from '../css/animations';
import { html, join, staticHtml, text } from '../html/safe';
import { inline } from '../html/inline';
import { defineLayout } from './define';
import { head } from './parts';
import { renderCycle } from './steps-cycle';
import { clickTicks, flowAttrs, loopAttrs, rowDot, stepStagger } from './steps-flow';

const LOOP = staticHtml(
  '<svg class="pnx-loop-arrow" viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true"><path d="M960 0v34q0 22-22 22H62q-22 0-22-22V8" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="3 10" stroke-linecap="round"/><path d="M26 22l14-16 14 16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
);

export const stepsLayout = defineLayout('steps', {
  fields: ['title', 'steps', 'loop', 'flow', 'arrows', 'animate', 'drive', 'interval', 'repeat'],
  css: `
.pnx-steps .pnx-flow{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:var(--pnx-gap);width:100%;min-height:calc(80%)}
.pnx-steps .pnx-step{font:inherit;position:relative;text-align:left;padding:56px 40px 48px;min-height:430px;background:var(--pnx-surface);border:var(--pnx-bd);border-radius:var(--pnx-radius-card)}
.pnx-steps .pnx-step:not(:last-child)::after{content:"";position:absolute;right:calc(var(--pnx-gap)/-2 - 9px);top:96px;width:18px;height:18px;border:solid var(--pnx-accent);border-width:4px 4px 0 0;transform:rotate(45deg);z-index:2}
.pnx-steps .pnx-step-num{display:block;width:fit-content;font-family:var(--pnx-font-mono);font-size:88px;line-height:1.1;padding-block:.04em;font-weight:700;color:var(--pnx-accent);margin-bottom:40px}
.pnx-steps .pnx-step-title{font-family:var(--pnx-font-heading);font-size:calc(52px*var(--pnx-scale-title));line-height:1.08;font-weight:700;margin-bottom:16px}
.pnx-steps .pnx-step-text{font-size:calc(36px*var(--pnx-scale-body));line-height:1.3;color:var(--pnx-muted)}
.pnx-steps .pnx-flow[data-count="5"] .pnx-step{padding:44px 28px 40px}
.pnx-steps .pnx-flow[data-count="5"] .pnx-step-num{font-size:64px;margin-bottom:28px}
.pnx-steps .pnx-flow[data-count="5"] .pnx-step-title{font-size:calc(44px*var(--pnx-scale-title))}
.pnx-steps .pnx-flow[data-count="5"] .pnx-step-text{font-size:calc(32px*var(--pnx-scale-body))}
.pnx-steps .pnx-wrap{width:100%;height:100%}
.pnx-steps .pnx-loop{margin-top:20px;height:64px;color:var(--pnx-accent);opacity:.8}
.pnx-steps .pnx-loop-arrow{width:100%;height:100%;display:block}`,
  render: (slide, ctx) => {
    const top = head(slide.title);
    if (slide.flow === 'cycle') return renderCycle(slide, top);
    const stagger = stepStagger(slide);
    return html`${top}
      <div class="pnx-body">
        <div class="pnx-wrap"${flowAttrs(slide)}>
          <ol class="pnx-flow pnx-seq" data-count="${slide.steps.length}">
            ${join(
              slide.steps.map(
                (step, index) =>
                  html`<li class="pnx-step" ${ownAnim(step.animate, stagger)}>
                    <span class="pnx-step-num">${text(String(index + 1).padStart(2, '0'))}</span>
                    <h3 class="pnx-step-title">${inline(step.title)}</h3>
                    ${
                      step.text === undefined
                        ? html``
                        : html`<p class="pnx-step-text">${inline(step.text)}</p>`
                    }${rowDot(slide, index)}
                  </li>`,
              ),
            )}
          </ol>
          ${
            slide.loop === true
              ? html`<div class="pnx-loop" role="img" aria-label="${text(ctx.say('loopLabel'))}"${loopAttrs(slide)}>
                  ${LOOP}
                </div>`
              : html``
          }${clickTicks(slide)}
        </div>
      </div>`;
  },
});
