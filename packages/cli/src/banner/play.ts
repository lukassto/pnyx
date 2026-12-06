// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { bannerFrames } from './frames';
import { bannerLines } from './render';
import type { BannerPlan } from './types';

const B = CLI_DEFAULTS.banner;

export interface BannerIo {
  write(text: string): void;
  sleep(ms: number): Promise<void>;
}

/** The escape that shows the cursor again. The caller writes it too when a signal ends the process. */
export const RESTORE_CURSOR = B.cursor.show;

const block = (lines: readonly string[]): string => lines.map((l) => l + B.clearLine).join('\n');

/**
 * Prints the banner. A static plan prints the rows between blank lines. An animated plan hides the
 * cursor, reserves its rows first so scrolling cannot tear the redraw, writes one synchronized
 * update per frame and always shows the cursor again. An aborted signal skips to the final frame.
 */
export async function showBanner(
  io: BannerIo,
  plan: BannerPlan,
  version: string,
  signal?: AbortSignal,
): Promise<void> {
  if (!plan.show) return;
  const final = bannerLines(plan, version);
  if (!plan.animate) {
    io.write(`\n${final.join('\n')}\n\n`);
    return;
  }
  const rows = final.length;
  io.write(`\n${B.cursor.hide}${'\n'.repeat(rows - 1)}${B.moveUp(rows - 1)}`);
  try {
    let previous = '';
    let last = 0;
    for (const frame of bannerFrames(plan, version)) {
      if (signal?.aborted === true) break;
      const body = block(frame.lines);
      if (body !== previous) io.write(`${B.sync.begin}\r${body}${B.moveUp(rows - 1)}${B.sync.end}`);
      previous = body;
      await io.sleep(Math.max(0, frame.t - last));
      last = frame.t;
    }
    io.write(`${B.sync.begin}\r${block(final)}\n${B.sync.end}\n`);
  } finally {
    io.write(RESTORE_CURSOR);
  }
}
