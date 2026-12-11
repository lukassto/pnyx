// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { pathToFileURL } from 'node:url';
import { ok } from '@pnyx/core';
import { esc } from '@pnyx/render';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Problem, Res } from '../errors';
import { join } from '../paths';
import type { ServiceDeps } from '../ports';
import { exportFailed, openBrowsing } from './browse';
import type { Browsing } from './browse';
import type { BuildRequest } from './build-core';
import type { FileEntry } from './fs-util';
import { parseRange } from './range';
import { resolveViewport } from './viewport';
import type { Viewport } from './viewport';

export interface ShotsInput extends Omit<BuildRequest, 'singleFile'> {
  /** One slide by id. With `slides` or `ids` too, every slide that any of them names. */
  readonly slide?: string | undefined;
  /** Slide numbers such as `1,3-5`. */
  readonly slides?: string | undefined;
  /** Slides by id. */
  readonly ids?: readonly string[] | undefined;
  /** Browser window of each image. Default the stage size of the deck. */
  readonly viewport?: Viewport | undefined;
  readonly contactSheet: boolean;
  /** Folder for the images. */
  readonly dir: string;
  /** The build step to show: a number, or `last` for the final state of every slide. Default: step 0. */
  readonly step?: number | 'last' | undefined;
}

export interface ShotsOutput {
  readonly files: readonly FileEntry[];
  readonly contactSheet?: string;
  readonly warnings: readonly Problem[];
}

const SHEET = { columns: 4, thumb: 480, gap: 24 };

type Listed = Browsing['data']['slides'][number];

function sheetHtml(slides: readonly Listed[], names: readonly string[]): string {
  const cells = names
    .map((name, i) => {
      const slide = slides[i];
      return `<figure><img src="${esc(name)}" width="${SHEET.thumb}"><figcaption>${(slide?.index ?? i) + 1} ${esc(slide?.id ?? '')}</figcaption></figure>`;
    })
    .join('');
  return `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:${APP_DEFAULTS.sheet.page};font:14px sans-serif;display:grid;grid-template-columns:repeat(${SHEET.columns},${SHEET.thumb}px);gap:${SHEET.gap}px;padding:${SHEET.gap}px}figure{margin:0}img{display:block;border:1px solid ${APP_DEFAULTS.sheet.line}}</style>${cells}`;
}

/** The capture query, with the build step when one was asked for. A step past the last one shows the last. */
function captureQueryFor(steps: number, step: ShotsInput['step']): string {
  const query = APP_DEFAULTS.browser.captureQuery;
  if (step === undefined) return query;
  return `${query}&step=${step === 'last' ? steps : Math.min(step, steps)}`;
}

/** The slides a request names, in deck order, or why it names none. */
function pickSlides(all: readonly Listed[], input: ShotsInput): Res<readonly Listed[]> {
  const { slide, slides, ids } = input;
  if (slide === undefined && slides === undefined && ids === undefined) return ok(all);
  const numbers = slides === undefined ? undefined : parseRange(slides, all.length);
  if (numbers !== undefined && !numbers.ok) return numbers;
  const picked = all.filter(
    (s) =>
      s.id === slide ||
      ids?.includes(s.id) === true ||
      numbers?.value.includes(s.index + 1) === true,
  );
  return picked.length === 0
    ? failWith('E_CLI_SLIDE_NOT_FOUND', { id: slide ?? ids?.join(', ') ?? '' })
    : ok(picked);
}

/** One PNG per slide at the stage size or the requested viewport, plus an optional contact sheet. */
export async function shotsService(
  deps: ServiceDeps,
  input: ShotsInput,
): Promise<Res<ShotsOutput>> {
  const browsing = await openBrowsing(deps, input);
  if (!browsing.ok) return browsing;
  const b = browsing.value;
  try {
    const slides = pickSlides(b.data.slides, input);
    if (!slides.ok) return slides;
    const size = resolveViewport(input.viewport, {
      width: b.data.aspect.w,
      height: b.data.aspect.h,
    });
    const page = await b.session.newPage(size);
    const names: string[] = [];
    const sizes: number[] = [];
    for (const slide of slides.value) {
      deps.log.step(`render slide ${slide.index + 1} of ${b.data.slides.length}`);
      await page.goto(b.url(slide.id, captureQueryFor(slide.steps, input.step)));
      await page.settle();
      const name = `${String(slide.index + 1).padStart(2, '0')}-${slide.id}.png`;
      const png = await page.screenshot();
      const written = await deps.fs.writeBytes(join(input.dir, name), png);
      if (!written.ok) return written;
      names.push(name);
      sizes.push(png.length);
    }
    await page.close();
    const files = names.map((n, i) => ({ path: join(input.dir, n), bytes: sizes[i] ?? 0 }));
    if (!input.contactSheet) return ok({ files, warnings: b.built.warnings });
    const rows = Math.ceil(names.length / SHEET.columns);
    const thumbH = Math.round((SHEET.thumb * size.height) / size.width);
    const sheetPage = await b.session.newPage({
      width: SHEET.columns * SHEET.thumb + (SHEET.columns + 1) * SHEET.gap,
      height: rows * (thumbH + SHEET.gap + 24) + SHEET.gap,
    });
    const html = join(input.dir, 'contact-sheet.html');
    await deps.fs.writeText(html, sheetHtml(slides.value, names));
    const abs = await deps.fs.absolute(html);
    if (!abs.ok) return abs;
    await sheetPage.goto(pathToFileURL(abs.value).href);
    await sheetPage.settle();
    const sheet = join(input.dir, APP_DEFAULTS.files.contactSheet);
    const sheetWritten = await deps.fs.writeBytes(sheet, await sheetPage.screenshot());
    await deps.fs.remove(html);
    if (!sheetWritten.ok) return sheetWritten;
    return ok({ files, contactSheet: sheet, warnings: b.built.warnings });
  } catch (error) {
    return exportFailed(error);
  } finally {
    await b.session.close();
  }
}
