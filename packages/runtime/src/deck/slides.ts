// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { stepsOf } from '../logic/steps';
import { type ActivateHook, createHookRegistry, maxBuild } from '../logic/hooks';
import { preparePresets } from './presets';
import { createAnimationStarter } from './slide-animation';
import { createSlideTransition } from './slide-transition';
import type { Env } from '../dom/env';
import type { Mode } from '../dom/data';
import type { TbData } from '../types';

/** The slides of the page: visibility, build steps and activation hooks. */
export interface Slides {
  /** Build steps per slide, counted from `data-build` in the markup. */
  readonly steps: readonly number[];
  show(slide: number, step: number): void;
  onActivate(fn: ActivateHook): () => void;
}

/** Only the slide on show is active and reachable; leaving a slide resets its running animations. */
function markActive(nodes: readonly HTMLElement[], slide: number, entering: boolean): void {
  nodes.forEach((node, i) => {
    const active = i === slide;
    node.classList.toggle('is-active', active);
    node.toggleAttribute('inert', !active);
    if (!active && entering)
      node.querySelectorAll('[data-anim-run]').forEach((e) => e.removeAttribute('data-anim-run'));
  });
}

type Run = (el: HTMLElement, index: number) => void;

/** Shows the build steps up to `step`, and starts the animation of an element that just appeared. */
function revealBuilds(node: HTMLElement, step: number, run: Run): void {
  node.querySelectorAll<HTMLElement>('[data-build]').forEach((e) => {
    const built = Number(e.getAttribute('data-build')) <= step;
    const was = e.classList.contains('is-built');
    e.classList.toggle('is-built', built);
    if (built && !was && e.hasAttribute('data-anim') && e.getAttribute('data-trigger') !== 'hover')
      run(e, 0);
  });
}

/** Starts the animations of a slide that trigger on entering, staggered in document order. */
function startEntrance(node: HTMLElement, run: Run): void {
  let idx = 0;
  node.querySelectorAll<HTMLElement>('[data-anim]:not([data-build])').forEach((e) => {
    if ((e.getAttribute('data-trigger') ?? 'enter') === 'enter') run(e, idx++);
  });
}

/** Slide visibility, build steps, animation triggers and transitions.
 * Animations and transitions are skipped in `?static`, `?print` and with reduced motion.
 */
export function createSlides(
  env: Env,
  stage: HTMLElement,
  data: TbData,
  mode: Mode,
  dflt: string | null,
): Slides {
  const nodes = Array.from(stage.querySelectorAll<HTMLElement>('.pnx-slide'));
  const steps = stepsOf(data.slides, (i) =>
    maxBuild(
      Array.from(nodes[i]?.querySelectorAll('[data-build]') ?? [], (e) =>
        e.getAttribute('data-build'),
      ),
    ),
  );
  const hooks = createHookRegistry();
  const calm = mode.isStatic || mode.print || mode.reduced;
  let current = -1;
  let currentStep = -1;
  if (!calm) preparePresets(stage);
  const run = createAnimationStarter(env, calm);
  const transition = createSlideTransition(env, { nodes, fallback: dflt, calm });

  const apply = (slide: number, step: number): void => {
    const entering = slide !== current;
    markActive(nodes, slide, entering);
    const node = nodes[slide];
    if (!node) return;
    // Layouts light a part per step with CSS, such as the flows of `steps`.
    node.setAttribute('data-pnx-step', String(step));
    revealBuilds(node, step, run);
    if (entering) startEntrance(node, run);
    if (entering || step !== currentStep)
      hooks.fire({ index: slide, id: data.slides[slide]?.id ?? '', step, element: node });
    current = slide;
    currentStep = step;
  };

  return {
    steps,
    onActivate: hooks.add,
    show: (slide, step) => transition(current, slide, () => apply(slide, step)),
  };
}
