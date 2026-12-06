// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue, fail, ok, parseDeckPartial } from '@pnyx/core';
import type { Problem, Res } from '../errors';
import { join } from '../paths';
import type { ServiceDeps } from '../ports';
import { locateDeck } from './deck';
import { checkDeckFiles } from './validate-checks';
import type { ValidateOutput } from './validate-checks';

export type { SlideSummary, ValidateOutput } from './validate-checks';

interface Numbered {
  readonly number: number;
  readonly slide: { type: string; images?: readonly { src: string }[] };
}

/** Image files of the slides that were readable, with the slide that uses each. */
const imageRefs = (slides: readonly Numbered[]): { number: number; src: string }[] =>
  slides.flatMap(({ number, slide }) =>
    slide.type === 'image' ? (slide.images ?? []).map((image) => ({ number, src: image.src })) : [],
  );

/** A missing image is reported once for every slide that uses it, so each finding has a slide. */
function numbered(problems: readonly Problem[], slides: readonly Numbered[]): Problem[] {
  const refs = imageRefs(slides);
  return problems.flatMap((p) => {
    if (p.code !== 'E_RENDER_IMAGE_MISSING' || p.slide !== undefined) return [p];
    const users = refs.filter((ref) => ref.src === p.path);
    return users.length === 0 ? [p] : users.map((ref) => ({ ...p, slide: ref.number }));
  });
}

/**
 * The one validation path of the CLI and the MCP server, in one pass. A file with schema errors is still checked for trust, duplicate ids and
 * missing images on the slides that did parse, so the findings of every stage arrive together.
 */
export async function validateService(
  deps: Pick<ServiceDeps, 'fs'>,
  input: { deck: string | undefined; strict: boolean },
): Promise<Res<ValidateOutput>> {
  const where = await locateDeck(deps.fs, input.deck);
  const source = await deps.fs.readText(where.file);
  if (!source.ok) return source;
  const partial = parseDeckPartial(source.value);
  const slides = partial.slides as readonly Numbered[];
  if (partial.issues.some((i) => i.severity === 'error') || partial.meta === undefined) {
    const missing: Problem[] = [];
    for (const ref of imageRefs(slides)) {
      if (!(await deps.fs.exists(join(where.dir, ref.src))))
        missing.push({
          ...errorIssue(
            'E_RENDER_IMAGE_MISSING',
            { src: ref.src },
            { path: ref.src, slide: ref.number },
          ),
        });
    }
    return fail([...partial.issues.map((i) => ({ ...i, file: where.file })), ...missing]);
  }
  const checked = await checkDeckFiles(deps, input);
  if (!checked.ok) return fail(numbered(checked.error, slides));
  return ok({ ...checked.value, warnings: numbered(checked.value.warnings, slides) });
}
