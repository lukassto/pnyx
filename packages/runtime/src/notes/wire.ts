// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { Overlay } from '../dom/ink';
import { lookOf } from '../logic/settings';
import { marksAt } from '../logic/marks';
import { createCursor } from '../dom/cursor';
import { visibleMarks } from '../logic/state';
import type { Ctx } from './ctx';
import type { LayoutControl } from './layout-control';
import type { Panel } from './panel';
import { applySettings } from './settings-apply';
import type { SettingsUi } from './settings-ui';
import { bindDraw, type DrawState } from './draw';
import type { Preview } from './preview';
import { leaveGuard, smoothingOf } from './slide-leave';
import type { Timers } from './timers';
import type { Toolbar } from './toolbar';
import type { Topbar } from './topbar';

interface Parts {
  readonly panel: Panel;
  readonly bar: Toolbar;
  readonly overlays: readonly Overlay[];
  readonly timers: Timers;
  readonly topbar: Topbar;
  readonly settingsUi: SettingsUi;
  readonly layout: LayoutControl;
  readonly onMarks: () => void;
  readonly render: () => void;
}

/**
 * Changed settings repaint the page and go to the deck (the audience look follows them, and every
 * heartbeat repeats it for a deck that joins late). Session events repaint, and the link status
 * is shown in the bar and in a toast on this page only. Returns the look sender.
 */
export function wirePage(ctx: Ctx, p: Parts): () => void {
  const { env, data, session, settings, t } = ctx;
  const sendLook = (): void => session.look(lookOf(settings));
  const paint = (id: Parameters<typeof applySettings>[1]): void => {
    applySettings(env, id, settings, { ...p, data });
    if (p.topbar.settings.isOpen()) p.settingsUi.refresh();
  };
  settings.subscribe((id) => (paint(id), sendLook(), p.onMarks()));
  paint(null);
  sendLook();
  const leave = leaveGuard(session, settings);
  session.on((e) => {
    if (e.t === 'state') {
      leave();
      p.render();
    } else if (e.t === 'status') {
      p.topbar.setStatus(e.status);
      ctx.toast.show(t(`toast.${e.status}`));
    }
  });
  return sendLook;
}

/** Drawing on the preview, the timer tick and the look heartbeat. Returns one function that stops all three. */
export function startLoops(
  ctx: Ctx,
  p: {
    current: Preview;
    draw: DrawState;
    timers: Timers;
    sendLook: () => void;
    tab: () => void;
    removeMark: (id: string) => void;
  },
): () => void {
  const { env, session, settings } = ctx;
  // The speaker sees on the preview what the audience sees: the arrow eased like on the deck.
  const preview = createCursor(env, p.current.overlay.el, ctx.data.aspect);
  const stops = [
    bindDraw(env, p.current.viewport, p.current.stage, session, p.draw, {
      local: (tool, pts) => p.current.overlay.live(tool, p.draw.color, pts),
      arrow: () => settings.get('mirrorPointer') === 'on',
      smoothing: () => smoothingOf(settings),
      echo: { laser: p.current.overlay.laser, cursor: preview.move },
      eraseMarks: (slide, x, y) =>
        marksAt(visibleMarks(session.state(), slide), x, y).forEach((m) => p.removeMark(m.id)),
    }),
    env.clock.every(DEFAULTS.heartbeatMs / 4, () => {
      p.timers.update();
      p.tab();
    }),
    env.clock.every(DEFAULTS.heartbeatMs, p.sendLook),
  ];
  return () => stops.forEach((stop) => stop());
}
