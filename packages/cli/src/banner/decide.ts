// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { CLI_DEFAULTS } from '../config/defaults';
import type { TerminalInfo } from '@pnyx/app';
import { detectGround, detectProfile } from './profile';
import { fullWidth } from './render';
import type { BannerPlan } from './types';

const B = CLI_DEFAULTS.banner;

export interface BannerInput {
  readonly env: (name: string) => string | undefined;
  readonly terminal: TerminalInfo;
  readonly flags: { readonly json: boolean; readonly quiet: boolean; readonly noBanner: boolean };
  readonly agentSession: boolean;
  /** True when this machine has not yet seen the animated banner. */
  readonly firstRun: boolean;
}

/** Why a banner is skipped. Plain identifiers: they are never shown to the person. */
const BANNER_REASONS = {
  shown: 'terminal',
  json: 'json',
  quiet: 'quiet',
  noBanner: 'no-banner',
  envOff: 'PNYX_BANNER',
  agent: 'agent-session',
  ci: 'ci',
  dumb: 'dumb-terminal',
  notTty: 'not-a-terminal',
} as const;

const on = (v: string | undefined): boolean => v !== undefined && v !== '' && v !== '0';
const off = (v: string | undefined): boolean =>
  v !== undefined && ['0', 'false', 'no', 'off'].includes(v);

function skipReason(i: BannerInput): string | undefined {
  const R = BANNER_REASONS;
  if (i.flags.json) return R.json;
  if (i.flags.quiet) return R.quiet;
  if (i.flags.noBanner) return R.noBanner;
  if (off(i.env('PNYX_BANNER'))) return R.envOff;
  if (i.agentSession) return R.agent;
  if (on(i.env('CI'))) return R.ci;
  if (i.env('TERM') === 'dumb') return R.dumb;
  if (!i.terminal.stdoutTTY) return R.notTty;
  return undefined;
}

/**
 * NO_COLOR does not skip the banner, it only removes the colour (and with it the animation).
 * The animation plays on the first run on a machine and on a roomy colour terminal only.
 */
export function decideBanner(input: BannerInput): BannerPlan {
  const profile = detectProfile(input.env, input.terminal.stdoutTTY);
  // The tagline makes the full banner a little wider than the compact limit, so it must fit as well.
  const compact =
    input.terminal.columns < Math.max(CLI_DEFAULTS.term.compactColumns, fullWidth() + 1);
  const base = { profile, ground: detectGround(input.env), compact };
  const skip = skipReason(input);
  if (skip !== undefined) return { ...base, show: false, animate: false, reason: skip };
  const animate =
    input.firstRun &&
    profile !== 'mono' &&
    !compact &&
    input.terminal.rows >= B.minRowsForAnimation;
  return { ...base, show: true, animate, reason: BANNER_REASONS.shown };
}
