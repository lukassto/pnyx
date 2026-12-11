// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { LOOK_GLYPHS } from '../config/generated';

/** The glyphs of the terminal output. `spinner` holds the frames, `box` the four corners. */
export interface Glyphs {
  readonly ok: string;
  readonly fail: string;
  readonly warn: string;
  readonly info: string;
  readonly step: string;
  readonly done: string;
  readonly arrow: string;
  readonly pointer: string;
  readonly dot: string;
  readonly ellipsis: string;
  readonly bar: string;
  readonly rule: string;
  readonly box: readonly [string, string, string, string];
  readonly spinner: readonly string[];
}

const build = (set: (typeof LOOK_GLYPHS)['unicode' | 'ascii']): Glyphs => {
  const [tl = '+', tr = '+', bl = '+', br = '+'] = Array.from(set.box);
  return { ...set, box: [tl, tr, bl, br], spinner: Array.from(set.spinner) };
};

const UNICODE = build(LOOK_GLYPHS.unicode);
const ASCII = build(LOOK_GLYPHS.ascii);

/** The Unicode set, or the ASCII stand-ins for a terminal without Unicode. */
export const glyphsFor = (unicode: boolean): Glyphs => (unicode ? UNICODE : ASCII);
