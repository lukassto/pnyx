// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import { RING } from './steps-geometry';

const MAX = DEFAULTS.items.steps.max;
const MIN = DEFAULTS.items.steps.min;
const W = '.pnx-steps .pnx-wrap';
const C = '.pnx-steps .pnx-wrap.pnx-cycle .pnx-flow';

/** The ring: a box with the proportions of the geometry table, cards placed in percent of it. */
const CYCLE = `
.pnx-steps .pnx-body:has(>.pnx-cycle){container-type:size;justify-content:center;align-items:center}
${W}.pnx-cycle{position:relative;width:min(100cqw,calc(100cqh*${(RING.w / RING.h).toFixed(4)}));height:auto;aspect-ratio:${RING.w}/${RING.h};margin:auto}
.pnx-steps .pnx-cycle .pnx-flow{position:absolute;inset:0;display:block;min-height:0}
${C} .pnx-step{position:absolute;left:var(--x);top:var(--y);width:var(--w);height:var(--h);min-height:0;padding:calc(40px*var(--pnx-k,1)) calc(32px*var(--pnx-k,1)) calc(24px*var(--pnx-k,1));display:flex;flex-direction:column;justify-content:flex-start;gap:10px}
${C} .pnx-step::after{content:none}
${C} .pnx-step-badge{position:absolute;left:calc(-22px*var(--pnx-k,1));top:calc(-22px*var(--pnx-k,1));display:grid;place-items:center;width:calc(56px*var(--pnx-k,1));height:calc(56px*var(--pnx-k,1));border-radius:50%;font-family:var(--pnx-font-mono);font-size:calc(28px*var(--pnx-k,1));line-height:1;text-box:trim-both cap alphabetic;font-weight:700;color:var(--pnx-on-accent);background:var(--pnx-accent)}
${C} .pnx-step-title{font-size:calc(38px*var(--pnx-scale-title));margin:0}
${C} .pnx-step-text{font-size:calc(26px*var(--pnx-scale-body));line-height:1.28}
.pnx-steps .pnx-ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.pnx-steps .pnx-arc{fill:none;stroke:var(--pnx-accent);stroke-width:4;stroke-linecap:round;stroke-linejoin:round;opacity:.75}
.pnx-steps .pnx-arc .pnx-arc-line{stroke-dasharray:1}
.pnx-steps .pnx-arc .pnx-dot{fill:var(--pnx-accent);stroke:none;filter:drop-shadow(0 0 8px var(--pnx-accent))}
`;

/** Arrows between the cards of a row: the chevron, a line with a head, or none. */
const ROW = `
${W}[data-arrows="none"] .pnx-step::after{content:none}
${W}[data-arrows="none"] .pnx-flow{--pnx-sg:var(--pnx-gap)}
${W}:is([data-arrows="line"],[data-arrows="curve"]) .pnx-step:not(:last-child)::after{right:calc(var(--pnx-sg)*-1 + 10px);top:calc(var(--pnx-sp) + var(--pnx-badge)/2 - calc(14px*var(--pnx-k,1)));width:calc(var(--pnx-sg) - 20px);height:calc(28px*var(--pnx-k,1));background:var(--pnx-accent);clip-path:polygon(0 43%,calc(100% - calc(18px*var(--pnx-k,1))) 43%,calc(100% - calc(18px*var(--pnx-k,1))) 0,100% 50%,calc(100% - calc(18px*var(--pnx-k,1))) 100%,calc(100% - calc(18px*var(--pnx-k,1))) 57%,0 57%)}
.pnx-steps .pnx-dot-track{position:absolute;left:calc(var(--pnx-sx) + var(--pnx-badge)/2);top:calc(var(--pnx-sp) + var(--pnx-badge)/2);width:calc(100% + var(--pnx-sg));height:0;pointer-events:none;z-index:3}
.pnx-steps .pnx-dot-track .pnx-dot{position:absolute;left:0;top:0;width:calc(18px*var(--pnx-k,1));height:calc(18px*var(--pnx-k,1));margin:calc(-9px*var(--pnx-k,1)) 0 0 calc(-9px*var(--pnx-k,1));border-radius:50%;background:var(--pnx-accent);box-shadow:0 0 calc(18px*var(--pnx-k,1)) calc(4px*var(--pnx-k,1)) color-mix(in srgb,var(--pnx-accent) 60%,transparent);offset-path:inset(0);offset-rotate:0deg}
`;

/**
 * `sequence`: each arrow appears after its step, each arc draws itself in turn. Arrows wait hidden
 * only on the live stage, so print, static pages and thumbnails show them all.
 */
const SEQUENCE = `
html:not(.pnx-static) .pnx-viewport ${W}[data-animate="sequence"] .pnx-step:not(:last-child)::after{opacity:0}
${W}[data-animate="sequence"] .pnx-step[data-anim-run]::after{animation:pnx-flow-in .4s calc(var(--pnx-anim-delay,0ms) + 280ms) both}
.pnx-slide.is-active ${W}[data-animate="sequence"] .pnx-arc-line{animation:pnx-flow-draw .5s var(--pnx-ad) both}
.pnx-slide.is-active ${W}[data-animate="sequence"] .pnx-arc-head{animation:pnx-flow-in .2s calc(var(--pnx-ad) + 420ms) both}
@keyframes pnx-flow-in{from{opacity:0}to{opacity:1}}
@keyframes pnx-flow-draw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}
`;

/** The light: dimmed steps, the lit one with an accent border and glow, the dot on its way. */
const LIGHT = `
${W}[data-drive] .pnx-step{transition:opacity .35s,border-color .35s,box-shadow .35s}
.pnx-steps:not([data-pnx-step="0"])[data-pnx-step] .pnx-wrap[data-drive="click"] .pnx-step,${W}[data-tick] .pnx-step{opacity:.5}
${W}[data-drive] .pnx-dot{opacity:0}
${W}[data-drive="click"] .pnx-dot{--pnx-dot-n:infinite}
@keyframes pnx-flow-travel{0%{offset-distance:0%;opacity:0}12%{opacity:1}88%{opacity:1}100%{offset-distance:var(--pnx-dot-end,100%);opacity:0}}
.pnx-steps .pnx-dot-track .pnx-dot{--pnx-dot-end:50%}
.pnx-steps .pnx-loop{transition:opacity .35s,filter .35s}
@supports not (offset-path:inset(0)){.pnx-steps .pnx-dot{display:none}}
@media (prefers-reduced-motion:reduce){.pnx-steps .pnx-dot{display:none}}
.pnx-static .pnx-steps .pnx-dot{display:none}
`;

const LIT =
  'opacity:1;border-color:var(--pnx-accent);box-shadow:0 0 0 1px var(--pnx-accent),0 0 64px -12px color-mix(in srgb,var(--pnx-accent) 70%,transparent)';
const DOT_RUN =
  'animation:pnx-flow-travel var(--pnx-dot-ms,1400ms) linear var(--pnx-dot-n,1) both;opacity:1';

/** The selectors that hold step `k`: the step on the slide (click) or the tick (auto). */
const at = (k: number, tail: string): string =>
  `.pnx-steps[data-pnx-step="${k}"] .pnx-wrap[data-drive="click"] ${tail},${W}[data-tick="${k}"] ${tail}`;

/** One rule per step number, written out because CSS cannot compare an attribute with an index. */
function stepRules(): string {
  const rules: string[] = [];
  for (let k = 1; k <= MAX; k += 1) {
    rules.push(`${at(k, `.pnx-step:nth-child(${k})`)}{${LIT}}`);
    rules.push(
      `${at(k, `.pnx-dot[data-k="${k}"]`)},${at(k, `.pnx-dot-track[data-k="${k}"] .pnx-dot`)}{${DOT_RUN}}`,
    );
    rules.push(`${at(k, `.pnx-arc[data-k="${k}"]`)}{opacity:1;stroke-width:6}`);
  }
  for (const n of Array.from({ length: MAX - MIN + 1 }, (_v, i) => MIN + i)) {
    const back = `.pnx-steps[data-pnx-step="${n + 1}"] .pnx-wrap[data-drive="click"][data-closes]`;
    rules.push(`${back} .pnx-flow[data-count="${n}"] .pnx-step:first-child{${LIT}}`);
    rules.push(
      `${at(n, `.pnx-flow[data-count="${n}"]~.pnx-loop`)}{opacity:1;filter:drop-shadow(0 0 10px var(--pnx-accent))}`,
    );
  }
  return rules.join('\n');
}

/** CSS of the flow features, only when a slide uses them. */
export function flowCss(markup: string): string {
  if (!markup.includes(' data-flow="')) return '';
  const cycle = markup.includes(' data-flow="cycle"') ? CYCLE : '';
  const lit = markup.includes(' data-drive="') ? `${LIGHT}${stepRules()}` : '';
  const seq = markup.includes(' data-animate="sequence"') ? SEQUENCE : '';
  return `${cycle}${ROW}${seq}${lit}`;
}
