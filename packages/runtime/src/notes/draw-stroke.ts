// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { smooth } from '../logic/strokes';
import type { Session } from '../logic/session-types';

type Point = readonly [number, number];

/** What a stroke reads and writes: the session, the current tool and the preview. */
export interface StrokeIo {
  readonly session: Session;
  /** The pen or highlighter in hand, and the colour index. */
  tool(): 'pen' | 'highlighter';
  color(): number;
  slide(): number;
  smoothing(): number;
  /** Show the stroke on the local preview. */
  local(pts: readonly number[]): void;
  /** Whether a live update may go out now. */
  due(): boolean;
}

/** The lifecycle of one stroke. */
export interface Stroke {
  begin(from: Point): void;
  /** Add the points of one pointer move (coalesced events included). */
  extend(points: readonly Point[]): void;
  /** Finish the gesture. The stroke is committed only when `commit` is true. */
  end(commit: boolean): void;
}

/** One pen or highlighter stroke: grows while the pointer moves, goes live, then is committed. */
export function createStroke(io: StrokeIo): Stroke {
  let pts: number[] = [];
  let origin: Point | null = null;
  return {
    begin: (from) => {
      origin = from;
      pts = [...from];
    },
    extend: (points) => {
      if (!origin) return;
      for (const p of points) pts.push(...p);
      const line = smooth(pts, io.smoothing());
      io.local(line);
      if (io.due()) io.session.live(io.slide(), io.tool(), io.color(), line);
    },
    end: (commit) => {
      if (origin && commit) {
        const line = pts.length > 2 ? smooth(pts, io.smoothing()) : [...origin, ...origin];
        io.session.addStroke(io.slide(), io.tool(), io.color(), line);
        io.session.live(io.slide(), io.tool(), io.color(), []);
        io.local([]);
      }
      origin = null;
      pts = [];
    },
  };
}
