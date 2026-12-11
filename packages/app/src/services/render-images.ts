// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { Problem, Res } from '../errors';
import { join } from '../paths';
import type { ServiceDeps } from '../ports';
import { loadDeck } from './deck';
import { shotsService } from './shots';
import { APP_DEFAULTS } from '../config/defaults';
import type { Viewport } from './viewport';

export interface RenderImagesInput {
  readonly deck: string | undefined;
  /** One slide id, or all slides when absent. */
  readonly slide: string | undefined;
  /** Several slide ids, rendered alone instead of the whole deck. */
  readonly ids?: readonly string[] | undefined;
  /** Browser window of each image. Default the stage size of the deck. */
  readonly viewport?: Viewport | undefined;
  readonly contactSheet: boolean;
  /** Scratch folder below the root for the files of one call. It is removed after. */
  readonly tempDir: string;
}

export interface RenderImagesOutput {
  /** One PNG per rendered slide, in deck order. */
  readonly images: readonly { id: string; index: number; bytes: Uint8Array }[];
  readonly contactSheet?: Uint8Array | undefined;
  readonly warnings: readonly Problem[];
}

/**
 * Renders slide images without leaving files in the deck folder. The deck is built and shot in a
 * scratch folder under the root, the PNGs are read into memory, and the folder is removed whatever
 * happened.
 */
export async function renderImagesService(
  deps: ServiceDeps,
  input: RenderImagesInput,
): Promise<Res<RenderImagesOutput>> {
  const loaded = await loadDeck(deps, input.deck);
  if (!loaded.ok) return loaded;
  const work = join(input.tempDir, `render-${deps.clock.now()}`);
  try {
    const shots = await shotsService(deps, {
      deck: input.deck,
      output: join(work, 'output'),
      dir: join(work, APP_DEFAULTS.files.shotsDir),
      slide: input.slide,
      ids: input.ids,
      viewport: input.viewport,
      contactSheet: input.contactSheet,
    });
    if (!shots.ok) return shots;
    const images: { id: string; index: number; bytes: Uint8Array }[] = [];
    for (const { path: file } of shots.value.files) {
      const bytes = await deps.fs.readBytes(file);
      if (!bytes.ok) return bytes;
      // File names are `NN-<id>.png`: the number is the slide's position in the deck.
      const name = file.split('/').pop() ?? '';
      const index = Number(name.slice(0, 2));
      const id = loaded.value.deck.slides[index - 1]?.id ?? name.slice(3, -4);
      images.push({ id, index, bytes: bytes.value });
    }
    let contactSheet: Uint8Array | undefined;
    if (shots.value.contactSheet !== undefined) {
      const sheet = await deps.fs.readBytes(shots.value.contactSheet);
      if (!sheet.ok) return sheet;
      contactSheet = sheet.value;
    }
    return ok({ images, contactSheet, warnings: shots.value.warnings });
  } finally {
    await deps.fs.remove(work);
    const left = await deps.fs.list(input.tempDir);
    if (left.ok && left.value.length === 0) await deps.fs.remove(input.tempDir);
  }
}
