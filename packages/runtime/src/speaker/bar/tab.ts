// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import {
  LOOK_UI_FAVICON_DANGER,
  LOOK_UI_FAVICON_IDLE,
  LOOK_UI_FAVICON_MARK,
  LOOK_UI_FAVICON_TILE,
  LOOK_UI_FAVICON_WARN,
} from '../../config/generated';
import { MARK } from '../kit/icon-data';
import { toHex } from '../logic/colour';
import { type ClockInput, tabPrefix } from '../logic/clock';
import type { LinkState } from '../logic/link-state';
import type { Ui } from '../ui';

const NS = 'http://www.w3.org/2000/svg';

/** The favicon: the pnyx mark on a tile with a dot in the colour of the connection state. */
function faviconSvg(state: LinkState, accentHex: string): string {
  const col = {
    off: LOOK_UI_FAVICON_IDLE,
    on: accentHex,
    connecting: accentHex,
    sync: LOOK_UI_FAVICON_WARN,
    error: LOOK_UI_FAVICON_DANGER,
  }[state];
  const dot =
    state === 'connecting'
      ? `<circle cx="50" cy="50" r="10" fill="none" stroke="${col}" stroke-width="5"/>`
      : `<circle cx="50" cy="50" r="12" fill="${col}" stroke="${LOOK_UI_FAVICON_TILE}" stroke-width="4"/>`;
  const body =
    `<svg xmlns="${NS}" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${LOOK_UI_FAVICON_TILE}"/>` +
    `<path fill="${LOOK_UI_FAVICON_MARK}" fill-rule="evenodd" transform="translate(10 5) scale(.62)" d="${MARK.d}"/>${dot}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(body)}`;
}

/** The accent as hex, with the theme's lightness unless the presenter set one. */
function accentHex(ui: Ui): string {
  const a = ui.prefs.get('accent');
  const l =
    a.l ??
    (parseFloat(ui.env.win.getComputedStyle(ui.kit.app).getPropertyValue('--pnx-ui-accent-l')) ||
      0.7);
  return toHex({ l, c: a.c, h: a.h });
}

/** The tab title (connection, timer state, deck and position) and the favicon. */
export function paintTab(ui: Ui, c: ClockInput, link: LinkState): void {
  const { doc, t, data } = ui;
  const linkPre =
    link === 'connecting' || link === 'sync' || link === 'error' ? t(`ui.tab.link.${link}`) : '';
  const tp = ui.prefs.get('tabTimer') ? tabPrefix(c) : null;
  const timerPre = tp ? t(tp.key, tp.values) : '';
  const title = `${linkPre}${timerPre}${t('ui.tab.title', { deck: data.title, n: c.idx + 1, total: ui.talk.total })}`;
  if (doc.title !== title) doc.title = title;
  const url = faviconSvg(link, accentHex(ui));
  let lk = doc.head.querySelector<HTMLLinkElement>('link[rel=icon]');
  if (!lk) {
    lk = doc.createElement('link');
    lk.rel = 'icon';
    doc.head.append(lk);
  }
  if (lk.href !== url) lk.href = url;
}
