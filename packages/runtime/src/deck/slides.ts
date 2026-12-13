// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { stepsOf } from '../logic/steps';
import { type ActivateHook, createHookRegistry, maxBuild } from '../logic/hooks';
import { preparePresets } from './presets';
import { createAnimationStarter } from './slide-animation';
import { createSlideTransition } from './slide-transition';
import type { Env } from '../dom/env';
import { setVar } from '../dom/h';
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

/**
 * The window shows the colour of the slide on show wherever the stage does not reach (a window
 * beyond the fill range, a sub-pixel gap), so a slide that sets its own background has no band of the
 * deck colour beside it. A transparent slide leaves the deck colour.
 */
function paintEdge(env: Env, stage: HTMLElement, node: HTMLElement): void {
  const viewport = stage.parentElement;
  if (!viewport) return;
  const colour = env.win.getComputedStyle(node).backgroundColor;
  if (colour === '' || colour === 'transparent' || /^rgba\(.*,\s*0\)$/.test(colour))
    viewport.style.removeProperty('--pnx-edge');
  else setVar(viewport, '--pnx-edge', colour);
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

/** What a slide change tells author CSS and scripts. */
interface Change {
  readonly slide: number;
  readonly step: number;
  readonly steps: number;
  readonly total: number;
  readonly dir: 'forward' | 'back';
}

/**
 * Publishes the position for CSS: `data-pnx-step` and `data-pnx-dir` on the slide, with
 * `--pnx-step`, `--pnx-steps` and `--pnx-progress` (0 to 1 through its build steps), and
 * `--pnx-index` and `--pnx-deck-progress` on the stage, so layouts and scenes can follow the talk.
 */
function expose(stage: HTMLElement, node: HTMLElement, c: Change): void {
  node.setAttribute('data-pnx-step', String(c.step));
  node.setAttribute('data-pnx-dir', c.dir);
  setVar(node, '--pnx-step', c.step);
  setVar(node, '--pnx-steps', c.steps);
  setVar(node, '--pnx-progress', c.steps > 0 ? Math.min(1, c.step / c.steps) : 1);
  setVar(stage, '--pnx-index', c.slide);
  setVar(stage, '--pnx-deck-progress', c.total > 1 ? c.slide / (c.total - 1) : 1);
}

/** Fires `pnx:leave` on the slide that was on show, and `pnx:enter` or `pnx:step` on the new one. */
function announce(
  env: Env,
  left: HTMLElement | undefined,
  node: HTMLElement,
  c: Change,
  entering: boolean,
): void {
  const detail = { index: c.slide, step: c.step, steps: c.steps, dir: c.dir };
  if (entering && left !== undefined)
    left.dispatchEvent(new env.win.CustomEvent('pnx:leave', { detail, bubbles: true }));
  node.dispatchEvent(
    new env.win.CustomEvent(entering ? 'pnx:enter' : 'pnx:step', { detail, bubbles: true }),
  );
}

/** Slide visibility, build steps, animation triggers and transitions.
 * Animations are skipped in `?static`, `?print` and with reduced motion. Transitions are skipped
 * in `?static` and `?print`, and reduced motion keeps a short cross-fade.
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
  const transition = createSlideTransition(env, {
    nodes,
    fallback: dflt,
    calm: mode.isStatic || mode.print,
    reduced: mode.reduced,
  });

  const apply = (slide: number, step: number): void => {
    const entering = slide !== current;
    markActive(nodes, slide, entering);
    const node = nodes[slide];
    if (!node) return;
    paintEdge(env, stage, node);
    const forward = slide > current || (slide === current && step >= currentStep);
    const change: Change = {
      slide,
      step,
      steps: steps[slide] ?? 0,
      total: nodes.length,
      dir: forward ? 'forward' : 'back',
    };
    // Layouts light a part per step with CSS, such as the flows of `steps` and the scenes.
    expose(stage, node, change);
    if (entering || step !== currentStep) announce(env, nodes[current], node, change, entering);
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
