// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { fail, ok } from '@pnyx/core';
import { problem } from '../errors';
import type { Res } from '../errors';

interface PageSlide {
  readonly id: string;
  readonly index: number;
  readonly type: string;
  readonly title: string;
  readonly steps: number;
  readonly notesText: string;
  readonly timingSec: number;
}

export interface PageData {
  readonly deckId: string;
  readonly title: string;
  readonly lang: string;
  readonly aspect: { readonly w: number; readonly h: number };
  readonly slides: readonly PageSlide[];
}

interface RawData {
  deckId?: string;
  title?: string;
  lang?: string;
  aspect?: PageData['aspect'];
  slides?: Partial<PageSlide>[];
}

const DATA = /<script type="application\/json" id="pnx-data">([\s\S]*?)<\/script>/;

/** Reads the data element that the renderer writes into every page. */
export function readPageData(html: string): Res<PageData> {
  const match = DATA.exec(html);
  try {
    if (match?.[1] === undefined) throw new Error('no data element');
    const raw = JSON.parse(match[1]) as RawData;
    const slides = (raw.slides ?? []).map<PageSlide>((s, i) => ({
      id: s.id ?? '',
      index: s.index ?? i,
      type: s.type ?? '',
      title: s.title ?? '',
      steps: s.steps ?? 0,
      notesText: s.notesText ?? '',
      timingSec: s.timingSec ?? 0,
    }));
    return ok({
      deckId: raw.deckId ?? '',
      title: raw.title ?? '',
      lang: raw.lang ?? 'en',
      aspect: raw.aspect ?? { w: 1920, h: 1080 },
      slides,
    });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    return fail([problem('E_CLI_EXPORT_FAILED', { detail: `page data: ${detail}` })]);
  }
}
