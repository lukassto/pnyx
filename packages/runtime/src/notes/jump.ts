// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { createGoto } from '../dom/goto';
import { createOverview } from '../dom/overview';
import type { Ctx } from './ctx';

/** The overview grid (G) and the typed slide number, both mounted on the page. */
export function createJump(ctx: Ctx, slides: readonly HTMLElement[]) {
  const { env, data, t, session } = ctx;
  const overview = createOverview(env, data, slides, t, (i) => {
    overview.close();
    session.go({ t: 'goto', slide: i });
  });
  const goto = createGoto(env, t, data.slides.length, (i) => session.go({ t: 'goto', slide: i }));
  env.doc.body.append(overview.el, goto.el);
  return { overview, goto };
}
