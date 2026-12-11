// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { SPLIT } from '../logic/layout';
import { setEdge, splitAt } from '../logic/dock';
import type { LayoutTree } from '../logic/layout-tree';
import type { Ctx } from './ctx';
import type { DockView } from './dock-view';
import type { LayoutControl } from './layout-control';

/** The edge after part `index` of a split, in percent, from the ratios of the tree. */
function edgeOf(tree: LayoutTree, path: readonly number[], index: number): number {
  const split = splitAt(tree, path);
  return split === null ? 50 : split.parts.slice(0, index + 1).reduce((s, p) => s + p.ratio, 0);
}

/**
 * The lines between the parts of a docked arrangement: drag one (the two neighbours change while
 * dragging and the tree is kept on release, with undo), or focus it and use the arrow keys.
 */
export function bindDockLines(
  ctx: Ctx,
  view: DockView,
  tree: () => LayoutTree,
  control: LayoutControl,
): void {
  const { layout, t } = ctx;
  const locate = (line: HTMLElement) => {
    const split = view.splits().find((s) => s.el === line.parentElement);
    const index = Number(line.getAttribute('data-index'));
    return split === undefined ? null : { split, index };
  };
  const label = (): string => t('toast.splitMoved');
  let drag: {
    line: HTMLElement;
    next: LayoutTree;
    before: ReturnType<LayoutControl['snapshot']>;
  } | null = null;

  layout.dock.addEventListener('pointerdown', (e) => {
    const line = (e.target as Element | null)?.closest?.<HTMLElement>('.pnx-dline');
    if (!line || e.button !== 0) return;
    e.preventDefault();
    line.setPointerCapture?.(e.pointerId);
    line.classList.add('is-drag');
    drag = { line, next: tree(), before: control.snapshot() };
  });
  layout.dock.addEventListener('pointermove', (e) => {
    if (drag === null) return;
    const at = locate(drag.line);
    if (at === null) return;
    const { split, index } = at;
    const r = split.el.getBoundingClientRect();
    const row = split.dir === 'row';
    const size = row ? r.width : r.height;
    if (size <= 0) return;
    const edge = (((row ? e.clientX : e.clientY) - (row ? r.left : r.top)) / size) * 100;
    drag.next = setEdge(drag.next, split.path, index, edge);
    // While dragging only the two neighbours change on the page; the tree is kept on release.
    const parts = splitAt(drag.next, split.path)?.parts ?? [];
    split.parts.forEach((el, i) => (el.style.flexGrow = String(parts[i]?.ratio ?? 1)));
  });
  const end = (): void => {
    if (drag === null) return;
    const { line, next, before } = drag;
    drag = null;
    line.classList.remove('is-drag');
    if (JSON.stringify(next) !== JSON.stringify(tree())) control.setTree(next, before, label());
  };
  layout.dock.addEventListener('pointerup', end);
  layout.dock.addEventListener('pointercancel', end);
  layout.dock.addEventListener('keydown', (e) => {
    const line = (e.target as Element | null)?.closest?.<HTMLElement>('.pnx-dline');
    const at = line ? locate(line) : null;
    if (at === null) return;
    const back = at.split.dir === 'row' ? 'ArrowLeft' : 'ArrowUp';
    const on = at.split.dir === 'row' ? 'ArrowRight' : 'ArrowDown';
    if (e.key !== back && e.key !== on) return;
    e.preventDefault();
    e.stopPropagation();
    const step = SPLIT.step * (e.shiftKey ? SPLIT.big : 1) * (e.key === on ? 1 : -1);
    const now = tree();
    const edge = edgeOf(now, at.split.path, at.index) + step;
    control.setTree(setEdge(now, at.split.path, at.index, edge), control.snapshot(), label());
  });
}
