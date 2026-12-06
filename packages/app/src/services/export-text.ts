// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ok } from '@pnyx/core';
import type { Deck } from '@pnyx/core';
import { fill } from '../messages/fill';
import { appUi } from '../messages/ui';
import type { Problem, Res } from '../errors';
import type { ServiceDeps } from '../ports';
import { loadDeck } from './deck';
import { plainText, slideLabel } from './text';

export interface TextExport {
  readonly file: string;
  readonly slides: number;
  readonly words: number;
  readonly warnings: readonly Problem[];
}

const words = (text: string): number => text.split(/\s+/).filter(Boolean).length;
const clock = (sec: number): string =>
  `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** The speaker script as markdown, derived from deck.md alone. `full` adds slide type and timing. */
export function scriptMarkdown(deck: Deck, full: boolean): { text: string; words: number } {
  const lines = [`# ${plainText(deck.meta.title)}`, ''];
  let total = 0;
  deck.slides.forEach((slide, i) => {
    const notes = ((slide as { notes?: string }).notes ?? '').trim();
    total += words(notes);
    lines.push(`## ${fill(appUi('scriptSlide'), { n: i + 1, title: slideLabel(slide) })}`, '');
    if (full) {
      const timing = slide.timing === undefined ? '' : `, ${clock(slide.timing)}`;
      lines.push(`*${slide.type}${timing}*`, '');
    }
    lines.push(notes === '' ? `*${appUi('scriptNoNotes')}*` : notes, '');
  });
  return { text: `${lines.join('\n').trimEnd()}\n`, words: total };
}

/** Writes the deck as plain text, optionally with the full notes. */
export async function exportTextService(
  deps: Pick<ServiceDeps, 'fs'>,
  input: { deck: string | undefined; file: string; full: boolean },
): Promise<Res<TextExport>> {
  const loaded = await loadDeck(deps, input.deck);
  if (!loaded.ok) return loaded;
  const script = scriptMarkdown(loaded.value.deck, input.full);
  const written = await deps.fs.writeText(input.file, script.text);
  if (!written.ok) return written;
  return ok({
    file: input.file,
    slides: loaded.value.deck.slides.length,
    words: script.words,
    warnings: loaded.value.warnings,
  });
}
