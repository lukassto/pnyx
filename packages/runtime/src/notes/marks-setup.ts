// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';
import { sicon } from './speaker-icons';
import type { DrawState } from './draw';
import { createMarkActions } from './mark-actions';
import { bindMarkEvents } from './mark-events';
import { createMarkExport } from './mark-export';
import { bindMarkSelect } from './mark-select';
import { createMarkStore } from './mark-store';
import { bindMarkTool } from './mark-tool';
import { createMarksUi } from './marks-ui';
import type { Preview } from './preview';
import type { Toolbar } from './toolbar';

/** Everything about marks on the speaker page: the tool, the list, selection and delete, storage and export. */
export function createMarkParts(ctx: Ctx, current: Preview, draw: DrawState, bar: Toolbar) {
  const actions = createMarkActions(ctx);
  const exporter = createMarkExport(ctx);
  const store = createMarkStore(ctx, exporter);
  const marksUi = createMarksUi(ctx, { overlay: current.overlay, actions, exporter });
  const markTool = bindMarkTool(ctx, current, draw, actions, { cancel: () => bar.leave() });
  bar.onTool(() => markTool.refresh());
  bindMarkEvents(current.overlay, marksUi);
  const marksel = bindMarkSelect(ctx, current.overlay, actions);
  // Clearing the marks of the slide is one visible click in the tool row, in every arrangement.
  const label = ctx.t('tools.clearMarks');
  const clearMarks = h(
    ctx.env.doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-ib pnx-clear-marks', title: label, 'aria-label': label },
    sicon(ctx.env, 'eraseMarks'),
  );
  clearMarks.addEventListener('click', () => actions.clear(ctx.session.nav().slide));
  ctx.layout.slots.tools.querySelector('.pnx-tools-end')?.append(clearMarks);
  return { actions, exporter, store, marksUi, markTool, marksel };
}
