// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from './env';

/** Which mark is selected, highlighted or flashing. */
export interface MarkSelection {
  /** The id of the selected mark, kept across repaints until the mark is gone. */
  selected(): string | null;
  select(id: string | null): void;
  /** Dims the page except the mark under the pointer or its list row. */
  highlight(id: string | null): void;
  /** Pulses one mark for `ms`. */
  flash(id: string, ms: number): void;
}

/** Highlight, selection and flash of the mark nodes inside `marks`. */
export function createMarkSelection(
  env: Env,
  overlay: HTMLElement,
  marks: HTMLElement,
): MarkSelection {
  let selected: string | null = null;
  let flashOff: (() => void) | null = null;
  return {
    selected: () => selected,
    select: (id) => {
      selected = id;
      for (const node of marks.children)
        node.classList.toggle('is-selected', node.getAttribute('data-id') === id);
    },
    highlight: (id) => {
      overlay.toggleAttribute('data-dim', id !== null);
      for (const node of marks.children)
        node.toggleAttribute('data-hover', node.getAttribute('data-id') === id);
    },
    flash: (id, ms) => {
      flashOff?.();
      const node = Array.from(marks.children).find((c) => c.getAttribute('data-id') === id);
      node?.classList.add('is-flash');
      flashOff = env.clock.after(ms, () => node?.classList.remove('is-flash'));
    },
  };
}
