// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { toggleFullscreen } from '../dom/wake';
import { viewUrl } from '../logic/view';
import type { Ctx } from './ctx';
import type { LayoutControl } from './layout-control';
import type { MarkExport } from './mark-export';
import type { MenuActions } from './topbar';

/** What the more menu does. Window opening needs a click, which the menu item is. */
export function createMenuActions(
  ctx: Ctx,
  exporter: MarkExport,
  sendMarks: () => void,
  layout: LayoutControl,
): MenuActions {
  const { env, t, toast, session } = ctx;
  const open = (
    url: string,
    name: string,
    ok: 'toast.secondScreen' | null,
    blocked: 'toast.secondBlocked',
  ): void => {
    let w: Window | null;
    try {
      w = env.win.open(url, name);
    } catch {
      w = null;
    }
    if (!w) toast.show(t(blocked));
    else if (ok) toast.show(t(ok));
  };
  return {
    secondScreen: () => {
      const url = new URL(viewUrl(env.win.location.href, 'deck'));
      url.searchParams.set('follow', '1');
      open(url.href, 'pnyx-deck', 'toast.secondScreen', 'toast.secondBlocked');
    },
    copyLink: () => {
      void env.win.navigator.clipboard
        .writeText(env.win.location.href)
        .then(() => toast.show(t('toast.linkCopied')))
        .catch(() => toast.show(t('toast.copyFailed')));
    },
    fullscreen: () => void toggleFullscreen(env),
    exportMarks: () => void exporter.copy(),
    print: () => {
      const url = new URL(viewUrl(env.win.location.href, 'deck'));
      url.searchParams.set('mode', 'print');
      open(url.href, 'pnyx-print', null, 'toast.secondBlocked');
    },
    resetTimer: () => {
      session.timer('reset');
      toast.show(t('toast.timerReset'));
    },
    sendMarks,
    layoutNext: layout.cycle,
    layoutSwap: layout.swap,
    layoutReset: layout.reset,
  };
}
