// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

const DEFAULT_ANIM = ' data-anim="fade-up"';
const ANY_ANIM = / data-anim="[a-z0-9-]+"(?: data-stagger="\d+")?/g;

/** Slide markup after animation attributes were applied. */
export interface Motion {
  readonly html: string;
  /** Build steps of the slide: the highest `data-build`. */
  readonly steps: number;
}

/**
 * Applies the `anim` and `build` fields of a slide to the markup of its layout. `anim: none`
 * removes the entrance animations, any other name replaces the default `fade-up`, and
 * `build: items` reveals every animated element after the first one in steps.
 */
export function applyMotion(
  markup: string,
  anim: string | undefined,
  build: 'none' | 'items' | undefined,
): Motion {
  let out = markup;
  if (anim === 'none') out = out.replace(ANY_ANIM, '');
  else if (anim !== undefined) out = out.split(DEFAULT_ANIM).join(` data-anim="${anim}"`);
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
