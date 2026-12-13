// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { detectDev } from './dev';
import { createEditUi } from './edit-ui';
import { createSlideEdit } from './edit-slide';
import type { DevHost } from '../notes/host';

/**
 * The dev-only part of the speaker page: editing notes and slide text in place and writing the
 * marks file. The dev server serves it next to its live-reload script, so a static build has none
 * of this code and no write path.
 */
function boot(): void {
  const host = (window as unknown as { pnyx?: { host?: DevHost } }).pnyx?.host;
  if (!host) return;
  void detectDev(host.ctx.env, host.hashToken).then((dev) => {
    if (!dev) return;
    const edit = createEditUi(host.ctx, dev, host);
    const text = createSlideEdit(host.ctx, dev, host.preview);
    host.attach({
      hasMarks: dev.hasMarks,
      layouts: dev.layouts ?? null,
      postMarks: (file) => dev.postMarks(file),
      toggleEdit: edit.toggle,
      editing: edit.editing,
      slideChanged: edit.slideChanged,
      stopTextEdit: text.stop,
    });
  });
}

boot();
