// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Mark } from '../logic/state';
import { h, setVar } from './h';

/** The palette colour for a look value, or the accent when the name is unknown. */
export const colorValue = (name: string | undefined): string =>
  (DEFAULTS.palette as Record<string, string>)[name ?? ''] ?? DEFAULTS.palette.accent;

/** Puts a node at a point of the stage, in 0..1 coordinates. */
export function place(node: HTMLElement, x: number, y: number): void {
  setVar(node, '--x', `${x * 100}%`);
  setVar(node, '--y', `${y * 100}%`);
}

/** How mark nodes are built: as buttons or plain boxes, with labels. */
export interface MarkNodeOptions {
  readonly interactive?: boolean;
  readonly label?: (m: Mark) => string;
  /** Label of the x button for mark n. Giving it turns the buttons on. */
  readonly remove?: (n: number) => string;
}

/** The round x of a mark on the speaker page, drawn next to it so it can be a real button. */
function removeNode(doc: Document, m: Mark, label: string): HTMLElement {
  const x = h(doc, 'button', {
    type: 'button',
    class: `pnx-mark-x pnx-mark-x-${m.kind}`,
    'data-for': m.id,
    'aria-label': label,
    title: label,
  });
  x.append('\u00d7');
  place(x, Math.max(m.x, m.x2), Math.min(m.y, m.y2));
  return x;
}

/**
 * Builds the pin or box of a mark, and its remove button when `remove` is given. Pins are buttons
 * when `interactive`, so the speaker page can click and focus them.
 */
export function createMarkNodes(
  doc: Document,
  opts: MarkNodeOptions,
  selected: () => string | null,
): (m: Mark, i: number) => HTMLElement[] {
  const tool = opts.interactive === true ? 'button' : 'div';
  return (m, i) => {
    const box = m.kind === 'box';
    const n = m.n > 0 ? m.n : i + 1;
    const state = `${m.done ? ' is-done' : ''}${m.id === selected() ? ' is-selected' : ''}`;
    const node = h(
      doc,
      tool,
      {
        class: `pnx-mark ${box ? 'pnx-mark-box' : 'pnx-mark-pin'}${state}`,
        'data-id': m.id,
        'data-n': n,
        ...(tool === 'button'
          ? { type: 'button', 'aria-label': opts.label?.(m) ?? String(n) }
          : {}),
      },
      h(doc, 'b', {}, String(n)),
    );
    place(node, Math.min(m.x, m.x2), Math.min(m.y, m.y2));
    if (box) {
      setVar(node, '--w', `${Math.abs(m.x2 - m.x) * 100}%`);
      setVar(node, '--h', `${Math.abs(m.y2 - m.y) * 100}%`);
    }
    return opts.remove ? [node, removeNode(doc, m, opts.remove(n))] : [node];
  };
}
