// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { writeStore } from '../dom/env';
import { formatLocation } from '../logic/hash';
import type { Blackout } from '../logic/state';
import type { Ctx } from './ctx';
import type { DevApi } from './host';
import type { MarkStore } from './mark-store';
import type { MarksUi } from './marks-ui';
import type { Panel } from './panel';
import { renderNotes } from './panel';
import type { Preview } from './preview';
import type { Tabs } from './tabs';
import type { Timers } from './timers';
import type { SlidesList } from './slides-list';

interface Parts {
  readonly ctx: Ctx;
  readonly panel: Panel;
  readonly current: Preview;
  readonly next: Preview;
  readonly marksUi: MarksUi;
  readonly tabs: Tabs;
  readonly timers: Timers;
  readonly store: MarkStore;
  readonly dev: () => DevApi | null;
  readonly pins: () => boolean;
  readonly slides: SlidesList;
  readonly blank: (mode: Blackout) => void;
}

/** Repaint everything that depends on the synced state. Cheap parts run every time, the slide only when the position changed. */
export function createRenderer(p: Parts): () => void {
  const { ctx, panel, current, next } = p;
  const { session, data, env } = ctx;
  let shown = -1;
  return () => {
    const s = session.state();
    const { slide, step } = s.nav.v;
    if (slide !== shown) {
      shown = slide;
      const dev = p.dev();
      dev?.stopTextEdit();
      if (dev?.editing() === true) dev.slideChanged();
      else renderNotes(ctx, panel.notes, slide);
      next.show(slide + 1 < data.slides.length ? slide + 1 : null, 0);
      writeStore(
        env,
        `${DEFAULTS.storagePrefix}:${data.deckId}:${DEFAULTS.storeKeys.last}`,
        String(slide),
      );
      try {
        const id = data.slides[slide]?.id ?? String(slide + 1);
        env.win.history.replaceState(null, '', formatLocation(env.win.location.search, id, step));
      } catch {
        // Address updates are a convenience only.
      }
    }
    panel.show(slide, step);
    p.blank(s.blackout.v);
    p.slides.show(slide);
    current.show(slide, step);
    current.overlay.render(s, slide, { marks: p.pins() });
    p.marksUi.render();
    p.tabs.setMarkCount(p.marksUi.count());
    p.timers.update();
    p.store.touch();
  };
}
