// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Slide } from '@pnyx/core';
import { anim, ownAnim } from '../css/animations';
import { html, join, NONE, staticHtml, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import { commandPanel } from './command';
import { defineLayout } from './define';
import { head } from './parts';
import { renderCycle } from './steps-cycle';
import { clickTicks, flowAttrs, loopAttrs, rowDot, stepStagger } from './steps-flow';

type StepsSlide = Extract<Slide, { type: 'steps' }>;

const LOOP = staticHtml(
  '<svg class="pnx-loop-arrow" viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true"><path d="M960 0v34q0 22-22 22H62q-22 0-22-22V8" fill="none" stroke="currentColor" stroke-width="3" stroke-dasharray="3 10" stroke-linecap="round"/><path d="M26 22l14-16 14 16" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
);

/**
 * The row of cards. Each card is a subgrid of four rows, so titles and texts start at the same
 * height in every card and a command sits at the foot. With commands the badge moves beside the
 * title to leave room. Every size the arrows and the travelling dot need is a custom property.
 */
const ROW_CSS = `
.pnx-steps .pnx-body{container-type:size}
.pnx-steps .pnx-wrap{width:100%;height:100%;display:flex;flex-direction:column;justify-content:center}
.pnx-steps .pnx-flow{--pnx-sg:calc(var(--pnx-gap)*2.6);--pnx-sp:48px;--pnx-sx:40px;--pnx-badge:calc(76px*var(--pnx-k,1));--pnx-bm:36px;--pnx-st:52px;--pnx-tx:34px;display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);grid-template-rows:auto auto 1fr auto;column-gap:var(--pnx-sg);row-gap:0;width:100%;min-height:min(62cqh,520px)}
.pnx-steps .pnx-flow[data-count="4"]{--pnx-sx:32px;--pnx-badge:calc(68px*var(--pnx-k,1));--pnx-st:46px;--pnx-tx:32px}
.pnx-steps .pnx-flow[data-count="5"]{--pnx-sg:calc(var(--pnx-gap)*2.2);--pnx-sp:40px;--pnx-sx:26px;--pnx-badge:calc(60px*var(--pnx-k,1));--pnx-bm:28px;--pnx-st:40px;--pnx-tx:32px}
.pnx-steps .pnx-flow[data-cmd]{--pnx-badge:calc(60px*var(--pnx-k,1));--pnx-bm:0px;--pnx-st:44px;--pnx-tx:32px}
.pnx-steps .pnx-flow[data-cmd]:not([data-count="3"]){--pnx-badge:calc(52px*var(--pnx-k,1));--pnx-st:36px}
.pnx-steps .pnx-step{font:inherit;position:relative;grid-row:span 4;display:grid;grid-template-rows:subgrid;grid-template-columns:auto minmax(0,1fr);row-gap:0;column-gap:18px;text-align:left;padding:var(--pnx-sp) var(--pnx-sx) calc(var(--pnx-sp)*.85);background:var(--pnx-surface);border:var(--pnx-bd);border-radius:var(--pnx-radius-card)}
.pnx-steps .pnx-step:not(:last-child)::after{content:"";position:absolute;z-index:2;right:calc((var(--pnx-sg) + calc(26px*var(--pnx-k,1)))/-2);top:calc(var(--pnx-sp) + var(--pnx-badge)/2 - calc(20px*var(--pnx-k,1)));width:calc(26px*var(--pnx-k,1));height:calc(40px*var(--pnx-k,1));background:var(--pnx-accent);clip-path:polygon(0 0,40% 0,100% 50%,40% 100%,0 100%,60% 50%)}
.pnx-steps .pnx-step-num{grid-row:1;grid-column:1;display:grid;place-items:center;width:var(--pnx-badge);height:var(--pnx-badge);margin-bottom:var(--pnx-bm);border-radius:50%;font-family:var(--pnx-font-mono);font-size:calc(var(--pnx-tx)*var(--pnx-scale-body));line-height:1.1;text-box:trim-both cap alphabetic;font-weight:700;color:var(--pnx-on-accent);background:var(--pnx-accent)}
.pnx-steps .pnx-step-title{grid-row:2;grid-column:1/-1;font-family:var(--pnx-font-heading);font-size:calc(var(--pnx-st)*var(--pnx-scale-title));line-height:1.08;font-weight:700;color:var(--pnx-ink);margin-bottom:16px;text-wrap:balance}
.pnx-steps .pnx-step-text{grid-row:3;grid-column:1/-1;font-size:calc(var(--pnx-tx)*var(--pnx-scale-body));line-height:1.32;color:var(--pnx-muted)}
.pnx-steps .pnx-flow[data-cmd] .pnx-step-title{grid-row:1;grid-column:2;align-self:center;margin:0}
.pnx-steps .pnx-flow[data-cmd] .pnx-step-text{grid-row:2;margin-top:24px}
.pnx-steps .pnx-caption{margin-top:40px;font-size:calc(34px*var(--pnx-scale-body));line-height:1.35;color:var(--pnx-muted);text-wrap:pretty}
.pnx-steps .pnx-loop{margin-top:20px;height:64px;flex:none;color:var(--pnx-accent);opacity:.8}
.pnx-steps .pnx-loop-arrow{width:100%;height:100%;display:block}
.pnx-steps .pnx-step>.pnx-cmd{grid-row:4;grid-column:1/-1;margin-top:28px}
.pnx-steps .pnx-flow:not([data-count="3"]) .pnx-cmd{padding:14px 16px}`;

/** One card of the row: its number, title, text and command. */
function stepCard(slide: StepsSlide, index: number, stagger: number | undefined): Html {
  const step = slide.steps[index];
  if (step === undefined) return NONE;
  return html`<li class="pnx-step" ${ownAnim(step.animate, stagger)}>
    <span class="pnx-step-num" aria-hidden="true">${text(String(index + 1))}</span>
    <h3 class="pnx-step-title">${inline(step.title)}</h3>
    ${step.text === undefined ? NONE : html`<p class="pnx-step-text">${inline(step.text)}</p>`}${commandPanel(step.command)}${rowDot(slide, index)}
  </li>`;
}

export const stepsLayout = defineLayout('steps', {
  fields: [
    'title',
    'steps',
    'caption',
    'loop',
    'flow',
    'arrows',
    'animate',
    'drive',
    'interval',
    'repeat',
  ],
  css: ROW_CSS,
  render: (slide, ctx) => {
    const top = head(slide.title);
    if (slide.flow === 'cycle') return renderCycle(slide, top);
    const stagger = stepStagger(slide);
    const commands = slide.steps.some((step) => step.command !== undefined);
    return html`${top}
      <div class="pnx-body">
        <div class="pnx-wrap"${flowAttrs(slide)}>
          <ol class="pnx-flow pnx-seq" data-count="${slide.steps.length}"${commands ? html` data-cmd` : NONE}>
            ${join(slide.steps.map((_step, index) => stepCard(slide, index, stagger)))}
          </ol>
          ${
            slide.loop === true
              ? html`<div class="pnx-loop" role="img" aria-label="${text(ctx.say('loopLabel'))}"${loopAttrs(slide)}>
                  ${LOOP}
                </div>`
              : NONE
          }${
            slide.caption === undefined
              ? NONE
              : html`<p class="pnx-caption" ${anim()}>${inline(slide.caption)}</p>`
          }${clickTicks(slide)}
        </div>
      </div>`;
  },
});
