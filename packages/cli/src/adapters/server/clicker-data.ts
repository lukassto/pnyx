// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '@pnyx/app';
import type { FsPort } from '@pnyx/app';

const DATA = /<script type="application\/json" id="pnx-data">([\s\S]*?)<\/script>/;
const SLIDE_KEYS = ['id', 'title', 'steps', 'notesText', 'timingSec'] as const;

/**
 * What the phone clicker needs from the built deck: ids, titles, build steps, the notes of each
 * slide and the planned time. Everything else of the page data stays on the server.
 */
export async function clickerData(
  files: FsPort,
): Promise<{ status: number; body: Record<string, unknown> }> {
  const page = await files.readText(APP_DEFAULTS.files.page);
  const json = page.ok ? DATA.exec(page.value)?.[1] : undefined;
  if (json === undefined) return { status: 404, body: { error: 'no deck page' } };
  try {
    const data = JSON.parse(json) as {
      deckId?: string;
      title?: string;
      durationSec?: number;
      slides?: Record<string, unknown>[];
    };
    const slides = (data.slides ?? []).map((s) =>
      Object.fromEntries(SLIDE_KEYS.map((k) => [k, s[k] ?? (k === 'steps' ? 0 : '')])),
    );
    return {
      status: 200,
      body: {
        deckId: data.deckId ?? '',
        title: data.title ?? '',
        durationSec: data.durationSec ?? 0,
        slides,
      },
    };
  } catch {
    return { status: 500, body: { error: 'bad deck data' } };
  }
}
