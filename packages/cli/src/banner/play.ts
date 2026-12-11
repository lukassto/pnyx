// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ANSI } from '../term/ansi';
import { bannerFrames } from './frames';
import { bannerLines, headerLine } from './render';
import type { BannerContent } from './render';
import type { BannerPlan } from './types';

export interface BannerIo {
  write(text: string): void;
  sleep(ms: number): Promise<void>;
}

/** The escape that shows the cursor again. The caller writes it too when a signal ends the process. */
export const RESTORE_CURSOR = ANSI.showCursor;

/** Exactly `rows` rows, each ending with an erase, so a shorter frame leaves nothing of a longer one. */
const block = (lines: readonly string[], rows: number): string =>
  Array.from({ length: rows }, (_, i) => `${lines[i] ?? ''}${ANSI.eraseLine}`).join('\n');

/**
 * Prints the banner. A header plan prints one line, a static plan the rows between blank lines. An
 * animated plan hides the cursor, reserves its rows first so scrolling cannot tear the redraw,
 * writes one synchronized update per frame and always shows the cursor again. Every frame has the
 * same number of rows and no row is wider than the terminal, so moving up by that count always
 * lands on the first row. An aborted signal skips to the final frame.
 */
export async function showBanner(
  io: BannerIo,
  plan: BannerPlan,
  content: BannerContent,
  signal?: AbortSignal,
): Promise<void> {
  if (plan.kind === 'none') return;
  if (plan.kind === 'header') {
    io.write(`${headerLine(plan, content.version)}\n\n`);
    return;
  }
  const final = bannerLines(plan, content);
  if (!plan.animate) {
    io.write(`\n${final.join('\n')}\n\n`);
    return;
  }
  const rows = final.length;
  io.write(`\n${ANSI.hideCursor}${'\n'.repeat(rows - 1)}${ANSI.up(rows - 1)}`);
  try {
    let previous = '';
    let last = 0;
    for (const frame of bannerFrames(plan, content)) {
      if (signal?.aborted === true) break;
      const body = block(frame.lines, rows);
      if (body !== previous)
        io.write(`${ANSI.syncStart}\r${body}${ANSI.up(rows - 1)}${ANSI.syncEnd}`);
      previous = body;
      await io.sleep(Math.max(0, frame.t - last));
      last = frame.t;
    }
    io.write(`${ANSI.syncStart}\r${block(final, rows)}\n${ANSI.syncEnd}\n`);
  } finally {
    io.write(RESTORE_CURSOR);
  }
}
