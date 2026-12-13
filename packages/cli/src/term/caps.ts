// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { TerminalInfo } from '@pnyx/app';
import type { Ground, Profile } from './style';

type Env = (name: string) => string | undefined;

/** What one output stream can show. */
interface StreamCaps {
  readonly tty: boolean;
  readonly profile: Profile;
}

/** What the terminal of this run can do, decided once per run from the flags, the environment and the streams. */
export interface TermCaps {
  readonly out: StreamCaps;
  readonly err: StreamCaps;
  /** Unicode glyphs, or the ASCII stand-ins. */
  readonly unicode: boolean;
  /** Spinners, the banner reveal and lines that update in place. Off without a terminal, in CI and with `--no-animation`. */
  readonly animate: boolean;
  /** OSC 8 links in a terminal known to show them. */
  readonly links: boolean;
  /** Keys can be read: stdin and stderr are a terminal, outside CI. */
  readonly keys: boolean;
  readonly columns: number;
  readonly rows: number;
  readonly ground: Ground;
}

export interface CapsInput {
  readonly env: Env;
  readonly platform: string;
  readonly terminal: TerminalInfo;
  /** `--color` is true, `--no-color` false, absent undefined. */
  readonly color: boolean | undefined;
  readonly ascii: boolean;
  readonly noAnimation: boolean;
}

const TRUE = new Set(['1', 'true', 'yes', 'on']);
const FALSE = new Set(['0', 'false', 'no', 'off']);
const set = (v: string | undefined): v is string => v !== undefined && v !== '';
/** FORCE_COLOR and CLICOLOR_FORCE turn colour on when set to anything but empty or 0. */
const forced = (v: string | undefined): boolean => set(v) && v !== '0';
const LIGHT_BACKGROUND = /;(7|15)$/;
const TRUE_COLOR = /^(truecolor|24bit)$/i;
const UTF8 = /utf-?8/i;
const TERM_DUMB = 'dumb';
/** Terminals that show OSC 8 links. Others would print nothing wrong, but some old ones print the bytes. */
const LINK_PROGRAMS = new Set(['iTerm.app', 'WezTerm', 'vscode', 'ghostty', 'Hyper', 'Tabby']);
const LINK_TERMS = /^(xterm-kitty|xterm-ghostty|foot|wezterm|alacritty)/;
/** Windows terminals that draw Unicode, after the rules of the is-unicode-supported package. */
const WINDOWS_UNICODE_TERMS = new Set(['xterm-256color', 'alacritty', 'rxvt-unicode']);

const ci = (env: Env): boolean => set(env('CI')) && env('CI') !== '0' && env('CI') !== 'false';

/** How many colours to use. NO_COLOR and TERM=dumb win over a forced colour, a missing terminal does not. */
export function detectProfile(env: Env, tty: boolean, flag?: boolean): Profile {
  if (flag === false) return 'mono';
  if (flag !== true) {
    if (set(env('NO_COLOR')) || env('TERM') === TERM_DUMB) return 'mono';
    if (!tty && !forced(env('FORCE_COLOR')) && !forced(env('CLICOLOR_FORCE'))) return 'mono';
  }
  const level = env('FORCE_COLOR');
  if (level === '3' || TRUE_COLOR.test(env('COLORTERM') ?? '')) return 'truecolor';
  if (level === '2' || (env('TERM') ?? '').includes('256')) return '256';
  return '16';
}

/** Light or dark ground, from COLORFGBG only. No terminal query is sent. */
export const detectGround = (env: Env): Ground =>
  LIGHT_BACKGROUND.test(env('COLORFGBG') ?? '') ? 'light' : 'dark';

/** Unicode unless asked for ASCII, on the Linux console, in a non-UTF-8 locale or in a classic Windows console. */
export function detectUnicode(env: Env, platform: string, ascii: boolean): boolean {
  if (ascii || TRUE.has(env('PNYX_ASCII') ?? '')) return false;
  if (env('TERM') === 'linux') return false;
  if (platform === 'win32')
    return (
      set(env('WT_SESSION')) ||
      set(env('TERMINUS_SUBLIME')) ||
      env('TERM_PROGRAM') === 'vscode' ||
      env('TERMINAL_EMULATOR') === 'JetBrains-JediTerm' ||
      WINDOWS_UNICODE_TERMS.has(env('TERM') ?? '')
    );
  const locale = [env('LC_ALL'), env('LC_CTYPE'), env('LANG')].find(set);
  return locale === undefined || UTF8.test(locale);
}

/** OSC 8 links: FORCE_HYPERLINK decides when set, else a terminal from the known list. */
export function detectLinks(env: Env, tty: boolean): boolean {
  const force = env('FORCE_HYPERLINK');
  if (set(force)) return force !== '0';
  if (!tty || ci(env) || env('TERM') === TERM_DUMB) return false;
  const vte = Number(env('VTE_VERSION') ?? '0');
  return (
    LINK_PROGRAMS.has(env('TERM_PROGRAM') ?? '') ||
    set(env('WT_SESSION')) ||
    set(env('KITTY_WINDOW_ID')) ||
    vte >= 5000 ||
    LINK_TERMS.test(env('TERM') ?? '')
  );
}

export function detectCaps(i: CapsInput): TermCaps {
  const { env, terminal: t } = i;
  const animationOff = i.noAnimation || FALSE.has(env('PNYX_ANIMATION') ?? '');
  const plain = ci(env) || env('TERM') === TERM_DUMB;
  return {
    out: { tty: t.stdoutTTY, profile: detectProfile(env, t.stdoutTTY, i.color) },
    err: { tty: t.stderrTTY, profile: detectProfile(env, t.stderrTTY, i.color) },
    unicode: detectUnicode(env, i.platform, i.ascii),
    animate: t.stderrTTY && !plain && !animationOff,
    links: detectLinks(env, t.stdoutTTY || t.stderrTTY),
    keys: t.stdinTTY && t.stderrTTY && !plain,
    columns: t.columns,
    rows: t.rows,
    ground: detectGround(env),
  };
}

/** The caps of a run without a terminal: no colour, no animation, nothing that moves the cursor. */
export const PLAIN_CAPS: TermCaps = {
  out: { tty: false, profile: 'mono' },
  err: { tty: false, profile: 'mono' },
  unicode: true,
  animate: false,
  links: false,
  keys: false,
  columns: 80,
  rows: 24,
  ground: 'dark',
};
