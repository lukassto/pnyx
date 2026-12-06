// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Cursor } from '../dom/cursor';
import type { Look } from '../logic/look';
import type { SessionEvent } from '../logic/session-types';
import type { DeckCtx } from './ctx';
import type { DraftView } from './draft';

interface EventTargets {
  readonly cursor: Cursor;
  readonly drafts: DraftView;
  readonly render: () => void;
  /** Applies a received look and reports whether anything changed. */
  readonly showLook: (look: Look) => boolean;
  /** Called once the link to the speaker page is synced. */
  readonly onSynced: () => void;
}

type Handlers = { [K in SessionEvent['t']]: (e: Extract<SessionEvent, { t: K }>) => void };

/** Wires what the speaker page sends (pointer, cursor, look, drafts, live strokes) to the page. */
export function bindSessionEvents(c: DeckCtx, to: EventTargets): void {
  const { session, settings, overlay } = c;
  const onSlide = (slide: number): boolean => slide === session.nav().slide;
  const handlers: Handlers = {
    state: () => to.render(),
    ptr: (e) => overlay.laser(e.on && onSlide(e.slide), e.x, e.y),
    cur: (e) =>
      to.cursor.move(e.on && onSlide(e.slide) && settings.get('mirrorPointer') === 'on', e.x, e.y),
    look: (e) => {
      if (to.showLook(e.look)) to.render();
    },
    draft: (e) => to.drafts.show(e),
    live: (e) => overlay.live(e.tool, e.color, onSlide(e.slide) ? e.pts : []),
    status: (e) => {
      if (e.status === 'synced') to.onSynced();
    },
  };
  session.on((e) => (handlers[e.t] as (e: SessionEvent) => void)(e));
}
