// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { TerminalInfo } from '@pnyx/app';
import { createBannerGate } from '../banner/gate';
import type { BannerGate } from '../banner/gate';
import { CLI_DEFAULTS } from '../config/defaults';
import type { Paint } from './blocks';
import { detectCaps, PLAIN_CAPS } from './caps';
import type { TermCaps } from './caps';
import { createLiveActivity, createPlainActivity } from './live';
import type { Activity } from './live';
import { makeStyle } from './style';

/** The terminal side of the process, for the renderer. Absent in tests that only read plain output. */
export interface HostTty {
  terminal(): TerminalInfo;
  readonly platform: string;
  /** Calls `fn` every `ms` until the returned stop runs, without keeping the process alive. */
  every(ms: number, fn: () => void): () => void;
  sleep(ms: number): Promise<void>;
  /** Raises the same interrupt as Ctrl+C, for the q key of the dev screen. */
  quit(): void;
}

/** What the renderer needs from the host. */
export interface TermHost {
  readonly version: string;
  readonly signal: AbortSignal;
  readonly tty?: HostTty | undefined;
  env(name: string): string | undefined;
  stdout(text: string): void;
  stderr(text: string): void;
  now(): number;
}

/** The flags of the command line that change how output looks. */
export interface LookFlags {
  readonly json: boolean;
  readonly quiet: boolean;
  /** `--color` true, `--no-color` false, else undefined. */
  readonly color: boolean | undefined;
  readonly ascii: boolean;
  readonly noAnimation: boolean;
  readonly noBanner: boolean;
}

/** The renderer of one run: what the terminal can do, a style per stream, the log port and the banner. */
export interface Term {
  readonly caps: TermCaps;
  /** Style and width for stdout and for stderr. */
  readonly out: Paint;
  readonly err: Paint;
  readonly banner: BannerGate;
  /** The log port of this run: a live region on a terminal, plain lines otherwise. */
  readonly activity: Activity;
  readonly host: TermHost;
}

const paint = (caps: TermCaps, stream: 'out' | 'err'): Paint => ({
  s: makeStyle(caps[stream].profile, caps.ground, {
    unicode: caps.unicode,
    links: caps.links && caps[stream].tty,
  }),
  width: Math.min(caps.columns, CLI_DEFAULTS.term.maxCols),
});

/** Decides the caps once and builds everything that draws from them. */
export function createTerm(host: TermHost, flags: LookFlags, agentSession: boolean): Term {
  const env = (n: string): string | undefined => host.env(n);
  const tty = host.tty;
  const caps =
    tty === undefined
      ? PLAIN_CAPS
      : detectCaps({
          env,
          platform: tty.platform,
          terminal: tty.terminal(),
          color: flags.color,
          ascii: flags.ascii,
          noAnimation: flags.noAnimation,
        });
  const out = paint(caps, 'out');
  const err = paint(caps, 'err');
  const live = tty !== undefined && caps.animate;
  const activity = live
    ? createLiveActivity(
        {
          write: (t) => {
            host.stderr(t);
          },
          clock: { now: () => host.now(), every: (ms, fn) => tty.every(ms, fn) },
          width: () => tty.terminal().columns,
        },
        err.s,
        flags.quiet,
      )
    : createPlainActivity(
        (t) => {
          host.stderr(t);
        },
        () => host.now(),
        flags.quiet,
        err.s,
      );
  const banner = createBannerGate({
    env,
    caps,
    flags: { json: flags.json, quiet: flags.quiet, noBanner: flags.noBanner },
    agentSession,
    io: {
      write: (t) => {
        host.stdout(t);
      },
      sleep: (ms) => tty?.sleep(ms) ?? Promise.resolve(),
    },
    now: () => host.now(),
    version: host.version,
    signal: host.signal,
  });
  return { caps, out, err, banner, activity, host };
}
