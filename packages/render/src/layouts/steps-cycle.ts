// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Slide } from '@pnyx/core';
import { ownAnim } from '../css/animations';
import { html, join, NONE, text } from '../html/safe';
import type { Html } from '../html/safe';
import { inline } from '../html/inline';
import { clickTicks, flowAttrs, SEQUENCE_MS, stepStagger } from './steps-flow';
import { placeCards, RING, ringArcs } from './steps-geometry';

type StepsSlide = Extract<Slide, { type: 'steps' }>;

/** The connectors of the ring as SVG. Path data comes from the fixed table, never from the deck. */
function ringSvg(slide: StepsSlide): Html {
  if (slide.arrows === 'none') return NONE;
  const arcs = ringArcs(slide.steps.length, slide.arrows !== 'line');
  const travel = slide.animate === 'travel';
  return html`<svg
    class="pnx-ring"
    viewBox="0 0 ${RING.w} ${RING.h}"
    preserveAspectRatio="xMidYMid meet"
    aria-hidden="true"
    >${join(
      arcs.map(
        (arc, i) =>
          html`<g class="pnx-arc" data-k="${i + 1}" style="--pnx-ad:${(i + 1) * SEQUENCE_MS}ms"
            ><path class="pnx-arc-line" d="${text(arc.d)}" pathLength="1" /><path
              class="pnx-arc-head"
              d="${text(arc.head)}"
            />${
              travel
                ? html`<circle
                  class="pnx-dot"
                  data-k="${i + 1}"
                  r="11"
                  style="${text(`offset-path:path('${arc.d}')`)}"
                />`
                : NONE
            }</g
          >`,
      ),
    )}</svg
  >`;
}

/** Steps on a ring: numbered cards at fixed places and arcs that close the loop. */
export function renderCycle(slide: StepsSlide, head: Html): Html {
  const places = placeCards(slide.steps.length);
  const stagger = stepStagger(slide);
  return html`${head}
    <div class="pnx-body">
      <div class="pnx-wrap pnx-cycle" data-count="${slide.steps.length}" ${flowAttrs(slide)}>
        ${ringSvg(slide)}
        <ol class="pnx-flow pnx-seq" data-count="${slide.steps.length}">
          ${join(
            slide.steps.map((step, index) => {
              const p = places[index] ?? { left: 0, top: 0, width: 25, height: 30 };
              const box = `--x:${p.left}%;--y:${p.top}%;--w:${p.width}%;--h:${p.height}%`;
              return html`<li class="pnx-step" ${ownAnim(step.animate, stagger)} style="${text(box)}">
                <span class="pnx-step-badge">${index + 1}</span>
                <h3 class="pnx-step-title">${inline(step.title)}</h3>
                ${
                  step.text === undefined
                    ? NONE
                    : html`<p class="pnx-step-text">${inline(step.text)}</p>`
                }
              </li>`;
            }),
          )}
        </ol>
        ${clickTicks(slide)}
      </div>
    </div>`;
}
