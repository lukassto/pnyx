// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { DEFAULTS } from '../config/defaults';
import { createThrottle } from '../logic/arrow';
import type { Ctx } from './ctx';

type Point = readonly [number, number];

export interface MarkDraft {
  /** Send the mark in progress to the deck, if both mirror settings allow it. */
  mirror(a: Point, b: Point, box: boolean): void;
  /** Tell the deck the mark in progress is gone. */
  discard(): void;
}

/** The throttled live copy of a mark while it is being drawn. */
export function createMarkDraft(ctx: Ctx): MarkDraft {
  const { env, session, settings } = ctx;
  const sender = createThrottle(
    env.clock,
    (a: Point, b: Point, box: boolean) =>
      session.draft(true, box ? 'box' : 'pin', session.nav().slide, a, b),
    DEFAULTS.pointerThrottleMs,
  );
  return {
    mirror: (a, b, box) => {
      if (settings.get('mirrorMarks') === 'on' && settings.get('mirrorLive') === 'on')
        sender.push(a, b, box);
    },
    discard: () => {
      sender.reset();
      session.draft(false, 'pin', session.nav().slide, [0, 0], [0, 0]);
    },
  };
}
