// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import type { Res } from '../errors';
import type { ServiceDeps, ShotOptions } from '../ports';
import type { Browsing } from './browse';

export interface Captured {
  readonly id: string;
  readonly index: number;
  readonly bytes: Uint8Array;
}

/** One screenshot per slide in the clean static mode, at the stage size of the deck. */
export async function captureSlides(
  deps: Pick<ServiceDeps, 'log'>,
  b: Browsing,
  shot: ShotOptions,
): Promise<Res<Captured[]>> {
  const page = await b.session.newPage({ width: b.data.aspect.w, height: b.data.aspect.h });
  const out: Captured[] = [];
  for (const slide of b.data.slides) {
    deps.log.step(`capture slide ${slide.index + 1} of ${b.data.slides.length}`);
    await page.goto(b.url(slide.id, APP_DEFAULTS.browser.captureQuery));
    await page.settle();
    out.push({ id: slide.id, index: slide.index, bytes: await page.screenshot(shot) });
  }
  await page.close();
  return ok(out);
}
