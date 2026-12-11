// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import { ANSI } from './ansi';
import { glyphsFor } from './glyphs';
import type { Glyphs } from './glyphs';

/** How many colours the terminal can show. `mono` means no colour codes at all. */
export type Profile = 'truecolor' | '256' | '16' | 'mono';
/** Which ground the colours are chosen for. */
export type Ground = 'dark' | 'light';

export interface Style {
  readonly profile: Profile;
  readonly ground: Ground;
  /** False for `mono`: every function below then returns its input unchanged (inverse draws brackets). */
  readonly on: boolean;
  /** The glyph set: Unicode, or the ASCII stand-ins of `--ascii`. */
  readonly g: Glyphs;
  dim(s: string): string;
  bold(s: string): string;
  /** Inverse video, used for the caret. Without colour it shows as `[x]`. */
  inv(s: string): string;
  /** The accent. Success marks, the focus and commands to run use it, nothing else. */
  mint(s: string): string;
  /** Amber, for warnings and validation messages. */
  warn(s: string): string;
  /** Red, for errors only. */
  err(s: string): string;
  rgb(rgb: readonly [number, number, number], s: string): string;
  /** A clickable OSC 8 link where the terminal supports it, else the text unchanged. */
  link(url: string, text: string): string;
}

const T = CLI_DEFAULTS.term;
// eslint-disable-next-line no-control-regex
const ESCAPES = /\u001b\[[0-9;?]*[A-Za-z]|\u001b\]8;[^\u0007\u001b]*(?:\u0007|\u001b\\)/g;
const TOKENS =
  // eslint-disable-next-line no-control-regex
  /(\u001b\[[0-9;?]*[A-Za-z]|\u001b\]8;[^\u0007\u001b]*(?:\u0007|\u001b\\))|([\s\S])/gu;

interface StyleOptions {
  readonly unicode?: boolean;
  readonly links?: boolean;
}

export function makeStyle(
  profile: Profile,
  ground: Ground = 'dark',
  options: StyleOptions = {},
): Style {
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
    g: glyphsFor(options.unicode !== false),
    dim: (s) => (on ? `\u001b[2m${s}\u001b[22m` : s),
    bold: (s) => (on ? `\u001b[1m${s}\u001b[22m` : s),
    inv: (s) => (on ? `\u001b[7m${s}\u001b[27m` : `[${s}]`),
    mint: colour(T.mint[ground], T.mint.i256[ground], T.mint.i16),
    warn: colour(T.warn[ground], T.warn.i256[ground], T.warn.i16),
    err: colour(T.error[ground], T.error.i256[ground], T.error.i16),
    rgb: (rgb, s) => colour(rgb, T.mint.i256[ground], T.mint.i16)(s),
    link: (url, text) =>
      options.links === true ? `${ANSI.link(url)}${text}${ANSI.link('')}` : text,
  };
}

/** The text without colour codes, cursor moves or link markers. */
export const strip = (s: string): string => s.replace(ESCAPES, '');
/** Visible length. Every glyph the CLI draws is one column wide. */
export const visibleLength = (s: string): number => Array.from(strip(s)).length;
export const pad = (s: string, n: number): string =>
  s + ' '.repeat(Math.max(0, n - visibleLength(s)));

/** Cuts a styled line to `cols` visible columns, ends it with an ellipsis and closes open styles. */
export function clip(s: string, cols: number, ellipsis = '…'): string {
  if (visibleLength(s) <= cols) return s;
  const keep = Math.max(0, cols - Array.from(ellipsis).length);
  let out = '';
  let seen = 0;
  for (const m of s.matchAll(TOKENS)) {
    if (m[1] !== undefined) {
      out += m[1];
      continue;
    }
    if (seen >= keep) break;
    out += m[2] ?? '';
    seen++;
  }
  return `${out}${ANSI.reset}${ellipsis}`;
}
