// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';

/** Scrolling of long notes: a "more below" mark and one page at a time from the keyboard. */
export interface NotesScroll {
  /** Scroll one page down (1) or up (-1). False when the notes are already at that end. */
  page(dir: 1 | -1): boolean;
  /** Show or hide the mark after the notes or the pane changed size. */
  refresh(): void;
}

/** A page is most of the visible height, so the last line of the page before stays in view. */
const PAGE_SHARE = 0.85;
/** Pixels of rounding that do not count as hidden text. */
const SLACK = 4;

/** The mark sits in the notes pane, is a button that scrolls a page, and follows scrolling and resizing. */
export function createNotesScroll(ctx: Ctx): NotesScroll {
  const { env, t, layout } = ctx;
  const body = layout.slots.notes;
  const pane = layout.panes.notes;
  const mark = h(env.doc, 'button', { type: 'button', class: 'pnx-more-below', hidden: true });
  mark.textContent = t('notes.moreBelow');
  pane.append(mark);
  const below = (): number => body.scrollHeight - body.scrollTop - body.clientHeight;
  const refresh = (): void => {
    const more = below() > SLACK;
    mark.hidden = !more;
    pane.classList.toggle('has-more', more);
  };
  const page: NotesScroll['page'] = (dir) => {
    if (dir === 1 ? below() <= SLACK : body.scrollTop <= 0) return false;
    body.scrollTop += dir * Math.max(1, body.clientHeight * PAGE_SHARE);
    refresh();
    return true;
  };
  mark.addEventListener('click', () => page(1));
  body.addEventListener('scroll', refresh);
  env.win.addEventListener('resize', refresh);
  new env.win.MutationObserver(refresh).observe(body, { childList: true, subtree: true });
  if (typeof env.win.ResizeObserver === 'function')
    new env.win.ResizeObserver(refresh).observe(body);
  return { page, refresh };
}
