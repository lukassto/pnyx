// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** What a slide activation hook receives. */
export interface ActivationInfo {
  readonly index: number;
  readonly id: string;
  readonly step: number;
  readonly element: Element | null;
}

export type ActivateHook = (info: ActivationInfo) => void;

/**
 * Registry for slide activation hooks. Custom modules (a later feature) register here and the
 * deck runtime calls `fire` whenever a slide or build step becomes active. A throwing hook
 * never breaks the others or the deck.
 */
export function createHookRegistry(): {
  add(fn: ActivateHook): () => void;
  fire(info: ActivationInfo): void;
} {
  const hooks = new Set<ActivateHook>();
  return {
    add: (fn) => {
      hooks.add(fn);
      return () => hooks.delete(fn);
    },
    fire: (info) => {
      for (const fn of hooks) {
        try {
          fn(info);
        } catch {
          // A broken custom hook must not stop the presentation.
        }
      }
    },
  };
}

export type TransitionStyle =
  | 'fade'
  | 'slide'
  | 'zoom'
  | 'wipe'
  | 'iris'
  | 'diag'
  | 'scan'
  | 'flip'
  | 'glitch'
  | 'morph'
  | 'none';
const STYLES: readonly string[] = [
  'fade',
  'slide',
  'zoom',
  'wipe',
  'iris',
  'diag',
  'scan',
  'flip',
  'glitch',
  'morph',
  'none',
];
export const parseTransition = (
  v: string | null | undefined,
  fallback: TransitionStyle = 'fade',
): TransitionStyle =>
  v !== null && v !== undefined && STYLES.includes(v) ? (v as TransitionStyle) : fallback;

/** Build step numbers per slide: the highest `data-build` value found. */
export function maxBuild(values: readonly (string | null)[]): number {
  let max = 0;
  for (const v of values) {
    const n = v !== null && /^\d{1,3}$/.test(v) ? Number(v) : 0;
    if (n > max) max = n;
  }
  return max;
}
