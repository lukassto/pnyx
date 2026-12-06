// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Marking, MarkingPort } from '../ports';

export interface MarkingSettings {
  /** From `--no-watermark`, `watermark` in the config or PNYX_WATERMARK. */
  readonly watermark: boolean;
}

/**
 * The options for the pnyx mark of one command. The mark is on by default. `--no-watermark`, the
 * config key `watermark: false` or PNYX_WATERMARK=false leave it out. Nothing else is needed.
 */
export function createMarking(settings: MarkingSettings): MarkingPort {
  const marking: Marking = {
    options: settings.watermark ? {} : { watermark: false },
    watermark: settings.watermark,
  };
  return { resolve: () => marking };
}
