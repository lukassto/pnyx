// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { all, el, icon } from '../kit/dom';
import { placeSegs } from '../kit/controls';
import {
  type Area,
  type Node,
  type Panel,
  PANELS,
  areaKey,
  isSplit,
  nodeAt,
  panelsIn,
} from '../logic/tree';
import type { Ui } from '../ui';
import type { LayoutModel } from './model';
import { PANEL_ICON, PANEL_MIN, PANEL_PRIORITY, type Panels, panelName } from './panels';

/** The work area: draws the arrangement with minimum sizes, rails and tabs. */
export interface Work {
  readonly el: HTMLElement;
  readonly render: () => void;
  readonly railName: (key: string) => string;
  readonly isFlat: () => boolean;
  readonly stop: () => void;
}

const RAIL_PX = 40;
const TAB_PX = 36;

/** Create the work area. `onRender` runs after each draw, to size canvases and previews. */
// eslint-disable-next-line max-lines-per-function -- one closure shares the rails and the panel holder across the drawing steps
export function createWork(ui: Ui, model: LayoutModel, panels: Panels, onRender: () => void): Work {
  const { doc, prefs, kit, t } = ui;
  const work = el(doc, 'main', { class: 'pnx-ui-work', 'data-tab': 'cur' });
  const holder = el(doc, 'div', { hidden: true });
  let autoRail = new Set<string>();
  const scale = (): number =>
    parseFloat(kit.env.win.getComputedStyle(kit.app).getPropertyValue('--pnx-ui-scale')) || 1;
  const gap = (): number =>
    parseFloat(kit.env.win.getComputedStyle(work).getPropertyValue('--pnx-ui-gap')) || 10;
  const isRail = (n: Node): boolean =>
    !isSplit(n) && (prefs.get('rail').includes(areaKey(n)) || autoRail.has(areaKey(n)));
  const railName = (key: string): string => {
    const ids = key.split('+') as Panel[];
    const first = panelName(ui, ids[0] ?? 'notes');
    return ids.length > 1 ? `${first} +${ids.length - 1}` : first;
  };
  const minSize = (n: Node, dim: 'w' | 'h'): number => {
    const s = scale();
    if (!isSplit(n)) {
      if (isRail(n)) return RAIL_PX * s;
      return (
        Math.max(...n.area.map((id) => PANEL_MIN[id][dim])) * s +
        (dim === 'h' && n.area.length > 1 ? TAB_PX * s : 0)
      );
    }
    const ms = n.parts.map((p) => minSize(p.node, dim));
    const along = n.dir === (dim === 'w' ? 'row' : 'column');
    return along ? ms.reduce((a, b) => a + b, 0) + (ms.length - 1) * gap() : Math.max(...ms);
  };
  const railEl = (n: Area, key: string): HTMLElement => {
    const auto = !prefs.get('rail').includes(key);
    return el(
      doc,
      'div',
      {
        class: 'pnx-ui-rail',
        role: 'button',
        tabindex: 0,
        'data-key': key,
        'data-auto': auto ? '1' : null,
        'data-tip': t('ui.rail.show', { name: railName(key) }),
        'data-sub': t(auto ? 'ui.rail.noRoom' : 'ui.rail.restoreSub'),
      },
      el(doc, 'span', { class: 'ri' }, icon(doc, 'right')),
      el(doc, 'span', { class: 'ri' }, icon(doc, PANEL_ICON[n.area[0] ?? 'notes'])),
      el(doc, 'span', { class: 'rt', 'data-noroom': t('ui.rail.noRoomShort') }, railName(key)),
    );
  };
  const tabLabel = (id: Panel): string => t(`ui.tab.panel.${id}`);
  const buildArea = (n: Area, path: string): HTMLElement => {
    const key = areaKey(n);
    const want = prefs.get('areaTab')[key] as Panel | undefined;
    const act = want && n.area.includes(want) ? want : n.area[0]!;
    const a = el(doc, 'div', { class: 'pnx-ui-area', 'data-path': path, 'data-key': key });
    if (n.area.length > 1) {
      a.dataset.tabs = '1';
      const bar = el(doc, 'div', { class: 'pnx-ui-atabs', 'data-path': path });
      for (const id of n.area)
        bar.append(
          el(
            doc,
            'button',
            {
              type: 'button',
              class: 't grip',
              'data-grip': id,
              'aria-selected': String(id === act),
              onclick: () => {
                prefs.set('areaTab', { ...prefs.get('areaTab'), [key]: id });
                render();
              },
            },
            tabLabel(id),
          ),
        );
      a.append(bar);
    }
    for (const id of n.area) {
      const p = panels.el[id];
      p.style.display = id === act ? '' : 'none';
      a.append(p);
    }
    if (n.area.length === 1 && prefs.get('minimised').includes(n.area[0]!)) a.dataset.min = '1';
    return a;
  };
  const build = (n: Node, path: string): HTMLElement => {
    if (!isSplit(n)) return buildArea(n, path);
    const s = el(doc, 'div', { class: 'pnx-ui-tsplit', 'data-dir': n.dir, 'data-path': path });
    const row = n.dir === 'row';
    n.parts.forEach((p, i) => {
      if (i)
        s.append(
          el(doc, 'div', {
            class: 'pnx-ui-gutter',
            'data-i': i - 1,
            'data-tip': t('ui.gutter.tip'),
            'data-sub': t('ui.gutter.sub'),
            'data-tip-pos': 'below',
          }),
        );
      const w = el(doc, 'div', { class: 'pnx-ui-part' });
      const mn = minSize(p.node, row ? 'w' : 'h');
      w.dataset.min = String(mn);
      w.style[row ? 'minWidth' : 'minHeight'] = `${mn}px`;
      if (isRail(p.node)) {
        w.classList.add('railed');
        w.append(railEl(p.node as Area, areaKey(p.node as Area)));
      } else {
        w.style.flex = `${p.ratio} 1 0`;
        w.append(build(p.node, `${path}${i}.`));
      }
      s.append(w);
    });
    return s;
  };
  const fixOverflow = (tree: Node): string | null => {
    const g = gap();
    for (const s of all(work, '.pnx-ui-tsplit')) {
      const node = nodeAt(tree, s.dataset.path ?? '');
      if (!node || !isSplit(node)) continue;
      const avail = node.dir === 'row' ? s.clientWidth : s.clientHeight;
      const parts = all(s, ':scope>.pnx-ui-part');
      const need =
        parts.reduce((a, p) => a + (Number(p.dataset.min) || 0), 0) + (parts.length - 1) * g;
      if (need <= avail + 0.5) continue;
      const areas = all(s, '.pnx-ui-area');
      if (areas.length < 2) continue;
      let best: string | null = null;
      let bs = 99;
      for (const a of areas) {
        const sc = Math.max(
          ...(a.dataset.key ?? '')
            .split('+')
            .map((i) => (PANEL_PRIORITY as Readonly<Record<string, number | undefined>>)[i] ?? 9),
        );
        if (sc <= bs) {
          bs = sc;
          best = a.dataset.key ?? null;
        }
      }
      if (best) return best;
    }
    return null;
  };
  const flat = (): boolean => kit.app.dataset.fit === 'phone' || kit.app.dataset.fit === 'narrow';
  const render = (): void => {
    const keep = [panels.notesBody.scrollTop, panels.slideList.scrollTop];
    for (const id of PANELS) {
      const p = panels.el[id];
      holder.append(p);
      p.style.display = '';
      p.classList.remove('max', 'hidden');
    }
    work.replaceChildren();
    const isFlat = flat();
    work.className = `pnx-ui-work${isFlat ? ' flat' : ''}`;
    const inTree = new Set(panelsIn(model.base()));
    if (isFlat) {
      for (const id of PANELS) {
        const p = panels.el[id];
        p.style.setProperty('--ga', id === 'marks' ? 'slides' : id === 'current' ? 'cur' : id);
        if (!model.visible(id) || id === 'marks' || !inTree.has(id)) p.classList.add('hidden');
        work.append(p);
      }
      autoRail = new Set();
    } else {
      const tree = model.shown();
      autoRail = new Set();
      for (let guard = 0; tree; guard++) {
        work.replaceChildren(el(doc, 'div', { class: 'pnx-ui-root' }, build(tree, '')));
        const k = fixOverflow(tree);
        if (!k || guard > 8) break;
        autoRail.add(k);
      }
    }
    kit.app.classList.toggle('pnx-ui-flat', isFlat);
    panels.notesBody.scrollTop = keep[0] ?? 0;
    panels.slideList.scrollTop = keep[1] ?? 0;
    placeSegs();
    onRender();
  };
  let size = '';
  let frame = 0;
  const ro = new kit.env.win.ResizeObserver(() => {
    const k = `${work.clientWidth}x${work.clientHeight}`;
    if (k === size || work.classList.contains('flat')) return;
    size = k;
    kit.env.win.cancelAnimationFrame(frame);
    frame = kit.env.win.requestAnimationFrame(() => {
      const tree = model.shown();
      if (autoRail.size || (tree && fixOverflow(tree))) render();
      else onRender();
    });
  });
  ro.observe(work);
  return { el: work, render, railName, isFlat: flat, stop: () => ro.disconnect() };
}
