// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { goView } from '../dom/views';
import { toggleFullscreen } from '../dom/wake';
import { viewUrl } from '../logic/view';
import type { DevApi } from '../notes/host';
import type { MarkExport } from '../notes/mark-export';
import { timerOps } from './bar/timer';
import type { ViewId } from './layouts/tabs';
import type { Ui } from './ui';

/** The commands of the View tab and the palette: other views, windows, links and exports. */
export type ViewCommands = Partial<Record<ViewId, () => void>>;

/** What the view commands reach besides the page interface. */
export interface ViewPorts {
  readonly exporter: MarkExport;
  readonly dev: () => DevApi | null;
}

/** Open a window from a click; a blocked one gets the product's toast. */
function openWindow(ui: Ui, url: string, name: string, ok: string | null): void {
  let w: Window | null;
  try {
    w = ui.env.win.open(url, name);
  } catch {
    w = null;
  }
  if (!w) ui.toast(ui.t('toast.secondBlocked'));
  else if (ok !== null) ui.toast(ui.t(ok));
}

/** A deck page address with extra search parameters. */
function deckUrl(ui: Ui, params: Readonly<Record<string, string>>): string {
  const url = new URL(viewUrl(ui.env.win.location.href, 'deck'));
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return url.href;
}

/** Send the marks to the dev server, for an agent to apply. A static page has no server to take them. */
function sendMarks(ui: Ui, p: ViewPorts): void {
  const dev = p.dev();
  if (!dev) return void ui.toast(ui.t('marks.sendFailed'));
  void dev
    .postMarks(p.exporter.file())
    .then((ok) => ui.toast(ui.t(ok ? 'marks.sent' : 'marks.sendFailed')));
}

/** The view commands of the speaker page. Split view is the deck page's own layout, not listed. */
export function viewCommands(ui: Ui, p: ViewPorts): ViewCommands {
  const { env, session, data, t } = ui;
  const ops = timerOps(ui);
  return {
    presenter: () => goView(env, session, data.deckId, 'notes', 'presenter'),
    deck: () => goView(env, session, data.deckId, 'notes', 'deck'),
    second: () => openWindow(ui, deckUrl(ui, { follow: '1' }), 'pnyx-deck', 'toast.secondScreen'),
    fullscreen: () => void toggleFullscreen(env),
    link: () => {
      void env.win.navigator.clipboard
        .writeText(env.win.location.href)
        .then(() => ui.toast(t('toast.linkCopied')))
        .catch(() => ui.toast(t('toast.copyFailed')));
    },
    handout: () => openWindow(ui, deckUrl(ui, { mode: 'print' }), 'pnyx-print', null),
    exportMarks: () => void p.exporter.copy(),
    sendMarks: () => sendMarks(ui, p),
    resetTimer: ops.reset,
  };
}
