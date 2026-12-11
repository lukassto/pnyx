// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import type { KeyAction } from '../logic/keys';
import { blankMode } from '../logic/presenter';
import { visibleMarks } from '../logic/state';
import { h } from '../dom/h';
import { toggleFullscreen } from '../dom/wake';
import type { Ctx } from './ctx';
import type { PopoverHost } from './popover';
import type { Tabs } from './tabs';
import type { DrawState } from './draw';
import type { Toolbar } from './toolbar';
import type { Panel } from './panel';
import type { DevApi } from './host';
import type { Goto } from '../dom/goto';
import type { Overview } from '../dom/overview';
import type { LayoutControl } from './layout-control';
import type { NotesScroll } from './notes-scroll';

/** The parts that key actions drive. */
export interface KeyTargets {
  readonly ctx: Ctx;
  readonly draw: DrawState;
  readonly bar: Toolbar;
  readonly panel: Panel;
  readonly tabs: Tabs;
  readonly pops: PopoverHost;
  readonly help: { toggle(force?: boolean): boolean; isOpen(): boolean };
  readonly dev: () => DevApi | null;
  readonly cycleView: () => void;
  readonly togglePins: () => boolean;
  readonly goto: Goto;
  readonly marksel: { clear(): boolean; removeSelected(): boolean };
  readonly marks: { remove(id: string): void; clear(slide?: number): void };
  readonly overview: Overview;
  readonly layout: LayoutControl;
  readonly notesScroll: NotesScroll;
  readonly palette: { open(): void };
  readonly layouts: { open(): void };
  readonly dock: { restore(): boolean };
}

type Handlers = { [K in KeyAction['t']]?: (a: Extract<KeyAction, { t: K }>) => void };

/** The key action that pauses or resumes the motion on every page and says which in a toast. */
function toggleMotion(
  session: { state(): { motion: { v: boolean } }; motion(paused: boolean): void },
  say: (key: 'toast.motionPaused' | 'toast.motionResumed') => unknown,
): () => void {
  return () => {
    const paused = !session.state().motion.v;
    session.motion(paused);
    say(paused ? 'toast.motionPaused' : 'toast.motionResumed');
  };
}

/**
 * The keys of marks and of the page's own tools. Delete takes the selected mark, or else the last
 * one placed on this slide; Shift+Delete clears the slide; Ctrl or Cmd+K opens the palette; S flips the mode.
 */
function markKeys(k: KeyTargets): Handlers {
  const { session, toast, t } = k.ctx;
  return {
    unmark: () => {
      if (k.marksel.removeSelected()) return;
      const last = visibleMarks(session.state(), session.nav().slide).sort((a, b) => b.n - a.n)[0];
      if (last) k.marks.remove(last.id);
      else toast.show(t('marks.noneHere'));
    },
    clearMarks: () => k.marks.clear(session.nav().slide),
    palette: () => k.palette.open(),
    layouts: () => k.layouts.open(),
    mode: () => k.layout.toggleMode(),
  };
}

/** What each key does on the speaker page. Escape closes the topmost layer first. */
export function createKeyActions(k: KeyTargets): (a: KeyAction) => void {
  const { ctx, bar, goto, overview } = k;
  const { session, env, t, toast } = ctx;
  const digit = (d: number): void => {
    if (!overview.isOpen()) goto.digit(d);
  };
  const handlers: Handlers = {
    digit: (a) => digit(a.d),
    color: (a) => {
      // Pen colours own 1 to 4 only while a pen is in hand and no number is being typed.
      const pen = k.draw.tool === 'pen' || k.draw.tool === 'highlighter';
      if (pen && !goto.active()) bar.setColor(a.index);
      else digit(a.index + 1);
    },
    overview: () => (overview.isOpen() ? overview.close() : overview.open(session.nav().slide)),
    nav: (a) => {
      if (overview.isOpen()) return;
      if (a.via === 'enter' && goto.commit()) return;
      if (a.via === 'backspace' && goto.backspace()) return;
      // With the setting on, a page key first scrolls notes that run on, and goes on when they end.
      const dir = a.to === 'next' ? 1 : -1;
      if (a.via === 'page' && ctx.settings.get('notesScroll') === 'page' && k.notesScroll.page(dir))
        return;
      goto.cancel();
      session.go({ t: a.to });
    },
    tool: (a) => {
      // Drawing needs the current slide. The pointer tool draws nothing, so it stays.
      if (ctx.settings.get('showCurrent') === 'off' && a.tool !== 'pointer')
        return void toast.show(t('toast.toolsHidden'));
      bar.setTool(a.tool);
    },
    notesScroll: (a) => {
      if (!k.notesScroll.page(a.dir)) toast.show(t('toast.notesEdge'));
    },
    layout: (a) => {
      const { layout } = k;
      if (a.op === 'cycle') layout.cycle();
      else if (a.op === 'swap') layout.swap();
      else if (a.op === 'nextPreview') layout.togglePanel('nextPreview');
      else layout.nudge('x', a.op === 'wider' ? 1 : -1);
    },
    undo: () => bar.undo(),
    redo: () => bar.redo(),
    clear: () => bar.clear(),
    ...markKeys(k),
    help: () => void k.help.toggle(),
    blackout: (a) => session.blackout(blankMode(a.mode, ctx.settings.get('blackout'))),
    fullscreen: () => void toggleFullscreen(env),
    font: (a) => k.panel.font(a.dir),
    timer: (a) => session.timer(a.op),
    view: () => k.cycleView(),
    tab: (a) => k.tabs.select(DEFAULTS.tabs[a.index] ?? 'notes', true),
    edit: () => k.dev()?.toggleEdit(),
    demo: () => {
      const slide = ctx.data.slides[session.nav().slide];
      if (slide?.demo === 'embed') return session.demo(!session.state().demo.v);
      if (slide?.demo !== 'window' || slide.demoUrl === undefined)
        return void toast.show(t('toast.demoNone'));
      // The key was pressed on this page, so this page has the user activation that a window needs.
      const link = h(env.doc, 'a', {
        href: slide.demoUrl,
        target: '_blank',
        rel: 'noopener noreferrer',
      });
      // Firefox only follows a link that is in the page.
      env.doc.body.append(link);
      link.click();
      link.remove();
      toast.show(t('toast.demoWindow'));
    },
    media: () => toast.show(t('toast.mediaDeckPage')),
    motion: toggleMotion(session, (key) => toast.show(t(key))),
    pins: () => toast.show(t(k.togglePins() ? 'marks.pinsShown' : 'marks.pinsHidden')),
    escape: () => {
      if (goto.cancel() || k.marksel.clear()) return;
      if (overview.isOpen()) return overview.close();
      if (k.pops.closeTop()) return;
      if (k.help.isOpen()) return void k.help.toggle(false);
      if (!k.dock.restore()) bar.leave();
    },
  };
  return (a) => (handlers[a.t] as ((a: KeyAction) => void) | undefined)?.(a);
}
