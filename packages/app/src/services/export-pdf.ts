// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith } from '../errors';
import type { Problem, Res } from '../errors';
import type { PdfOptions, ServiceDeps } from '../ports';
import { exportFailed, openBrowsing } from './browse';
import type { BuildRequest } from './build-core';
import { slideLevels } from '../export/outline';
import { appUi } from '../messages/ui';
import { parseRange } from './range';

export interface PdfInput extends Omit<BuildRequest, 'singleFile'> {
  readonly file: string;
  readonly withSteps: boolean;
  readonly range?: string | undefined;
  readonly notes: boolean;
  readonly outline: boolean;
  readonly author?: string | undefined;
  readonly keywords?: readonly string[] | undefined;
}

export interface PdfOutput {
  readonly file: string;
  readonly pages: number;
  readonly bytes: number;
  readonly warnings: readonly Problem[];
}

type Browsed = Extract<Awaited<ReturnType<typeof openBrowsing>>, { ok: true }>['value'];
type BrowserPage = Awaited<ReturnType<Browsed['session']['newPage']>>;
interface Printed {
  readonly bytes: Uint8Array;
  readonly pages: number;
}

/** The slide numbers to print: the range, or every slide. */
function wantedPages(range: string | undefined, b: Browsed): Res<Set<number>> {
  if (range === undefined) return ok(new Set(b.data.slides.map((s) => s.index + 1)));
  const chosen = parseRange(range, b.data.slides.length);
  return chosen.ok ? ok(new Set(chosen.value)) : chosen;
}

/** One PDF page per build step of every wanted slide, merged. `first` gets the page each slide starts on. */
async function printSteps(
  deps: ServiceDeps,
  b: Browsed,
  page: BrowserPage,
  wanted: Set<number>,
  first: Map<number, number>,
): Promise<Res<Printed>> {
  const parts: Uint8Array[] = [];
  let pages = 0;
  for (const slide of b.data.slides.filter((s) => wanted.has(s.index + 1))) {
    first.set(slide.index + 1, pages + 1);
    for (let step = 0; step <= slide.steps; step++) {
      deps.log.step(`pdf slide ${slide.index + 1} step ${step}`);
      await page.goto(b.url(slide.id, `${APP_DEFAULTS.browser.captureQuery}&step=${step}`));
      await page.settle();
      parts.push(await page.pdf({ screen: true }));
      pages += 1;
    }
  }
  const merged = await deps.pdf.merge(parts);
  return merged.ok ? ok({ bytes: merged.value, pages }) : merged;
}

/** The deck through the print stylesheet in one go, limited to the wanted pages. */
async function printPages(
  b: Browsed,
  page: BrowserPage,
  range: string | undefined,
  wanted: Set<number>,
  first: Map<number, number>,
): Promise<Res<Printed>> {
  await page.goto(b.url(undefined, 'mode=print'));
  await page.settle();
  const pageRanges = range === undefined ? undefined : [...wanted].join(',');
  const bytes = await page.pdf({
    screen: false,
    ...(pageRanges === undefined ? {} : { pages: pageRanges }),
  });
  [...wanted].forEach((n, i) => {
    first.set(n, i + 1);
  });
  return ok({ bytes, pages: wanted.size });
}

/** Outline and note annotations, placed on the first page of each slide. */
function pdfOptions(
  deps: ServiceDeps,
  input: PdfInput,
  b: Browsed,
  first: Map<number, number>,
): PdfOptions {
  const levels = slideLevels(b.data.slides.map((s) => s.type));
  return {
    title: b.data.title,
    lang: b.data.lang,
    author: input.author,
    keywords: input.keywords ?? [],
    producer: APP_DEFAULTS.pdf.producer,
    created: deps.clock.now(),
    outline: input.outline
      ? b.data.slides.flatMap((s) => {
          const at = first.get(s.index + 1);
          const level = levels[s.index] ?? 0;
          return at === undefined ? [] : [{ title: s.title, page: at, level }];
        })
      : [],
    notes: input.notes
      ? b.data.slides.flatMap((s) => {
          const at = first.get(s.index + 1);
          return at === undefined || s.notesText === ''
            ? []
            : [{ page: at, text: s.notesText, label: appUi('pdfNoteLabel') }];
        })
      : [],
  };
}

/**
 * PDF through the browser print path: page size from `@page`, backgrounds on, fonts and images
 * settled. With steps, each build step is its own page. Outline, notes and metadata need pdf-lib.
 */
export async function exportPdfService(
  deps: ServiceDeps,
  input: PdfInput,
): Promise<Res<PdfOutput>> {
  const needsLib = input.withSteps || input.notes || input.outline;
  if (needsLib && !(await deps.pdf.available())) return failWith('E_CLI_DEP_PDFLIB');
  const browsing = await openBrowsing(deps, input);
  if (!browsing.ok) return browsing;
  const b = browsing.value;
  try {
    const wanted = wantedPages(input.range, b);
    if (!wanted.ok) return wanted;
    const page = await b.session.newPage({ width: b.data.aspect.w, height: b.data.aspect.h });
    const first = new Map<number, number>();
    const printed = input.withSteps
      ? await printSteps(deps, b, page, wanted.value, first)
      : await printPages(b, page, input.range, wanted.value, first);
    if (!printed.ok) return printed;
    let { bytes } = printed.value;
    const { pages } = printed.value;
    // Metadata is added whenever the PDF library is there, an export without the optional library still succeeds.
    if (needsLib || (await deps.pdf.available())) {
      const options = pdfOptions(deps, input, b, first);
      const annotated = await deps.pdf.annotate(bytes, options);
      if (!annotated.ok) return annotated;
      bytes = annotated.value;
    }
    const written = await deps.fs.writeBytes(input.file, bytes);
    if (!written.ok) return written;
    return ok({ file: input.file, pages, bytes: bytes.length, warnings: b.built.warnings });
  } catch (error) {
    return exportFailed(error);
  } finally {
    await b.session.close();
  }
}
