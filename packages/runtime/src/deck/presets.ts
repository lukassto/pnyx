// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Win } from '../dom/env';
import { setVar } from '../dom/h';

const SHAPES = 'path,line,polyline,polygon,circle,ellipse,rect';

const named = (root: ParentNode, name: string): HTMLElement[] =>
  Array.from(root.querySelectorAll<HTMLElement>(`[data-anim="${name}"]`));

/** One-time setup of the presets that need markup help: stagger indices, svg path lengths. */
export function preparePresets(stage: HTMLElement): void {
  for (const el of named(stage, 'stagger'))
    Array.from(el.children).forEach((child, i) => setVar(child as HTMLElement, '--pnx-i', i));
  for (const el of named(stage, 'draw-svg')) {
    el.setAttribute('data-anim-prep', '');
    el.querySelectorAll(SHAPES).forEach((shape) => shape.setAttribute('pathLength', '1'));
  }
  stage.addEventListener('pointermove', (e) => {
    const el = (e.target as Element | null)?.closest<HTMLElement>('[data-anim="spotlight"]');
    if (!el) return;
    const box = el.getBoundingClientRect();
    if (box.width === 0) return;
    setVar(el, '--pnx-mx', `${((e.clientX - box.left) / box.width) * 100}%`);
    setVar(el, '--pnx-my', `${((e.clientY - box.top) / box.height) * 100}%`);
  });
}

const NUMBER = /-?\d[\d.]*/;
const EASINGS: Readonly<Record<string, (p: number) => number>> = {
  linear: (p) => p,
  'ease-in': (p) => p ** 3,
  'ease-in-out': (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2),
  'ease-out': (p) => 1 - (1 - p) ** 3,
};
const decimalsOf = (n: string): number => (n.split('.')[1] ?? '').length;

/** What the author wrote for a scripted preset: the start value and the easing of a count-up. */
interface PresetOptions {
  readonly from: string | null;
  readonly ease: string | null;
}

/** The text at progress `p` (0 to 1) for one scripted preset, or null when it cannot run on `full`. */
function textAt(
  name: 'typewriter' | 'count-up',
  full: string,
  options: PresetOptions,
): ((p: number) => string) | null {
  if (name === 'typewriter') return (p) => full.slice(0, Math.ceil(full.length * p));
  const found = NUMBER.exec(full)?.[0];
  if (found === undefined) return null;
  const target = Number(found);
  const start = options.from !== null && Number.isFinite(Number(options.from)) ? options.from : '0';
  const decimals = Math.max(decimalsOf(found), decimalsOf(start));
  const ease = EASINGS[options.ease ?? ''] ?? EASINGS['ease-out'];
  return (p) =>
    full.replace(
      found,
      (Number(start) + (target - Number(start)) * (ease?.(p) ?? p)).toFixed(decimals),
    );
}

/** Runs the animations that need script: typewriter and count-up. Everything else is CSS. */
export function createPresetRunner(win: Win): (el: HTMLElement) => void {
  const cancels = new WeakMap<Element, () => void>();
  return (el) => {
    const name = el.getAttribute('data-anim');
    if (name !== 'typewriter' && name !== 'count-up') return;
    cancels.get(el)?.();
    const full = el.dataset.pnxText ?? (el.dataset.pnxText = el.textContent ?? '');
    const text = textAt(name, full, {
      from: el.getAttribute('data-from'),
      ease: el.getAttribute('data-ease'),
    });
    if (text === null) return;
    const ms = Number(el.getAttribute('data-duration')) || DEFAULTS.presetMs;
    const t0 = win.performance.now();
    let id = 0;
    const frame = (now: number): void => {
      const p = Math.min(1, (now - t0) / ms);
      el.textContent = text(p);
      if (p < 1) id = win.requestAnimationFrame(frame);
    };
    id = win.requestAnimationFrame(frame);
    cancels.set(el, () => {
      win.cancelAnimationFrame(id);
      el.textContent = full;
    });
  };
}
