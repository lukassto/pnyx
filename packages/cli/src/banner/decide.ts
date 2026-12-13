// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import type { TermCaps } from '../term/caps';
import type { BannerPlan, SessionRecord } from './types';

const B = CLI_DEFAULTS.banner;

export interface BannerInput {
  readonly env: (name: string) => string | undefined;
  readonly caps: TermCaps;
  readonly flags: { readonly json: boolean; readonly quiet: boolean; readonly noBanner: boolean };
  readonly agentSession: boolean;
  /** True when this run has printed its banner already. */
  readonly shownInRun: boolean;
  /** The last banner on this machine, and the session and time of this one. */
  readonly last: SessionRecord | undefined;
  readonly session: string;
  readonly now: number;
}

/** Why a banner is skipped or shortened. Plain identifiers: they are never shown to the person. */
const REASONS = {
  shown: 'terminal',
  session: 'same-session',
  once: 'once-per-run',
  json: 'json',
  quiet: 'quiet',
  noBanner: 'no-banner',
  envOff: 'PNYX_BANNER',
  agent: 'agent-session',
  ci: 'ci',
  dumb: 'dumb-terminal',
  notTty: 'not-a-terminal',
} as const;

const on = (v: string | undefined): boolean =>
  v !== undefined && v !== '' && v !== '0' && v !== 'false';
const off = (v: string | undefined): boolean =>
  v !== undefined && ['0', 'false', 'no', 'off', 'never'].includes(v);

function skipReason(i: BannerInput): string | undefined {
  const R = REASONS;
  if (i.shownInRun) return R.once;
  if (i.flags.json) return R.json;
  if (i.flags.quiet) return R.quiet;
  if (i.flags.noBanner) return R.noBanner;
  if (off(i.env('PNYX_BANNER'))) return R.envOff;
  if (i.agentSession) return R.agent;
  if (on(i.env('CI'))) return R.ci;
  if (i.env('TERM') === 'dumb') return R.dumb;
  if (!i.caps.out.tty) return R.notTty;
  return undefined;
}

/** Whether the last banner belongs to the same terminal session: the same tab, and not idle for long. */
function sameSession(i: BannerInput): boolean {
  const last = i.last;
  if (last === undefined) return false;
  return last.key === i.session && i.now - last.at < B.sessionIdleMs;
}

/**
 * The one rule for the banner. A run prints it at most once. The first command of a terminal
 * session gets the full three rows, later ones one header line, and `PNYX_BANNER=always` the full
 * banner every time. Nothing prints for JSON, quiet runs, agents, CI, a dumb terminal or a pipe.
 * NO_COLOR keeps the banner but drops its colour and with it the reveal.
 */
export function decideBanner(input: BannerInput): BannerPlan {
  const { caps } = input;
  const base = {
    profile: caps.out.profile,
    ground: caps.ground,
    unicode: caps.unicode,
    columns: Math.max(1, caps.columns - 1),
  };
  const skip = skipReason(input);
  if (skip !== undefined) return { ...base, kind: 'none', animate: false, reason: skip };
  const always = input.env('PNYX_BANNER') === 'always';
  if (!always && sameSession(input))
    return { ...base, kind: 'header', animate: false, reason: REASONS.session };
  const animate = caps.animate && caps.out.profile !== 'mono' && caps.unicode;
  return { ...base, kind: 'full', animate, reason: REASONS.shown };
}
