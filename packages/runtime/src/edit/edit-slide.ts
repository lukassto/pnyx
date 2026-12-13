// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from '../notes/ctx';
import type { Dev } from './dev';
import { createNewSlideForm } from './edit-new-slide';

/** The edit bar of the speaker page with the "New slide after this" form. */
export function createSlideEdit(ctx: Ctx, dev: Dev): void {
  const { env, t, session, toast, data, layout } = ctx;
  const { doc } = env;
  const slideId = (): string => data.slides[session.nav().slide]?.id ?? '';
  const { title, add } = createNewSlideForm({ doc, t, toast, dev, slideId });
  layout.panes.notes.append(h(doc, 'div', { class: 'pnx-editbar' }, title, add));
}
