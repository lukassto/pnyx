// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Goto } from '../dom/goto';
import type { LayoutsApi } from './layouts/install';
import { h } from '../dom/h';
import { goView } from '../dom/views';
import { toggleFullscreen } from '../dom/wake';
import type { KeyAction } from '../logic/keys';
import { visibleMarks } from '../logic/state';
import type { DevApi } from '../notes/host';
import { timerOps } from './bar/timer';
import { toggleBlank } from './dock/menus';
import type { Prefs } from './logic/prefs';
import { setTheme } from './palette/commands';
import type { Page } from './page';

/** Shift+D walks the themes in this order. */
const THEME_CYCLE: readonly Prefs['theme'][] = ['graphite', 'midnight', 'paper', 'auto'];

type Handlers = { [K in KeyAction['t']]?: (a: Extract<KeyAction, { t: K }>) => void };

/** What the keys reach besides the page parts. */
export interface KeyPorts {
  readonly goto: Goto;
  readonly dev: () => DevApi | null;
  readonly togglePins: () => boolean;
  /** Close the overview grid; true when it was open. */
  readonly closeOverview: () => boolean;
  readonly layouts: Pick<LayoutsApi, 'flipMode' | 'nextPreset' | 'swapSides'>;
}

/** Open the demo of the slide on show: inline on the deck, or in a window from this page. */
function openDemo(p: Page): void {
  const { session, data, env, t } = p.ui;
  const slide = data.slides[session.nav().slide];
  if (slide?.demo === 'embed') return session.demo(!session.state().demo.v);
  if (slide?.demo !== 'window' || slide.demoUrl === undefined)
    return void p.ui.toast(t('toast.demoNone'));
  const link = h(env.doc, 'a', {
    href: slide.demoUrl,
    target: '_blank',
    rel: 'noopener noreferrer',
  });
  env.doc.body.append(link);
  link.click();
  link.remove();
  p.ui.toast(t('toast.demoWindow'));
}

/** Escape closes the topmost layer: typed number, selection, dialog, popover, then the tool. */
function escape(p: Page, k: KeyPorts): void {
  const { ui } = p;
  if (k.goto.cancel() || p.marks.marksel.clear() || k.closeOverview()) return;
  if (ui.ovl.current()) return ui.ovl.close();
  if (ui.pops.count()) return ui.pops.closeAll();
  if (ui.kit.app.classList.contains('arranging')) return ui.act.arrange(false);
  p.dock.leave();
}

/** The marks keys: delete the selected or the last mark, clear the slide, show or hide the pins. */
function markKeys(p: Page, k: KeyPorts): Handlers {
  const { session, t } = p.ui;
  return {
    unmark: () => {
      if (p.marks.marksel.removeSelected()) return;
      const last = visibleMarks(session.state(), session.nav().slide).sort((a, b) => b.n - a.n)[0];
      if (last) p.marks.actions.remove(last.id);
      else p.ui.toast(t('marks.noneHere'));
    },
    clearMarks: () => p.marks.actions.clear(session.nav().slide),
    pins: () => p.ui.toast(t(k.togglePins() ? 'marks.pinsShown' : 'marks.pinsHidden')),
  };
}

/** What each key does on the speaker page. */
export function createKeyActions(p: Page, k: KeyPorts): (a: KeyAction) => void {
  const { ui, dock, draw } = p;
  const { session, env, t, talk } = ui;
  const ops = timerOps(ui);
  const handlers: Handlers = {
    // 0 resets the notes size, unless it is part of a slide number being typed.
    digit: (a) => (a.d === 0 && !k.goto.active() ? p.notes.font(0) : k.goto.digit(a.d)),
    color: (a) => {
      const pen = draw.tool === 'pen' || draw.tool === 'highlighter';
      if (pen && !k.goto.active()) dock.setColor(a.index);
      else k.goto.digit(a.index + 1);
    },
    nav: (a) => {
      if (a.via === 'enter' && k.goto.commit()) return;
      if (a.via === 'backspace' && k.goto.backspace()) return;
      k.goto.cancel();
      talk.step(a.to);
    },
    notesScroll: (a) => {
      const b = p.panels.notesBody;
      b.scrollTop += a.dir * b.clientHeight * 0.9;
    },
    tool: (a) => dock.setTool(a.tool),
    undo: dock.undo,
    redo: dock.redo,
    clear: dock.clear,
    ...markKeys(p, k),
    overview: () => ui.act.openOverview(),
    help: () => ui.act.openHelp(),
    palette: () => ui.act.openPalette(),
    settings: () => ui.act.openSettings(),
    theme: () => {
      const cur = THEME_CYCLE.indexOf(ui.prefs.get('theme'));
      setTheme(ui, THEME_CYCLE[(cur + 1) % THEME_CYCLE.length] ?? 'graphite');
    },
    layouts: () => ui.act.layoutSwitcher(p.bar.el.querySelector('.pnx-ui-laychip') ?? p.bar.el),
    blackout: (a) => toggleBlank(ui, a.mode),
    fullscreen: () => void toggleFullscreen(env),
    font: (a) => p.notes.font(a.dir),
    timer: (a) => (a.op === 'reset' ? ops.reset() : ops.startStop()),
    edit: () => k.dev()?.toggleEdit(),
    demo: () => openDemo(p),
    media: () => ui.toast(t('toast.mediaDeckPage')),
    motion: () => {
      const paused = !session.state().motion.v;
      session.motion(paused);
      ui.toast(t(paused ? 'toast.motionPaused' : 'toast.motionResumed'));
    },
    mode: () => k.layouts.flipMode(),
    // The speaker page has no split view, so V goes on to the deck.
    view: () => goView(env, session, ui.data.deckId, 'notes', 'deck'),
    layout: (a) => {
      if (a.op === 'cycle') k.layouts.nextPreset();
      else if (a.op === 'swap') k.layouts.swapSides();
      else if (a.op === 'nextPreview') {
        const off = ui.prefs.get('nextMode') === 'off';
        ui.set(
          'nextMode',
          off ? 'single' : 'off',
          t(off ? 'ui.bar.nextShown' : 'ui.bar.nextHidden'),
        );
      }
    },
    escape: () => escape(p, k),
  };
  return (a) => (handlers[a.t] as ((a: KeyAction) => void) | undefined)?.(a);
}
