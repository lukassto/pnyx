// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '@pnyx/app';
import type { LogPort } from '@pnyx/app';
import { CLI_DEFAULTS } from '../config/defaults';
import { term } from '../messages/term';
import { ANSI } from './ansi';
import { clip } from './style';
import type { Style } from './style';
import { elapsed } from './text';

/** The timer and clock the live region runs on, so tests can step through it. */
interface LiveClock {
  now(): number;
  /** Calls `fn` every `ms` until the returned stop runs. The timer must not keep the process alive. */
  every(ms: number, fn: () => void): () => void;
}

export interface LiveIo {
  write(text: string): void;
  readonly clock: LiveClock;
  width(): number;
}

/** The progress of a command: the log port the services write to, plus the region at the bottom. */
export interface Activity extends LogPort {
  /** Writes lines above the live region, so they stay when it moves on. */
  print(lines: readonly string[]): void;
  /** The step is over: the spinner goes, the footer stays. */
  settle(): void;
  /** A line that stays under everything, such as the keys of the dev screen. Empty removes it. */
  footer(line: string): void;
  /** Erases the region and returns how long the command ran, in ms. */
  stop(): number;
}

const T = CLI_DEFAULTS.term;

interface Region {
  text: string;
  since: number;
  frame: number;
  foot: string;
  rows: number;
  stopTimer: (() => void) | undefined;
}

/**
 * The region at the bottom of the screen: a spinner line with the current step and the time it
 * has taken (`⠹ render slide 3 of 19  1.2s`), and an optional footer. The spinner shows only when a
 * step takes longer than the spinner delay, so a fast command prints nothing but its result.
 * Everything else prints above the region and stays. The region is redrawn by counting its own
 * rows, and every row is cut to the width first, so it can never wrap and leave copies behind.
 */
export function createLiveActivity(io: LiveIo, s: Style, quiet: boolean): Activity {
  const started = io.clock.now();
  const r: Region = { text: '', since: started, frame: 0, foot: '', rows: 0, stopTimer: undefined };
  const cut = (l: string): string => clip(l, Math.max(1, io.width() - 1), s.g.ellipsis);
  const spinnerRow = (): string[] => {
    if (r.text === '' || io.clock.now() - r.since < T.spinnerDelayMs) return [];
    const spin = s.mint(s.g.spinner[r.frame % s.g.spinner.length] ?? '');
    return [cut(`${spin} ${r.text}  ${s.dim(elapsed(io.clock.now() - r.since))}`)];
  };
  const eraseText = (): string =>
    r.rows === 0 ? '' : `${ANSI.up(r.rows - 1)}\r${ANSI.eraseBelow}`;
  const draw = (above = ''): void => {
    const rows = [...spinnerRow(), ...(r.foot === '' ? [] : [cut(r.foot)])];
    if (above === '' && rows.length === 0 && r.rows === 0) return;
    const hide = r.rows === 0 && rows.length > 0 ? ANSI.hideCursor : '';
    const show = rows.length === 0 && r.rows > 0 ? ANSI.showCursor : '';
    io.write(
      `${ANSI.syncStart}${hide}${eraseText()}${above}${rows.join('\n')}${show}${ANSI.syncEnd}`,
    );
    r.rows = rows.length;
  };
  const timer = (on: boolean): void => {
    if (on && r.stopTimer === undefined)
      r.stopTimer = io.clock.every(T.spinnerMs, () => {
        r.frame++;
        draw();
      });
    if (!on) {
      r.stopTimer?.();
      r.stopTimer = undefined;
    }
  };
  return {
    step(t) {
      if (quiet) return;
      if (r.text === '') r.since = io.clock.now();
      r.text = t;
      timer(true);
      draw();
    },
    warn(t) {
      this.print([`${s.warn(s.g.warn)} ${t}`]);
    },
    print(lines) {
      if (lines.length > 0) draw(lines.map((l) => `${l}\n`).join(''));
    },
    settle() {
      r.text = '';
      timer(false);
      draw();
    },
    footer(line) {
      r.foot = line;
      draw();
    },
    stop() {
      timer(false);
      r.text = '';
      r.foot = '';
      draw();
      return io.clock.now() - started;
    },
  };
}

/** The same port without a terminal: one plain line per step, as before any styling, and no timer. */
export function createPlainActivity(
  write: (text: string) => void,
  now: () => number,
  quiet: boolean,
  s: Style,
): Activity {
  const started = now();
  return {
    step(t) {
      if (!quiet) write(`${s.dim(APP_DEFAULTS.bin)} ${t}\n`);
    },
    warn(t) {
      write(`${s.warn(term('warningLabel'))} ${t}\n`);
    },
    print(lines) {
      write(lines.map((l) => `${l}\n`).join(''));
    },
    settle: () => undefined,
    footer: () => undefined,
    stop: () => now() - started,
  };
}
