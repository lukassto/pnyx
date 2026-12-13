// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { DrawState } from '../notes/draw';
import { createMarkActions } from '../notes/mark-actions';
import { bindMarkEvents } from '../notes/mark-events';
import { createMarkExport } from '../notes/mark-export';
import { bindMarkSelect } from '../notes/mark-select';
import { createMarkStore } from '../notes/mark-store';
import { bindMarkTool } from '../notes/mark-tool';
import { createMarksUi } from '../notes/marks-ui';
import { createPreview } from '../notes/preview';
import { budgetPopover } from './bar/budget';
import { type Bar, createBar } from './bar/bar';
import { createStatus } from './bar/status';
import { createArrange } from './bar/arrange';
import { createTimerHint } from './bar/hint';
import { bindPreviewClick } from '../notes/preview-click';
import { createDock } from './dock/dock';
import { bindDockDrag } from './dock/drag';
import { layoutDirty, layoutName } from './layouts/names';
import type { Mounted } from './mount';
import type { Ui } from './ui';
import { createNotesView } from './panels/notes';
import { createPhoneNav } from './phone/nav';
import { createSlideViews } from './panels/slides';
import { bindDocking } from './work/docking';
import { bindHeads } from './work/heads';
import { createWork } from './work/layout';
import { type LayoutModel, createLayoutModel } from './work/model';
import { bindSplitters } from './work/splitters';

/** The parts of the speaker page after assembly, for the wiring and the boot. */
export type Page = ReturnType<typeof assemblePage>;

/**
 * Follow the next slide setting: remember the last shown mode for the toggle, and draw the work
 * area again when Off takes the panel out of the arrangement or brings it back.
 */
function trackNext(ui: Ui, model: LayoutModel): () => 'single' | 'strip' {
  const { prefs } = ui;
  let last: 'single' | 'strip' = prefs.get('nextMode') === 'strip' ? 'strip' : 'single';
  let off = prefs.get('nextMode') === 'off';
  prefs.subscribe((id) => {
    if (id !== 'nextMode') return;
    const v = prefs.get('nextMode');
    if (v !== 'off') last = v;
    if ((v === 'off') !== off) {
      off = v === 'off';
      model.changed();
    }
  });
  return () => last;
}

/** Build the bar, the work area, the panels' views, the slide preview, the toolbar and the marks. */
export function assemblePage(m: Mounted, edit: () => void) {
  const { ui, ctx, panels, slides } = m;
  const { env, data, t, kit } = ui;
  const model = createLayoutModel(ui);
  const lastNext = trackNext(ui, model);
  // The bar is built after the status, which repaints it when the link changes.
  const bar: { b: Bar | null } = { b: null };
  const status = createStatus(ui, () => bar.b?.paint());
  bar.b = createBar(ui, {
    status,
    layoutName: () => layoutName(ui),
    layoutDirty: () => layoutDirty(ui),
    lastNext,
  });
  const current = createPreview(env, data, slides, 'pnx-preview-current', {
    interactive: true,
    label: (mk) => `${t('mark.label', { n: mk.n })}${mk.text ? `: ${mk.text}` : ''}`,
    remove: (n) => t('mark.remove', { n }),
  });
  panels.stagebox.append(current.el);
  const views = createSlideViews(ui, panels, slides);
  const notes = createNotesView(ui, panels, edit);
  const work = createWork(ui, model, panels, () => views.size());
  const draw: DrawState = { tool: 'pointer', color: 0 };
  const dock = createDock(ui, ctx, draw, panels.dock, current.el);
  dock.build();
  const actions = createMarkActions(ctx);
  const exporter = createMarkExport(ctx);
  const store = createMarkStore(ctx, exporter);
  const marksUi = createMarksUi(ctx, { overlay: current.overlay, actions, exporter });
  const markTool = bindMarkTool(ctx, current, draw, actions, { cancel: () => dock.leave() });
  dock.onTool(() => markTool.refresh());
  bindMarkEvents(current.overlay, marksUi);
  const marksel = bindMarkSelect(ctx, current.overlay, actions);
  const stops = [
    bindSplitters(ui, model, work),
    bindDocking(ui, model, work),
    bindHeads(ui, model, work, { font: notes.font, budget: (a) => budgetPopover(ui, a) }),
    bindDockDrag(ui, panels.dock, dock.build),
    dock.stop,
    model.subscribe(() => {
      work.render();
      bar.b?.render();
    }),
  ];
  stops.push(bindPreviewClick(ctx, current, draw));
  ui.act.arrange = createArrange(ui, bar.b, dock.build);
  const hint = createTimerHint(ui);
  const phone = createPhoneNav(ui, work.el);
  kit.app.prepend(bar.b.el, work.el);
  kit.app.append(phone.el);
  return {
    ...m,
    model,
    status,
    bar: bar.b,
    current,
    views,
    notes,
    work,
    draw,
    dock,
    hint,
    phone,
    marks: { actions, exporter, store, marksUi, markTool, marksel },
    stop: (): void => {
      for (const s of stops) s();
      marksel.stop();
      markTool.stop();
      status.stop();
      bar.b?.stop();
      work.stop();
      views.stop();
      current.stop();
    },
  };
}
