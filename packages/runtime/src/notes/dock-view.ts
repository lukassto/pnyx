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
function primaryPanels(area: readonly PanelId[], tabs = false): PanelId[] {
  if (tabs) return [...area];
  return area.filter(
    (p) =>
      !(p === 'tools' && area.includes('current')) && !(p === 'slides' && area.includes('notes')),
  );
}

/** What a frame's head asks of the dock: minimise its panels, give them back, or maximise one. */
export interface FrameActions {
  minimize(panels: readonly PanelId[]): void;
  restore(panels: readonly PanelId[]): void;
  maximize(panel: PanelId): void;
  /** The panels that are minimised now. */
  minimized(): readonly PanelId[];
}

/** A button of a frame head: icon only, with its name as tooltip. */
function headButton(
  ctx: Ctx,
  icon: 'min' | 'max' | 'restore',
  label: string,
  run: () => void,
): HTMLButtonElement {
  const b = h(
    ctx.env.doc,
    'button',
    { type: 'button', class: `pnx-dframe-btn is-${icon}`, 'aria-label': label, title: label },
    sicon(ctx.env, icon === 'max' ? 'max' : 'chevron'),
  );
  b.addEventListener('click', (e) => {
    e.stopPropagation();
    run();
  });
  return b;
}

/**
 * The head of a frame: a tab with a grip for each panel (drag to move, double-click to maximise),
 * then minimise and maximise. A minimised frame keeps only this head, and a click gives it back.
 */
function frameHead(
  ctx: Ctx,
  panels: readonly PanelId[],
  selected: PanelId,
  on: { pick(p: PanelId): void; min: boolean; actions: FrameActions },
): HTMLElement {
  const { env, t } = ctx;
  const several = panels.length > 1;
  const head = h(env.doc, 'div', { class: 'pnx-dframe-head', role: several ? 'tablist' : null });
  for (const p of panels) {
    const tab = h(
      env.doc,
      'button',
      {
        type: 'button',
        class: 'pnx-dframe-tab',
        'data-drag-panel': p,
        role: several ? 'tab' : null,
        'aria-selected': several ? String(p === selected) : null,
        title: t('dock.grip', { panel: t(`dock.panel.${p}`) }),
      },
      sicon(env, 'grip'),
      h(env.doc, 'span', {}, t(`dock.panel.${p}`)),
    );
    tab.classList.toggle('is-on', p === selected);
    tab.addEventListener('click', () => (on.min ? on.actions.restore(panels) : on.pick(p)));
    head.append(tab);
  }
  const name = t(`dock.panel.${selected}`);
  head.append(
    h(env.doc, 'span', { class: 'pnx-dframe-gap' }),
    on.min
      ? headButton(ctx, 'restore', t('dock.restorePanel', { panel: name }), () =>
          on.actions.restore(panels),
        )
      : headButton(ctx, 'min', t('dock.minimize', { panel: name }), () =>
          on.actions.minimize(panels),
        ),
    ...(on.min
      ? []
      : [
          headButton(ctx, 'max', t('dock.maximize', { panel: name }), () =>
            on.actions.maximize(selected),
          ),
        ]),
  );
  return head;
}

/** The line between two parts: a separator that a pointer or the arrow keys move. */
function dline(ctx: Ctx, dir: 'row' | 'column', index: number): HTMLElement {
  return h(ctx.env.doc, 'div', {
    class: 'pnx-dline',
    'data-index': index,
    tabindex: 0,
    role: 'separator',
    'aria-orientation': dir === 'row' ? 'vertical' : 'horizontal',
    'aria-label': ctx.t('dock.line'),
  });
}

/** The docked arrangement: splits as flex rows and columns, areas as frames that hold the panels. */
export function createDockView(ctx: Ctx, onTab: () => void, actions: FrameActions): DockView {
  const { env, layout } = ctx;
  const { doc } = env;
  /** The panel shown in each area of several, by the area's first panel, kept across redraws. */
  const chosen = new Map<string, PanelId>();
  let drawn: DrawnSplit[] = [];

  const frame = (area: readonly PanelId[], tabs = false): HTMLElement => {
    const primary = primaryPanels(area, tabs);
    const key = area.join(' ');
    const selected = chosen.get(key) ?? primary[0] ?? area[0]!;
    const min = primary.every((p) => actions.minimized().includes(p));
    const el = h(doc, 'div', { class: 'pnx-dframe', 'data-pnx-area': key });
    el.classList.toggle('is-min', min);
    el.append(
      frameHead(ctx, primary, selected, {
        min,
        actions,
        pick: (p) => {
          chosen.set(key, p);
          redraw();
          onTab();
        },
      }),
    );
    for (const p of area) {
      // The slide list sharing an area with the notes stays their tab, inside the notes panel.
      if (!tabs && p === 'slides' && area.includes('notes')) {
        layout.notesPanel.append(layout.panels.slides);
        continue;
      }
      const body = h(doc, 'div', { class: 'pnx-dframe-body', 'data-panel': p });
      body.append(layout.panels[p]);
      const owner = !tabs && p === 'tools' && area.includes('current') ? 'current' : p;
      body.hidden = min || (primary.length > 1 && owner !== selected);
      el.append(body);
    }
    return el;
  };

  const node = (n: LayoutNode, path: number[]): HTMLElement => {
    if ('area' in n) return frame(n.area, n.tabs === true);
    const el = h(doc, 'div', { class: 'pnx-dsplit', 'data-dir': n.dir });
    const parts = n.parts.map((p, i) => {
      const inner = node(p.node, [...path, i]);
      const part = h(doc, 'div', { class: 'pnx-dpart' }, inner);
      part.style.flexGrow = String(p.ratio);
      // A minimised frame keeps only its head, as a bar across a column or a strip down a row.
      part.classList.toggle('is-min', inner.classList.contains('is-min'));
      if (inner.classList.contains('is-min')) part.style.flex = '0 0 auto';
      return part;
    });
    parts.forEach((part, i) => {
      if (i > 0) el.append(dline(ctx, n.dir, i - 1));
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
  if ('area' in n) return n.area.includes(a) && n.area.includes(b) && n.tabs !== true;
  const has = (m: LayoutNode, p: PanelId): boolean =>
    'area' in m ? m.area.includes(p) : m.parts.some((q) => has(q.node, p));
  if (!has(n, b)) return true;
  return n.parts.some((p) => sameArea(p.node, a, b));
}
