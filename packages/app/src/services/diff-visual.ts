// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { pathToFileURL } from 'node:url';
import { ok } from '@pnyx/core';
import { esc } from '@pnyx/render';
import { APP_DEFAULTS } from '../config/defaults';
import type { Res } from '../errors';
import { appUi } from '../messages/ui';
import { join } from '../paths';
import type { ServiceDeps } from '../ports';
import { exportFailed, openBrowsing } from './browse';
import type { Browsing } from './browse';
import type { DiffSource } from './diff-source';

const D = APP_DEFAULTS.diff;

export interface VisualRequest {
  readonly a: DiffSource;
  readonly b: DiffSource;
  /** Ids of the slides to show: changed, added and removed ones. */
  readonly ids: readonly string[];
  readonly theme?: string | undefined;
  readonly output: string;
  readonly file: string;
}

async function shot(
  deps: Pick<ServiceDeps, 'log'>,
  b: Browsing,
  id: string,
): Promise<string | undefined> {
  const slide = b.data.slides.find((s) => s.id === id);
  if (slide === undefined) return undefined;
  const page = await b.session.newPage({ width: b.data.aspect.w, height: b.data.aspect.h });
  deps.log.step(`capture ${id}`);
  await page.goto(b.url(id, APP_DEFAULTS.browser.captureQuery));
  await page.settle();
  const png = await page.screenshot();
  await page.close();
  return `data:image/png;base64,${Buffer.from(png).toString('base64')}`;
}

const cell = (src: string | undefined): string =>
  src === undefined ? '<div class="none"></div>' : `<img src="${src}">`;

/** The strip as HTML: one row per slide with the old slide on the left and the new one on the right. */
function stripHtml(rows: readonly { id: string; a?: string; b?: string }[]): string {
  const head = `<div class="h">${esc(appUi('diffBefore'))}</div><div class="h">${esc(appUi('diffAfter'))}</div>`;
  const body = rows
    .map((r) => `<div class="id">${esc(r.id)}</div>${cell(r.a)}${cell(r.b)}`)
    .join('');
  return `<!doctype html><meta charset="utf-8"><style>body{margin:0;padding:${D.stripGap}px;background:${APP_DEFAULTS.sheet.page};font:14px sans-serif;display:grid;grid-template-columns:${D.thumb}px ${D.thumb}px;gap:${D.stripGap}px}.id{grid-column:1/3;font-weight:700;margin-top:${D.stripGap / 2}px}.h{color:${APP_DEFAULTS.sheet.label}}img,.none{width:${D.thumb}px;aspect-ratio:16/9;border:1px solid ${APP_DEFAULTS.sheet.line};box-sizing:border-box}.none{background:${APP_DEFAULTS.sheet.empty}}</style>${head}${body}`;
}

/** Renders the given slides of both decks next to each other into one PNG. */
export async function renderDiffStrip(
  deps: ServiceDeps,
  input: VisualRequest,
): Promise<Res<number>> {
  const dirs = { a: join(input.output, '.diff-a'), b: join(input.output, '.diff-b') };
  const open = (s: DiffSource, output: string) =>
    openBrowsing(deps, { deck: s.file, output, theme: input.theme });
  const first = await open(input.a, dirs.a);
  if (!first.ok) return first;
  const second = await open(input.b, dirs.b);
  if (!second.ok) {
    await first.value.session.close();
    return second;
  }
  try {
    const rows: { id: string; a?: string; b?: string }[] = [];
    for (const id of input.ids) {
      const a = await shot(deps, first.value, id);
      const b = await shot(deps, second.value, id);
      rows.push({ id, ...(a === undefined ? {} : { a }), ...(b === undefined ? {} : { b }) });
    }
    const html = join(input.output, 'diff-strip.html');
    await deps.fs.writeText(html, stripHtml(rows));
    const abs = await deps.fs.absolute(html);
    if (!abs.ok) return abs;
    const rowH = Math.round((D.thumb * 9) / 16) + D.stripGap + D.label;
    const page = await first.value.session.newPage({
      width: 2 * D.thumb + 3 * D.stripGap,
      height: rows.length * rowH + 3 * D.stripGap + D.label,
    });
    await page.goto(pathToFileURL(abs.value).href);
    await page.settle();
    const written = await deps.fs.writeBytes(input.file, await page.screenshot());
    await deps.fs.remove(html);
    return written.ok ? ok(rows.length) : written;
  } catch (error) {
    return exportFailed(error);
  } finally {
    await first.value.session.close();
    await second.value.session.close();
    await deps.fs.remove(dirs.a);
    await deps.fs.remove(dirs.b);
  }
}
