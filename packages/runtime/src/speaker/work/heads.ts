// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { IconName } from '../kit/icon-data';
import type { MenuItem } from '../kit/pop';
import type { Panel } from '../logic/tree';
import type { Ui } from '../ui';
import type { Work } from './layout';
import type { LayoutModel } from './model';
import { panelName } from './panels';
import { railArea } from './splitters';

/** Hooks of the panel menus into the notes and budget modules. */
export interface HeadPorts {
  readonly font: (dir: -1 | 0 | 1) => void;
  readonly budget: (anchor: Element) => void;
}

/** Minimise, maximise and the More menu of every panel head, also on a right click. */
export function bindHeads(ui: Ui, model: LayoutModel, work: Work, ports: HeadPorts): () => void {
  const { t, prefs } = ui;
  const toggleMin = (id: Panel): void => {
    const was = prefs.get('minimised').includes(id);
    const flip = (on: boolean): void => {
      const cur = prefs.get('minimised');
      prefs.set('minimised', on ? [...cur, id] : cur.filter((x) => x !== id));
      model.changed();
    };
    flip(!was);
    ui.toast(t(was ? 'ui.panel.restored' : 'ui.panel.minimised', { name: panelName(ui, id) }), {
      undo: () => flip(was),
    });
  };
  const ovfMenu = (b: Element): void => {
    const panel = b.closest<HTMLElement>('.pnx-ui-panel');
    const sp = panel?.querySelector('.ph .sp');
    if (!panel || !sp) return;
    const items: MenuItem[] = [];
    for (const x of Array.from(sp.children) as HTMLElement[]) {
      if (!x.classList.contains('sec')) continue;
      if (x.classList.contains('pnx-ui-fsz')) {
        items.push(
          { text: t('ui.notes.smallerText'), kbd: '-', run: () => ports.font(-1) },
          { text: t('ui.notes.largerText'), kbd: '+', run: () => ports.font(1) },
          { text: t('ui.notes.resetMenu'), kbd: '0', run: () => ports.font(0) },
        );
        continue;
      }
      if (x.classList.contains('pnx-ui-slide-b')) {
        items.push({ text: t('ui.budget.menu'), icon: 'timer', run: () => ports.budget(b) });
        continue;
      }
      const ic = x.dataset.icon as IconName | undefined;
      items.push({ text: x.dataset.tip ?? '', ...(ic ? { icon: ic } : {}), run: () => x.click() });
    }
    if (items.length) items.push('-');
    items.push({
      text: t('ui.panel.collapse'),
      icon: 'rail',
      run: () => railArea(ui, model, work, panel.closest('.pnx-ui-area')),
    });
    // The More button is hidden while the head is wide; the menu then hangs from the head itself.
    const anchor = b.getClientRects().length ? b : (panel.querySelector('.ph') ?? b);
    ui.pops.menu(anchor, items, { align: 'end' });
  };
  const click = (e: Event): void => {
    const b = (e.target as Element).closest<HTMLElement>('[data-act]');
    if (!b) return;
    const panel = b.closest<HTMLElement>('.pnx-ui-panel');
    const id = panel?.dataset.p as Panel | undefined;
    if (!panel || !id) return;
    const act = b.dataset.act;
    if (act === 'min') toggleMin(id);
    else if (act === 'max') {
      panel.classList.toggle('max');
      b.dataset.tip = t(panel.classList.contains('max') ? 'ui.panel.restoreSize' : 'ui.panel.max');
    } else if (act === 'ovf') ovfMenu(b);
  };
  const context = (e: MouseEvent): void => {
    const ph = (e.target as Element).closest('.pnx-ui-panel:not(.cur)>.ph');
    if (!ph) return;
    e.preventDefault();
    const b = ph.querySelector('[data-act=ovf]');
    if (b) ovfMenu(b);
  };
  work.el.addEventListener('click', click);
  work.el.addEventListener('contextmenu', context);
  return () => {
    work.el.removeEventListener('click', click);
    work.el.removeEventListener('contextmenu', context);
  };
}
