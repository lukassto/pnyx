// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import { type LayoutNode, type LayoutTree, type PanelId, panelsOf } from '../logic/layout-tree';
import type { Ctx } from './ctx';
import { sicon } from './speaker-icons';

/** A part of a split on the page, for the splitter that sits after it. */
interface DrawnSplit {
  readonly el: HTMLElement;
  readonly path: readonly number[];
  readonly dir: 'row' | 'column';
  readonly parts: readonly HTMLElement[];
}

export interface DockView {
  /** Draw the tree into the dock. Panels move whole, so nothing in them is lost. */
  show(tree: LayoutTree): void;
  /** The splits as drawn, for the splitters. */
  splits(): readonly DrawnSplit[];
}

/**
 * The panels of an area that need a place of their own. The tools belong under the current slide
 * and the slide list is a tab of the notes when they share an area, as in the two-column page.
 */
function primaryPanels(area: readonly PanelId[]): PanelId[] {
  return area.filter(
    (p) =>
      !(p === 'tools' && area.includes('current')) && !(p === 'slides' && area.includes('notes')),
  );
}

/** A small head with a grip, for a panel that has no head of its own, or for tabs of an area. */
function frameHead(
  ctx: Ctx,
  panels: readonly PanelId[],
  selected: PanelId,
  pick: (p: PanelId) => void,
): HTMLElement {
  const { env, t } = ctx;
  const head = h(env.doc, 'div', {
    class: 'pnx-dframe-head',
    role: panels.length > 1 ? 'tablist' : null,
  });
  for (const p of panels) {
    const tab = h(
      env.doc,
      'button',
      {
        type: 'button',
        class: 'pnx-dframe-tab',
        'data-drag-panel': p,
        role: panels.length > 1 ? 'tab' : null,
        'aria-selected': panels.length > 1 ? String(p === selected) : null,
        title: t('dock.grip', { panel: t(`dock.panel.${p}`) }),
      },
      sicon(env, 'grip'),
      h(env.doc, 'span', {}, t(`dock.panel.${p}`)),
    );
    tab.classList.toggle('is-on', p === selected);
    tab.addEventListener('click', () => pick(p));
    head.append(tab);
  }
  return head;
}

/** The panels that bring their own head (caption, label, tabs or tool row) and grip. */
const OWN_HEAD: ReadonlySet<PanelId> = new Set(['current', 'next', 'notes', 'tools']);

/** The docked arrangement: splits as flex rows and columns, areas as frames that hold the panels. */
export function createDockView(ctx: Ctx, onTab: () => void): DockView {
  const { env, layout } = ctx;
  const { doc } = env;
  /** The panel shown in each area of several, by the area's first panel, kept across redraws. */
  const chosen = new Map<string, PanelId>();
  let drawn: DrawnSplit[] = [];

  const frame = (area: readonly PanelId[]): HTMLElement => {
    const primary = primaryPanels(area);
    const key = area.join(' ');
    const selected = chosen.get(key) ?? primary[0] ?? area[0]!;
    const el = h(doc, 'div', { class: 'pnx-dframe', 'data-pnx-area': key });
    const tabs = primary.length > 1 || !OWN_HEAD.has(primary[0] ?? 'notes');
    if (tabs)
      el.append(
        frameHead(ctx, primary, selected, (p) => {
          chosen.set(key, p);
          redraw();
          onTab();
        }),
      );
    for (const p of area) {
      // The slide list sharing an area with the notes stays their tab, inside the notes panel.
      if (p === 'slides' && area.includes('notes')) {
        layout.notesPanel.append(layout.panels.slides);
        continue;
      }
      const body = h(doc, 'div', { class: 'pnx-dframe-body', 'data-panel': p });
      body.append(layout.panels[p]);
      const owner = p === 'tools' && area.includes('current') ? 'current' : p;
      body.hidden = primary.length > 1 && owner !== selected;
      el.append(body);
    }
    return el;
  };

  const node = (n: LayoutNode, path: number[]): HTMLElement => {
    if ('area' in n) return frame(n.area);
    const el = h(doc, 'div', { class: 'pnx-dsplit', 'data-dir': n.dir });
    const parts = n.parts.map((p, i) => {
      const part = h(doc, 'div', { class: 'pnx-dpart' }, node(p.node, [...path, i]));
      part.style.flexGrow = String(p.ratio);
      return part;
    });
    parts.forEach((part, i) => {
      if (i > 0)
        el.append(
          h(doc, 'div', {
            class: 'pnx-dline',
            'data-index': i - 1,
            tabindex: 0,
            role: 'separator',
            'aria-orientation': n.dir === 'row' ? 'vertical' : 'horizontal',
            'aria-label': ctx.t('dock.line'),
          }),
        );
      el.append(part);
    });
    drawn.push({ el, path, dir: n.dir, parts });
    return el;
  };

  let last: LayoutTree | null = null;
  const redraw = (): void => {
    if (last === null) return;
    drawn = [];
    const root = node(last.root, []);
    layout.dock.replaceChildren(root);
    layout.root.toggleAttribute('data-pnx-slides-apart', !sameArea(last.root, 'notes', 'slides'));
    layout.root.toggleAttribute('data-pnx-timer-docked', panelsOf(last.root).includes('timer'));
  };
  return {
    show: (tree) => {
      last = tree;
      redraw();
    },
    splits: () => drawn,
  };
}

/** Whether `a` and `b` share an area, or `b` is not placed at all. */
function sameArea(n: LayoutNode, a: PanelId, b: PanelId): boolean {
  if ('area' in n) return n.area.includes(a) && n.area.includes(b);
  const has = (m: LayoutNode, p: PanelId): boolean =>
    'area' in m ? m.area.includes(p) : m.parts.some((q) => has(q.node, p));
  if (!has(n, b)) return true;
  return n.parts.some((p) => sameArea(p.node, a, b));
}
