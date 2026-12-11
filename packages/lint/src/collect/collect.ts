// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { CollectOptions, RawMeasurements } from './raw';
import type { Helpers } from './dom-measure';

/**
 * The whole measurement of a rendered page in print mode. Plain JSON out, nothing else leaves the
 * browser. Judging happens in Node, see rules/. Runs in the page, see dom-measure.ts for the rules.
 */
export async function collect(opts: CollectOptions, h: Helpers): Promise<RawMeasurements> {
  await document.fonts.ready;
  await Promise.all(Array.from(document.images).map((img) => img.decode().catch(() => undefined)));
  const dataEl = document.getElementById('pnx-data');
  const data = JSON.parse(dataEl?.textContent ?? '{}') as {
    aspect?: { w: number; h: number; fill?: unknown };
    slides?: { id: string; timingSec?: number; spokenWords?: number }[];
    watermark?: boolean;
  };
  const root = getComputedStyle(document.documentElement);
  const tokens = opts.tokenVars
    .map((name) => root.getPropertyValue(name).trim())
    .filter((value) => value !== '')
    .map((value) => h.toRgb(value));
  const slides = Array.from(document.querySelectorAll(opts.selectors.slide)).map((slide) =>
    h.measureSlide(slide, data, opts.selectors, opts.maxWords, h),
  );
  // A `fill` stage takes its size from the window, so the live size on the stage is the truth.
  const stageEl = document.querySelector('.pnx-stage');
  const css = stageEl === null ? undefined : getComputedStyle(stageEl);
  const live = {
    w: Number(css?.getPropertyValue('--pnx-w').trim()),
    h: Number(css?.getPropertyValue('--pnx-h').trim()),
  };
  return {
    stage: {
      ...(live.w > 0 && live.h > 0 ? live : (data.aspect ?? live)),
      ...(data.aspect?.fill === undefined ? {} : { fill: true }),
    },
    tokens,
    slides,
  };
}

/** Animations that still run with reduced motion on, in the document as it loaded. */
export function collectMotion(): { running: number; selectors: string[] } {
  const running = document
    .getAnimations()
    .filter((animation) => {
      const timing = animation.effect?.getComputedTiming();
      const target = (animation.effect as KeyframeEffect | null)?.target;
      if (timing === undefined || !(target instanceof Element)) return false;
      if (target.closest('.pnx-slide') === null || animation.playState === 'finished') return false;
      return timing.activeDuration === Infinity || Number(timing.activeDuration) > 200;
    })
    .flatMap((animation) => {
      const target = (animation.effect as KeyframeEffect).target;
      return target === null ? [] : [target];
    });
  const name = (el: Element): string =>
    `${el.tagName.toLowerCase()}${el.classList[0] === undefined ? '' : `.${el.classList[0]}`}`;
  return { running: running.length, selectors: running.slice(0, 3).map(name) };
}
