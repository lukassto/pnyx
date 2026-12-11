// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '@pnyx/core';
import type { Slide } from '@pnyx/core';
import { html, join, NONE, staticHtml, text } from '../html/safe';
import type { Html } from '../html/safe';

type StepsSlide = Extract<Slide, { type: 'steps' }>;

/** Milliseconds between two steps of `animate: sequence`, slow enough to read the order. */
export const SEQUENCE_MS = 420;

/** Whether the slide uses any of the flow fields. Without them the layout is the plain row. */
const usesFlow = (slide: StepsSlide): boolean =>
  slide.flow !== undefined ||
  slide.arrows !== undefined ||
  slide.animate !== undefined ||
  slide.drive !== undefined ||
  slide.interval !== undefined ||
  slide.repeat !== undefined;

/** The light moves only for `pulse` and `travel`. */
const lights = (slide: StepsSlide): boolean =>
  slide.animate === 'pulse' || slide.animate === 'travel';

/** A ring or a loop line goes back to the first step. */
const closes = (slide: StepsSlide): boolean => slide.flow === 'cycle' || slide.loop === true;

/** Timing of a self-moving light; the dot runs for exactly one interval. */
function autoAttrs(interval: number | undefined, repeat: string | undefined): Html {
  const ms = interval ?? DEFAULTS.design.interval.initial;
  return html` data-interval="${ms}" data-repeat="${text(repeat ?? 'once')}" style="--pnx-dot-ms:${ms}ms"`;
}

/**
 * The attributes of the flow wrapper. All values are closed names or checked integers. The
 * stylesheet keys on them, and the deck runtime reads `data-drive`, `data-interval` and
 * `data-repeat` to move the light by itself.
 */
export function flowAttrs(slide: StepsSlide): Html {
  if (!usesFlow(slide)) return NONE;
  const lit = lights(slide);
  const drive = lit ? (slide.drive ?? 'click') : undefined;
  const parts = [
    html` data-flow="${text(slide.flow ?? 'line')}"`,
    html` data-arrows="${text(slide.arrows ?? (slide.flow === 'cycle' ? 'curve' : 'chevron'))}"`,
    html` data-animate="${text(slide.animate ?? 'none')}"`,
    drive === undefined ? NONE : html` data-drive="${text(drive)}"`,
    drive === 'auto' ? autoAttrs(slide.interval, slide.repeat) : NONE,
    closes(slide) ? html` data-closes` : NONE,
  ];
  return join(parts);
}

/**
 * Hidden markers that give a click-driven light its build steps: one per step, plus one for the
 * way back to the first step when the flow closes. The runtime marks the step on the slide.
 */
export function clickTicks(slide: StepsSlide): Html {
  if (!lights(slide) || slide.drive === 'auto') return NONE;
  const count = slide.steps.length + (closes(slide) ? 1 : 0);
  return join(
    Array.from(
      { length: count },
      (_v, i) => html`<i class="pnx-tick" data-build="${i + 1}" hidden></i>`,
    ),
  );
}

/** The dot that runs from a step to the next one in a row, for `animate: travel`. */
export function rowDot(slide: StepsSlide, index: number): Html {
  if (slide.animate !== 'travel' || slide.flow === 'cycle') return NONE;
  if (index === slide.steps.length - 1) return NONE;
  return html`<span class="pnx-dot-track" data-k="${index + 1}" aria-hidden="true"
    ><i class="pnx-dot"></i
  ></span>`;
}

/** The stagger of the step cards: slower for `sequence`, so the order reads. */
export const stepStagger = (slide: StepsSlide): number | undefined =>
  slide.animate === 'sequence' ? SEQUENCE_MS : undefined;

/** The loop line under a row; with `sequence` it appears after the last step. */
export function loopAttrs(slide: StepsSlide): Html {
  return slide.animate === 'sequence'
    ? staticHtml(` data-anim="fade-in" data-delay="${slide.steps.length * SEQUENCE_MS}"`)
    : NONE;
}
