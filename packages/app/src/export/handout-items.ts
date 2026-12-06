// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

/** What the adapter draws. The origin is the top left corner of the page, y grows downwards. */
export type DrawItem =
  | { kind: 'image'; slide: number; x: number; y: number; w: number; h: number }
  | { kind: 'frame'; x: number; y: number; w: number; h: number }
  | {
      kind: 'text';
      x: number;
      /** Baseline. */
      y: number;
      size: number;
      text: string;
      tone: 'ink' | 'muted';
      bold?: boolean;
      align?: 'left' | 'center' | 'right';
    }
  | { kind: 'rule'; x1: number; x2: number; y: number; tone: 'muted' | 'frame' };

export interface PlannedPage {
  readonly items: DrawItem[];
}
