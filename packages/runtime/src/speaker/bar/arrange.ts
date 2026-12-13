// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { btn, el, icon } from '../kit/dom';
import type { MenuItem } from '../kit/pop';
import type { Ui } from '../ui';
import type { Bar } from './bar';

/** Arrange mode: drag items of the bar and the toolbar, add hidden ones, reset, done. */
export function createArrange(ui: Ui, bar: Bar, rebuildDock: () => void): (on: boolean) => void {
  const { doc, t, kit, prefs } = ui;
  const guard = (e: Event): void => {
    if (!kit.app.classList.contains('arranging')) return;
    const hit = (e.target as Element).closest(
      '.pnx-ui-bar [data-bid], .pnx-ui-dock .pnx-ui-tool[data-t]',
    );
    if (!hit) return;
    e.stopPropagation();
    e.preventDefault();
  };
  doc.addEventListener('click', guard, true);
  const addMenu = (anchor: Element): void => {
    const off = prefs.get('bar').off;
    const items = bar.items();
    const rows: MenuItem[] = off.length
      ? off.map((id) => ({
          text: items[id]?.name ?? id,
          ...(items[id] ? { icon: items[id].icon } : {}),
          run: () => {
            const b = prefs.get('bar');
            ui.set('bar', { ...b, off: b.off.filter((x) => x !== id), center: [...b.center, id] });
          },
        }))
      : [{ label: t('ui.arrange.nothingHidden') }];
    ui.pops.menu(anchor, rows);
  };
  const set = (on: boolean): void => {
    kit.app.classList.toggle('arranging', on);
    kit.layer.querySelector('.pnx-ui-arrpill')?.remove();
    if (on) {
      ui.pops.closeAll();
      kit.layer.append(
        el(
          doc,
          'div',
          { class: 'pnx-ui-arrpill' },
          el(doc, 'span', {}, icon(doc, 'grip')),
          el(doc, 'span', {}, el(doc, 'b', {}, t('ui.arrange.title')), t('ui.arrange.text')),
          btn(doc, 'sm', [icon(doc, 'plus'), t('ui.arrange.add')], (e) =>
            addMenu(e.currentTarget as Element),
          ),
          btn(doc, 'sm', [icon(doc, 'reset'), t('ui.arrange.reset')], () => {
            bar.resetBar();
            ui.set('toolOrder', []);
          }),
          btn(doc, 'pri sm', t('ui.arrange.done'), () => set(false)),
        ),
      );
    }
    bar.render();
    rebuildDock();
  };
  return set;
}
