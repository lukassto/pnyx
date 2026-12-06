// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import { failWith, problem } from '../errors';
import type { Problem, Res } from '../errors';
import { appUi } from '../messages/ui';
import type { HandoutLayout, HandoutSlide, ServiceDeps } from '../ports';
import { attachBrowser, buildForData, exportFailed } from './browse';
import type { Prepared } from './browse';
import type { BuildRequest } from './build-core';
import { captureSlides } from './capture';

const H = APP_DEFAULTS.handout;

export interface HandoutRequest extends Omit<BuildRequest, 'singleFile'> {
  readonly file: string;
  readonly layout: HandoutLayout;
  readonly perPage: number;
  readonly paper: 'a4' | 'letter';
  /** `today` prints the date of the clock, any other text is printed as given. */
  readonly date?: string | undefined;
  readonly author?: string | undefined;
}

export interface HandoutOutput {
  readonly file: string;
  readonly pages: number;
  readonly slides: number;
  readonly layout: HandoutLayout;
  readonly bytes: number;
  readonly warnings: readonly Problem[];
}

const isoDate = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

/** `today` prints the date of the clock, any other text is printed as given. */
const printedDate = (date: string | undefined, now: number): string | undefined =>
  date === 'today' ? isoDate(now) : date;

function handoutSlides(
  slides: Prepared['data']['slides'],
  images: Map<number, Uint8Array> | undefined,
): HandoutSlide[] {
  return slides.map((s) => {
    const bytes = images?.get(s.index);
    return {
      number: s.index + 1,
      title: s.title,
      notes: s.notesText,
      image: bytes === undefined ? undefined : { bytes, format: 'jpeg' },
    };
  });
}

/**
 * A printable PDF with slide thumbnails and speaker notes. The thumbnails are screenshots in the
 * clean static mode. The layout `notes-only` has no thumbnails, so it needs no browser.
 */
export async function exportHandoutService(
  deps: ServiceDeps,
  input: HandoutRequest,
): Promise<Res<HandoutOutput>> {
  if (!(await deps.pdf.available())) return failWith('E_CLI_DEP_PDFLIB');
  const prepared = await buildForData(deps, input);
  if (!prepared.ok) return prepared;
  const { built, data } = prepared.value;
  // A notes-only handout shows no slide, so it skips the browser and works without Chromium.
  const withImages = input.layout !== 'notes-only';
  const browsing = withImages ? await attachBrowser(deps, prepared.value) : undefined;
  if (browsing !== undefined && !browsing.ok) return browsing;
  const session = browsing?.value.session;
  try {
    let images: Map<number, Uint8Array> | undefined;
    if (browsing !== undefined) {
      const shots = await captureSlides(deps, browsing.value, {
        format: 'jpeg',
        quality: H.jpegQuality,
      });
      if (!shots.ok) return shots;
      images = new Map(shots.value.map((s) => [s.index, s.bytes]));
    }
    const slides = handoutSlides(data.slides, images);
    const now = deps.clock.now();
    const made = await deps.pdf.handout({
      title: data.title,
      lang: data.lang,
      author: input.author,
      layout: input.layout,
      perPage: input.perPage,
      paper: input.paper,
      date: printedDate(input.date, now),
      created: now,
      aspect: data.aspect.w / data.aspect.h,
      slides,
      labels: {
        page: appUi('handoutPage', { n: '{n}', total: '{total}' }),
        noNotes: appUi('handoutNoNotes'),
        notes: appUi('handoutNotesLine'),
      },
    });
    if (!made.ok) return made;
    const written = await deps.fs.writeBytes(input.file, made.value.bytes);
    if (!written.ok) return written;
    const cut: Problem[] =
      made.value.truncated === 0
        ? []
        : [problem('E_CLI_HANDOUT_TRUNCATED', { count: made.value.truncated }, 'warning')];
    return ok({
      file: input.file,
      pages: made.value.pages,
      slides: slides.length,
      layout: input.layout,
      bytes: made.value.bytes.length,
      warnings: [...built.warnings, ...cut],
    });
  } catch (error) {
    return exportFailed(error);
  } finally {
    await session?.close();
  }
}
