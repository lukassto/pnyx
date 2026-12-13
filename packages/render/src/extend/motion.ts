// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { RENDER_DEFAULTS } from '../config/defaults';

const DEFAULT_ANIM = / data-anim="fade-up"/g;
const OWN = ' data-own';
const ANY_ANIM = /(?: data-own)? data-anim="[a-z0-9-]+"(?: data-stagger="\d+")?/g;
const DEFAULT_STAGGER = ` data-stagger="${RENDER_DEFAULTS.motion.staggerMs}"`;
const NAME = /^[a-z0-9][a-z0-9-]{0,47}$/;

/** Slide markup after animation attributes were applied. */
export interface Motion {
  readonly html: string;
  /** Build steps of the slide: the highest `data-build`. */
  readonly steps: number;
}

/** Theme-wide motion defaults. Absent values keep what the layouts write. */
export interface MotionDefaults {
  /** Entrance preset when the slide sets no `anim`. */
  readonly enter?: string | undefined;
  readonly stagger?: number | undefined;
  readonly duration?: number | undefined;
}

/** Replaces the default `fade-up` of every element that does not name its own preset. */
function replaceDefault(markup: string, name: string): string {
  return markup.replace(DEFAULT_ANIM, (match, offset: number) =>
    markup.slice(Math.max(0, offset - OWN.length), offset) === OWN ? match : ` data-anim="${name}"`,
  );
}

const START_TAG = /<[a-zA-Z][^<>]*>/g;

/** Adds the theme duration to a start tag that has a preset and no `data-duration` of its own. */
function withDuration(tag: string, ms: number): string {
  if (tag.includes(' data-duration="')) return tag;
  return tag.replace(
    / data-anim="([a-z0-9-]+)"/,
    (_m, name: string) => ` data-anim="${name}" data-duration="${ms}"`,
  );
}

/** The theme's stagger and duration on every element that keeps the layout default. */
function applyTiming(markup: string, defaults: MotionDefaults): string {
  let out = markup;
  if (defaults.stagger !== undefined)
    out = out.split(DEFAULT_STAGGER).join(` data-stagger="${Math.round(defaults.stagger)}"`);
  if (defaults.duration !== undefined) {
    const ms = Math.round(defaults.duration);
    out = out.replace(START_TAG, (tag) => withDuration(tag, ms));
  }
  return out;
}

/**
 * Applies the `anim` and `build` fields of a slide and the theme's motion defaults to the markup
 * of its layout. `anim: none` removes the entrance animations, any other name replaces the default
 * `fade-up` (the theme's `enter` does the same when the slide sets none), and `build: items`
 * reveals every animated element after the first one in steps.
 */
export function applyMotion(
  markup: string,
  anim: string | undefined,
  build: 'none' | 'items' | undefined,
  defaults: MotionDefaults = {},
): Motion {
  let out = markup;
  const name = anim ?? defaults.enter;
  if (name === 'none') out = out.replace(ANY_ANIM, '');
  else {
    if (name !== undefined && NAME.test(name)) out = replaceDefault(out, name);
    out = applyTiming(out, defaults);
  }
  if (build === 'items') {
    let n = 0;
    out = out.replace(/ data-anim="/g, (match) => {
      n += 1;
      return n === 1 ? match : ` data-build="${n - 1}"${match}`;
    });
  }
  let steps = 0;
  for (const m of out.matchAll(/ data-build="(\d{1,3})"/g)) steps = Math.max(steps, Number(m[1]));
  return { html: out, steps };
}
