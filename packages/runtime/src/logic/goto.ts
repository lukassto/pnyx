// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { PRESENT } from '../config/present';

/** Digits typed for "go to slide", PowerPoint style: type the number, press Enter. */
export interface GotoBuffer {
  readonly digits: string;
  /** Time of the last digit, for the timeout. */
  readonly at: number;
}

export const EMPTY_GOTO: GotoBuffer = { digits: '', at: 0 };

/** Add a digit. A buffer older than the timeout starts again, and it never grows past the digits of the last slide. */
export function pushDigit(b: GotoBuffer, d: number, now: number, total: number): GotoBuffer {
  const fresh = b.digits === '' || now - b.at > PRESENT.gotoTimeoutMs;
  const digits = (fresh ? '' : b.digits) + String(d);
  return { digits: digits.slice(0, String(Math.max(1, total)).length), at: now };
}

/** Remove the last digit (Backspace). */
export const dropDigit = (b: GotoBuffer, now: number): GotoBuffer =>
  b.digits.length <= 1 ? EMPTY_GOTO : { digits: b.digits.slice(0, -1), at: now };

/** The slide index (0-based) the digits name, clamped to the deck, or null while empty or 0. */
export function gotoTarget(b: GotoBuffer, total: number): number | null {
  const n = Number(b.digits);
  return b.digits === '' || !Number.isFinite(n) || n < 1 ? null : Math.min(total, n) - 1;
}
