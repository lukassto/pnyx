// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';
import { staticHtml } from '../html/safe';
import type { Html } from '../html/safe';

/**
 * Entrance animation presets. An element opts in with `data-anim="<name>"`, the deck runtime starts
 * it by adding `data-anim-run` and reads `data-delay`, `data-duration` and `data-stagger` (ms).
 * The runtime stylesheet ships the presets in `RUNTIME_PRESETS`. A theme or project adds more by
 * giving `animationCss` keyframes: CSS only, composited properties (opacity, transform, filter).
 */
export const RUNTIME_PRESETS = ['fade-in', 'fade-up', 'slide-left', 'zoom', 'blur-in'] as const;

/** A named animation. */
export interface AnimationPreset {
  /** Body of the `@keyframes` rule. */
  readonly keyframes: string;
}

type AnimationName = (typeof RUNTIME_PRESETS)[number];

const DEFAULT_ANIMATION: AnimationName = 'fade-up';

const NAME = /^[a-z][a-z0-9-]{0,31}$/;
const FRAMES = /^[a-z0-9%.,:;()\s{}-]*$/i;

/** The animation attributes of a layout element, with the stagger from the design system. */
export const anim = (name: string = DEFAULT_ANIMATION, stagger?: number): Html =>
  staticHtml(` data-anim="${name}" data-stagger="${stagger ?? RENDER_DEFAULTS.motion.staggerMs}"`);

/**
 * The entrance of one item that names its own preset (`animate` on a card or a step). `data-own`
 * keeps the slide's `anim` and the theme's `enter` from replacing it. The name is a checked slug.
 */
export const ownAnim = (name: string | undefined, stagger?: number): Html =>
  name === undefined || !NAME.test(name)
    ? anim(DEFAULT_ANIMATION, stagger)
    : staticHtml(
        ` data-own data-anim="${name}" data-stagger="${stagger ?? RENDER_DEFAULTS.motion.staggerMs}"`,
      );

/** CSS for extra presets. Names and keyframe bodies are checked, anything else is dropped. */
export function animationCss(extra: Readonly<Record<string, AnimationPreset>> = {}): string {
  return Object.entries(extra)
    .filter(
      ([name, preset]) =>
        NAME.test(name) &&
        FRAMES.test(preset.keyframes) &&
        !RUNTIME_PRESETS.includes(name as never),
    )
    .map(
      ([name, preset]) =>
        `@keyframes pnx-a-${name}{${preset.keyframes}}\n[data-anim-run][data-anim="${name}"]{animation-name:pnx-a-${name}}`,
    )
    .join('\n');
}
