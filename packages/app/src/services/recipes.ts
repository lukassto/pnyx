// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { Issue } from '@pnyx/core';
import { checkSceneSlide } from '@pnyx/render';
import { asProblems, failWith } from '../errors';
import type { Problem, Res } from '../errors';
import type { FsPort } from '../ports';
import { loadDeck } from './deck';
import { RECIPES } from './recipes-data';
import type { Recipe } from './recipes-data';

/** Every recipe, in the order of the list. */
export const listRecipes = (): readonly Recipe[] => RECIPES;

/** One recipe by name, or an error that lists the names. */
export function recipeOf(name: string): Res<Recipe> {
  const found = RECIPES.find((r) => r.name === name);
  if (found !== undefined) return ok(found);
  return failWith('E_CLI_RECIPE_NOT_FOUND', { name, known: RECIPES.map((r) => r.name).join(', ') });
}

/** The geometry findings of each scene slide of a deck. */
export interface SceneReport {
  readonly id: string;
  readonly slide: number;
  readonly findings: readonly Problem[];
}

/**
 * Checks the scenes of a deck without a browser: the schema as in every command, then the
 * geometry of each scene (outside the canvas, overlap, crossings, label fit, motion density).
 * `slide` limits it to one slide id.
 */
export async function sceneCheckService(
  deps: { fs: FsPort },
  input: { readonly deck: string | undefined; readonly slide?: string | undefined },
): Promise<Res<readonly SceneReport[]>> {
  const loaded = await loadDeck(deps, input.deck);
  if (!loaded.ok) return loaded;
  const slides = loaded.value.deck.slides.map((slide, i) => ({ slide, number: i + 1 }));
  const wanted = slides.filter(
    (s) => s.slide.type === 'scene' && (input.slide === undefined || s.slide.id === input.slide),
  );
  if (input.slide !== undefined && !slides.some((s) => s.slide.id === input.slide))
    return failWith('E_CLI_SLIDE_NOT_FOUND', { id: input.slide });
  return ok(
    wanted.map(({ slide, number }) => {
      const issues: Issue[] =
        slide.type === 'scene' ? checkSceneSlide(slide).map((i) => ({ ...i, slide: number })) : [];
      return { id: slide.id, slide: number, findings: asProblems(issues) };
    }),
  );
}
