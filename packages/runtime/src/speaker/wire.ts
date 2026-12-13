// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { createCursor } from '../dom/cursor';
import { writeStore } from '../dom/env';
import { formatLocation } from '../logic/hash';
import { marksAt } from '../logic/marks';
import { lookOf } from '../logic/settings';
import { type Blackout, visibleMarks } from '../logic/state';
import { bindDraw } from '../notes/draw';
import type { DevApi } from '../notes/host';
import { leaveGuard, smoothingOf } from '../notes/slide-leave';
import { el } from './kit/dom';
import type { PrefId } from './logic/prefs';
import type { Page } from './page';
import { applyFit, applyLook } from './theme';

/** Live values that several parts read. */
export interface LiveState {
  dev: DevApi | null;
  pinsOn: boolean;
}

const BAR_PREFS: readonly PrefId[] = [
  'bar',
  'statusLabel',
  'timerMode',
  'clock24',
  'layoutId',
  'tree',
];
const BUDGET_PREFS: readonly PrefId[] = ['overrides', 'budgetMode', 'slideDefault', 'cueBudget'];
const LOOK_PREFS: readonly PrefId[] = [
  'theme',
  'accent',
  'density',
  'notesSize',
  'displaySize',
  'cueStyle',
  'cueIcons',
  'cues',
];

/** Whether motion is on: the setting, or the system preference when it is automatic. */
function motionOn(p: Page): boolean {
  const m = p.ui.settings.get('motion');
  if (m !== 'auto') return m === 'on';
  return !p.ui.env.win.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** The repaint after a state event. The slide-bound parts only redraw when the slide changed. */
function createRender(p: Page, live: LiveState): (force?: boolean) => void {
  const { ui } = p;
  const { session, data, env, t } = ui;
  let shown = -1;
  let shownStep = -1;
  const blank = el(ui.doc, 'div', { class: 'pnx-ui-blank' });
  const paintBlank = (b: Blackout): void => {
    if (b === 'none') return void blank.remove();
    blank.dataset.mode = b;
    blank.textContent = t(`ui.tools.sees.${b}`);
    p.current.viewport.append(blank);
  };
  const moved = (from: number, slide: number, step: number): void => {
    if (from >= 0 && from !== slide && ui.prefs.get('clearOnChange'))
      for (const m of visibleMarks(session.state(), from)) session.removeMark(m.id);
    live.dev?.stopTextEdit();
    if (live.dev?.editing() === true) live.dev.slideChanged();
    else p.notes.paint();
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
  };
  return (force = false) => {
    const s = session.state();
    const { slide, step } = s.nav.v;
    const changed = slide !== shown;
    if (changed || force) moved(shown, slide, step);
    if (changed || force || step !== shownStep) p.views.paint();
    shown = slide;
    shownStep = step;
    p.current.show(slide, step);
    p.current.overlay.render(s, slide, { marks: live.pinsOn });
    paintBlank(s.blackout.v);
    p.marks.marksUi.render();
    p.marks.store.touch();
    p.bar.paint();
    if (ui.talk.run() !== 'ready') p.hint.hide(false);
  };
}

/** Wire the page: preferences, settings, session events, drawing, the tick and the look heartbeat. */
export function wireSpeaker(
  p: Page,
  live: LiveState,
): { render: (force?: boolean) => void; stop: () => void } {
  const { ui } = p;
  const { env, session, settings, prefs, kit } = ui;
  const render = createRender(p, live);
  const look = (): void =>
    applyLook(env, kit.app, prefs.all(), prefs.get('notesSize'), motionOn(p));
  const sendLook = (): void => session.look(lookOf(settings));
  look();
  const stopPrefs = prefs.subscribe((id) => {
    if (LOOK_PREFS.includes(id)) look();
    if (BAR_PREFS.includes(id)) p.bar.render();
    if (BUDGET_PREFS.includes(id)) {
      p.views.times();
      p.notes.chip();
    }
    if (id === 'nextMode' || id === 'nextCount') p.views.paint();
    if (id === 'dock' || id === 'toolOrder' || id === 'dockPins') p.dock.build();
    if (id === 'notesSize') p.notes.chip();
    p.bar.paint();
  });
  const stopSettings = settings.subscribe(() => {
    sendLook();
    p.marks.markTool.paint();
    look();
    render();
  });
  sendLook();
  const leave = leaveGuard(session, settings);
  const stopSession = session.on((e) => {
    if (e.t !== 'state') return;
    leave();
    render();
  });
  const cursor = createCursor(env, p.current.overlay.el, ui.data.aspect);
  const ro = new env.win.ResizeObserver(() => {
    if (applyFit(kit.app, prefs.get('displaySize'))) p.work.render();
    p.bar.fit();
    p.views.size();
  });
  ro.observe(kit.app);
  const stops = [
    bindDraw(env, p.current.viewport, p.current.stage, session, p.draw, {
      local: (tool, pts) => p.current.overlay.live(tool, p.draw.color, pts),
      arrow: () => settings.get('mirrorPointer') === 'on',
      smoothing: () => smoothingOf(settings),
      echo: { laser: p.current.overlay.laser, cursor: cursor.move },
      eraseMarks: (slide, x, y) => {
        for (const m of marksAt(visibleMarks(session.state(), slide), x, y))
          p.marks.actions.remove(m.id);
      },
    }),
    env.clock.every(DEFAULTS.heartbeatMs / 4, () => p.bar.paint()),
    env.clock.every(DEFAULTS.heartbeatMs, sendLook),
    stopPrefs,
    stopSettings,
    stopSession,
    () => ro.disconnect(),
  ];
  return {
    render,
    stop: () => {
      for (const s of stops) s();
    },
  };
}
