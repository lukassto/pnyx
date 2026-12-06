// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { decodePng, encodePng } from '../png/codec';
import { scaleTo } from '../png/sheet';
import type { PageSession } from './ports';
import type { ScreenshotOptions, Screenshots, Shot } from './types';

const SLIDE_IDS = `Array.from(document.querySelectorAll('section.pnx-slide'), (el) => el.id.slice(2))`;

/** One PNG per wanted slide, at most `cap`. Scaling happens in Node so the bytes are reproducible. */
export async function takeShots(
  page: PageSession,
  options: ScreenshotOptions,
): Promise<Screenshots> {
  const ids = await page.evaluate<string[]>(SLIDE_IDS);
  const wanted = ids
    .map((id, i) => ({ id, slide: i + 1 }))
    .filter(
      ({ id, slide }) =>
        options.slides === undefined || options.slides.some((s) => s === slide || s === id),
    );
  const cap = options.cap ?? wanted.length;
  const scale = options.scale ?? 1;
  const shots: Shot[] = [];
  for (const { id, slide } of wanted.slice(0, cap)) {
    const png = await page.screenshot(id, { hideText: false });
    const raster = scale < 1 ? decodePng(png) : undefined;
    const scaled =
      raster === undefined
        ? png
        : encodePng(scaleTo(raster, Math.max(1, Math.round(raster.width * scale))));
    shots.push({ slide, id, png: scaled });
  }
  return { shots, skipped: wanted.slice(cap).map((w) => w.slide) };
}
