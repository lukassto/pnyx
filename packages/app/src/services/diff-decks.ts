// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import { diffDecks } from '../export/deck-diff';
import type { DeckDiff } from '../export/deck-diff';
import type { Res } from '../errors';
import type { ServiceDeps } from '../ports';
import { readSource } from './diff-source';
import type { DiffSource } from './diff-source';
import { renderDiffStrip } from './diff-visual';
import { slideLabel } from './text';

export interface DiffRequest {
  /** Two deck files or git revisions such as `HEAD:deck.md`. */
  readonly a: string;
  readonly b: string;
  /** A PNG file for the side by side strip of the changed slides. */
  readonly visual?: {
    readonly file: string;
    readonly output: string;
    readonly theme?: string | undefined;
  };
}

export interface DiffOutput extends DeckDiff {
  readonly a: string;
  readonly b: string;
  /** The PNG strip, when it was asked for and there was something to show. */
  readonly visual: string | null;
}

/** A slide level diff of two decks, by slide id. Moves, changes and meta come from `@pnyx/core`'s model. */
export async function diffService(deps: ServiceDeps, input: DiffRequest): Promise<Res<DiffOutput>> {
  const keep = input.visual !== undefined;
  const a = await readSource(deps, input.a, 'a', keep);
  if (!a.ok) return a;
  const b = await readSource(deps, input.b, 'b', keep);
  if (!b.ok) {
    await cleanup(deps, [a.value]);
    return b;
  }
  try {
    const diff = diffDecks(a.value.deck, b.value.deck, slideLabel);
    let visual: string | null = null;
    const ids = [...new Set([...diff.changed, ...diff.added, ...diff.removed].map((s) => s.id))];
    if (input.visual !== undefined && ids.length > 0) {
      const strip = await renderDiffStrip(deps, {
        a: a.value,
        b: b.value,
        ids,
        theme: input.visual.theme,
        output: input.visual.output,
        file: input.visual.file,
      });
      if (!strip.ok) return strip;
      visual = input.visual.file;
    }
    return ok({ ...diff, a: input.a, b: input.b, visual });
  } finally {
    await cleanup(deps, [a.value, b.value]);
  }
}

const cleanup = async (deps: Pick<ServiceDeps, 'fs'>, sources: readonly DiffSource[]) => {
  for (const s of sources) if (s.temporary) await deps.fs.remove(s.file);
};
