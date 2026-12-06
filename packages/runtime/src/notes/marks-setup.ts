// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ctx } from './ctx';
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
  return { actions, exporter, store, marksUi, markTool, marksel };
}
