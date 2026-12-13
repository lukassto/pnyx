// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import type { Problem, Res } from '../errors';
import { hasProblemErrors } from '../errors';
import type { ServiceDeps } from '../ports';
import { loadAssets, loadDeck, referencedPaths, themeFiles } from './deck';
import { loadExtensionFiles, loadPack } from './project-files';
import { DEFAULT_THEME, isBuiltinTheme } from './theme-load';
import { join } from '../paths';
import { slideLabel } from './text';

export interface SlideSummary {
  readonly index: number;
  readonly id: string;
  readonly type: string;
  readonly title: string;
}

export interface ValidateOutput {
  readonly file: string;
  readonly title: string;
  readonly lang: string;
  readonly theme: string;
  readonly slides: readonly SlideSummary[];
  readonly warnings: readonly Problem[];
}

/**
 * The checks of a deck that parses: unknown fields, limits, missing files and an invalid theme
 * file. With `strict`, warnings count as errors. Callers use `validateService`, which also covers
 * a deck that does not parse.
 */
export async function checkDeckFiles(
  deps: Pick<ServiceDeps, 'fs'>,
  input: { deck: string | undefined; strict: boolean },
): Promise<Res<ValidateOutput>> {
  const loaded = await loadDeck(deps, input.deck);
  if (!loaded.ok) return loaded;
  const { deck, dir, file } = loaded.value;
  const issues: Problem[] = [...loaded.value.warnings];
  const themeSpec = deck.meta.theme;
  let fromTheme: string[] = [];
  if (themeSpec !== undefined && !isBuiltinTheme(themeSpec)) {
    const loadedPack = await loadPack(deps.fs, join(dir, themeSpec));
    if (loadedPack.ok) {
      issues.push(...loadedPack.value.problems);
      const { pack } = loadedPack.value;
      // A file that the pack ships is checked by the pack, any other is a file of the deck.
      fromTheme = themeFiles(pack.theme).filter((path) => pack.assets?.[path] === undefined);
    } else issues.push(...loadedPack.error);
  }
  const project = await loadExtensionFiles(deps.fs, dir, { scripts: false });
  issues.push(...project.problems);
  const assets = await loadAssets(deps.fs, dir, referencedPaths(deck, fromTheme), deck);
  if (!assets.ok) issues.push(...assets.error);
  const blocked = input.strict ? issues.length > 0 : hasProblemErrors(issues);
  if (blocked) return fail(issues);
  return ok({
    file,
    title: deck.meta.title,
    lang: deck.meta.lang,
    theme: themeSpec ?? DEFAULT_THEME,
    slides: deck.slides.map((slide, i) => ({
      index: i + 1,
      id: slide.id,
      type: slide.type,
      title: slideLabel(slide),
    })),
    warnings: issues,
  });
}
