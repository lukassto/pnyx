// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { buildPptx } from '../export/pptx/package';
import type { Problem, Res } from '../errors';
import type { ServiceDeps } from '../ports';
import { exportFailed, openBrowsing } from './browse';
import type { BuildRequest } from './build-core';
import { captureSlides } from './capture';

export interface PptxRequest extends Omit<BuildRequest, 'singleFile'> {
  readonly file: string;
  /** JPEG quality from 1 to 100. Absent: lossless PNG. */
  readonly quality?: number | undefined;
  readonly author?: string | undefined;
}

export interface PptxOutput {
  readonly file: string;
  readonly slides: number;
  readonly format: 'png' | 'jpeg';
  readonly bytes: number;
  readonly warnings: readonly Problem[];
}

/**
 * One full-slide image per slide, the speaker notes in the notes field and the slide title as the
 * slide name. The result looks right and cannot be edited: it is for venues that insist on PowerPoint.
 */
export async function exportPptxService(
  deps: ServiceDeps,
  input: PptxRequest,
): Promise<Res<PptxOutput>> {
  const browsing = await openBrowsing(deps, input);
  if (!browsing.ok) return browsing;
  const b = browsing.value;
  try {
    const format = input.quality === undefined ? 'png' : 'jpeg';
    const shots = await captureSlides(deps, b, {
      format,
      ...(input.quality === undefined ? {} : { quality: input.quality }),
    });
    if (!shots.ok) return shots;
    const bytes = buildPptx({
      title: b.data.title,
      author: input.author,
      lang: b.data.lang,
      aspect: b.data.aspect.w / b.data.aspect.h,
      created: deps.clock.now(),
      slides: b.data.slides.map((s) => ({
        name: s.title === '' ? s.id : s.title,
        notes: s.notesText,
        image: { bytes: shots.value[s.index]?.bytes ?? new Uint8Array(), format },
      })),
    });
    const written = await deps.fs.writeBytes(input.file, bytes);
    if (!written.ok) return written;
    return ok({
      file: input.file,
      slides: b.data.slides.length,
      format,
      bytes: bytes.length,
      warnings: b.built.warnings,
    });
  } catch (error) {
    return exportFailed(error);
  } finally {
    await b.session.close();
  }
}
