// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

export interface Nav {
  readonly slide: number;
  /** Build step inside the slide, 0 = nothing revealed yet. */
  readonly step: number;
}

export interface NavLimits {
  readonly total: number;
  /** Number of build steps per slide index, missing entries mean none. */
  readonly steps: readonly number[];
}

export type NavAction =
  | { readonly t: 'next' }
  | { readonly t: 'prev' }
  | { readonly t: 'first' }
  | { readonly t: 'last' }
  | { readonly t: 'goto'; readonly slide: number; readonly step?: number };

const clamp = (n: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, n));

/** Pure reducer: next and prev walk build steps before changing the slide. */
export function navReduce(nav: Nav, action: NavAction, limits: NavLimits): Nav {
  const last = Math.max(0, limits.total - 1);
  const stepsOf = (i: number): number => limits.steps[i] ?? 0;
  switch (action.t) {
    case 'next':
      if (nav.step < stepsOf(nav.slide)) return { slide: nav.slide, step: nav.step + 1 };
      return nav.slide >= last ? nav : { slide: nav.slide + 1, step: 0 };
    case 'prev':
      if (nav.step > 0) return { slide: nav.slide, step: nav.step - 1 };
      return nav.slide <= 0 ? nav : { slide: nav.slide - 1, step: stepsOf(nav.slide - 1) };
    case 'first':
      return { slide: 0, step: 0 };
    case 'last':
      return { slide: last, step: stepsOf(last) };
    case 'goto': {
      const slide = clamp(Math.trunc(action.slide), 0, last);
      return { slide, step: clamp(Math.trunc(action.step ?? 0), 0, stepsOf(slide)) };
    }
  }
}
