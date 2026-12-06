// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';

/** How many colours the terminal can show. `mono` means no escape codes at all. */
export type Profile = 'truecolor' | '256' | '16' | 'mono';
/** Which ground the colours are chosen for. */
export type Ground = 'dark' | 'light';

export interface Style {
  readonly profile: Profile;
  readonly ground: Ground;
  /** False for `mono`: every function below then returns its input unchanged (inverse draws brackets). */
  readonly on: boolean;
  dim(s: string): string;
  bold(s: string): string;
  /** Inverse video, used for the caret. Without colour it shows as `[x]`. */
  inv(s: string): string;
  /** The accent. */
  mint(s: string): string;
  /** Amber, for validation messages only. */
  warn(s: string): string;
  rgb(rgb: readonly [number, number, number], s: string): string;
}

const T = CLI_DEFAULTS.term;
// eslint-disable-next-line no-control-regex
const ANSI = /\u001b\[[0-9;]*m/g;

export function makeStyle(profile: Profile, ground: Ground = 'dark'): Style {
  const on = profile !== 'mono';
  const fg = (rgb: readonly number[], i256: number, i16: number): string =>
    profile === 'truecolor'
      ? `\u001b[38;2;${rgb.join(';')}m`
      : profile === '256'
        ? `\u001b[38;5;${i256}m`
        : `\u001b[${i16}m`;
  const colour = (rgb: readonly number[], i256: number, i16: number) => (s: string) =>
    on ? `${fg(rgb, i256, i16)}${s}\u001b[39m` : s;
  return {
    profile,
    ground,
    on,
    dim: (s) => (on ? `\u001b[2m${s}\u001b[22m` : s),
    bold: (s) => (on ? `\u001b[1m${s}\u001b[22m` : s),
    inv: (s) => (on ? `\u001b[7m${s}\u001b[27m` : `[${s}]`),
    mint: colour(T.mint[ground], T.mint.i256[ground], T.mint.i16),
    warn: colour(T.warn[ground], T.warn.i256[ground], T.warn.i16),
    rgb: (rgb, s) => colour(rgb, T.mint.i256[ground], T.mint.i16)(s),
  };
}

export const strip = (s: string): string => s.replace(ANSI, '');
/** Visible length. Every glyph used by the banner and the wizard is one column wide. */
const visibleLength = (s: string): number => Array.from(strip(s)).length;
export const pad = (s: string, n: number): string =>
  s + ' '.repeat(Math.max(0, n - visibleLength(s)));

/** Cuts a styled line to `cols` visible columns and closes open styles. */
export function clip(s: string, cols: number): string {
  if (visibleLength(s) <= cols) return s;
  let out = '';
  let seen = 0;
  // eslint-disable-next-line no-control-regex
  for (const m of s.matchAll(/(\u001b\[[0-9;]*m)|([\s\S])/gu)) {
    if (m[1] !== undefined) {
      out += m[1];
      continue;
    }
    if (seen >= cols - 1) break;
    out += m[2] ?? '';
    seen++;
  }
  return `${out}\u001b[0m…`;
}
