// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createOverview, type Overview } from '../dom/overview';
import type { DevApi } from '../notes/host';
import { clearOps, toggleBlank } from './dock/menus';
import { el, ibtn } from './kit/dom';
import { installLayouts, type LayoutsApi } from './layouts/install';
import type { Page } from './page';
import { installPalette } from './palette/palette';
import { exportSettingsFile } from './settings/files';
import { keysList } from './settings/keys';
import { installSettings } from './settings/settings';
import type { Ui } from './ui';
import { viewCommands } from './views';

/** The dialogs once installed: the overview grid for the keys, the layouts for the bar. */
export interface Dialogs {
  readonly overview: Overview;
  readonly layouts: LayoutsApi;
  readonly stop: () => void;
}

/** The shortcut sheet: a heading with a close button over the list of keys. */
function installHelp(ui: Ui): void {
  const { doc, t, ovl } = ui;
  const head = el(
    doc,
    'div',
    { class: 'pnx-ui-shead' },
    el(doc, 'h2', {}, t('ui.cmd.shortcuts')),
    ibtn(doc, 'x', t('ui.cmd.close'), () => ovl.close()),
  );
  ovl.modal('help').append(head, keysList(ui));
  ui.act.openHelp = () => ovl.open('help');
}

/** Install the settings, the layouts, the palette, the shortcut sheet and the overview grid. */
export function installDialogs(page: Page, dev: () => DevApi | null, edit: () => void): Dialogs {
  const { ui, ctx, slides } = page;
  const view = viewCommands(ui, { exporter: page.marks.exporter, dev });
  const layouts = installLayouts(ui, { model: page.model, view, repaint: () => page.bar.render() });
  installSettings(ui, {
    openLayouts: () => ui.act.openLayouts(),
    restorePanels: layouts.restorePanels,
    barItems: () => page.bar.items(),
  });
  installHelp(ui);
  const overview = createOverview(ui.env, ui.data, slides, ui.t, (i) => {
    overview.close();
    ui.talk.go(i);
  });
  ui.env.doc.body.append(overview.el);
  ui.act.openOverview = () => {
    ui.ovl.close();
    ui.pops.closeAll();
    if (overview.isOpen()) overview.close();
    else overview.open(ui.session.nav().slide);
  };
  const clear = clearOps(ui, ctx);
  installPalette(ui, {
    step: (to) => ui.talk.step(to),
    setTool: page.dock.setTool,
    clear: (scope) => clear.clear(scope),
    blank: (mode) => toggleBlank(ui, mode),
    overview: () => ui.act.openOverview(),
    edit,
    resetBar: page.bar.resetBar,
    exportSettings: () => exportSettingsFile(ui),
    anchor: (sel) => page.bar.el.querySelector(sel) ?? page.bar.el,
    layouts,
    view,
  });
  return {
    overview,
    layouts,
    stop: () => {
      layouts.stop();
      overview.close();
      overview.el.remove();
    },
  };
}
