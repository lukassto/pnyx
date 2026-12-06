// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';

/** Which of the three views is shown. */
export type ViewMode = 'deck' | 'presenter' | 'split';
export type PageKind = 'deck' | 'notes';
export type Tab = (typeof DEFAULTS.tabs)[number];

export interface ViewState {
  readonly mode: ViewMode;
  readonly tab: Tab | null;
  readonly hideUi: boolean;
  /** Set by "Open deck on second screen": the page only follows, it does not ask to be placed. */
  readonly follow: boolean;
}

const isMode = (v: string | null): v is ViewMode =>
  (DEFAULTS.views as readonly string[]).includes(v ?? '');
const isTab = (v: string | null): v is Tab =>
  (DEFAULTS.tabs as readonly string[]).includes(v ?? '');

/** The page that shows a view: the deck page for `deck`, the speaker page for the other two. */
export const pageOf = (mode: ViewMode): PageKind => (mode === 'deck' ? 'deck' : 'notes');

/**
 * Read `?mode=deck|presenter|split`, `?view=notes|marks|slides`, `?hide=ui`, `?follow=1`.
 * Without a mode, each page shows its own view. `?mode=print` and `?mode=overview` are deck
 * features and leave the mode at `deck`.
 */
export function parseView(search: string, page: PageKind): ViewState {
  const q = new URLSearchParams(search);
  const mode = q.get('mode');
  const view = q.get('view');
  return {
    mode: isMode(mode) ? mode : page === 'deck' ? 'deck' : 'presenter',
    tab: isTab(view) ? view : null,
    hideUi: q.get('hide') === DEFAULTS.view.hideParam,
    follow: q.get('follow') === '1',
  };
}

/**
 * The view a page opens in. An address with `?mode=` wins, then the start view setting (when it
 * is not `auto`), then what the page does by itself: the deck page shows the deck, the speaker
 * page the view the presenter used last (never `deck`, which is another page) or the presenter view.
 */
export function pickMode(
  page: PageKind,
  search: string,
  startView: string,
  remembered: string,
): ViewMode {
  const asked = new URLSearchParams(search).get('mode');
  if (isMode(asked)) return asked;
  if (isMode(startView)) return startView;
  if (page === 'deck') return 'deck';
  return isMode(remembered) && remembered !== 'deck' ? remembered : 'presenter';
}

/** Where to go when the address or the start view asks for a view this page does not show, or null to stay. */
export function redirectTarget(page: PageKind, href: string, startView = 'auto'): string | null {
  const mode = pickMode(page, new URL(href).search, startView, '');
  const asked = new URLSearchParams(new URL(href).search).get('mode');
  // `?mode=print` and `?mode=overview` belong to the deck page and are never redirected.
  if ((asked !== null && !isMode(asked)) || (asked === null && !isMode(startView))) return null;
  if (pageOf(mode) === page) return null;
  return viewUrl(href, mode);
}

/**
 * The address of a view: the right file, `?mode=` set, slide hash and `?step=` kept. Other
 * parameters stay, except the deck-only modes `print` and `overview`.
 */
export function viewUrl(href: string, mode: ViewMode, tab?: Tab): string {
  const url = new URL(href);
  const file = DEFAULTS.pages[pageOf(mode)];
  url.pathname = url.pathname.replace(/[^/]*$/, file);
  url.searchParams.set('mode', mode);
  if (tab !== undefined && mode !== 'deck') url.searchParams.set('view', tab);
  else if (mode === 'deck') url.searchParams.delete('view');
  return url.href;
}

export const cycleView = (mode: ViewMode, dir: 1 | -1 = 1): ViewMode => {
  const list = DEFAULTS.views;
  return list[(list.indexOf(mode) + dir + list.length) % list.length] ?? 'presenter';
};
