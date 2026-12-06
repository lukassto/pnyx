// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ground, Profile } from '../term/style';

type Env = (name: string) => string | undefined;

const set = (v: string | undefined): v is string => v !== undefined && v !== '';
/** FORCE_COLOR and CLICOLOR_FORCE turn colour on when set to anything but empty or 0. */
const forced = (v: string | undefined): boolean => set(v) && v !== '0';
const LIGHT_BACKGROUND = /;(7|15)$/;
const TRUE_COLOR = /^(truecolor|24bit)$/i;
const TERM_DUMB = 'dumb';

/** How many colours to use. NO_COLOR and TERM=dumb win over a forced colour, a missing terminal does not. */
export function detectProfile(env: Env, stdoutTTY: boolean): Profile {
  if (set(env('NO_COLOR')) || env('TERM') === TERM_DUMB) return 'mono';
  if (!stdoutTTY && !forced(env('FORCE_COLOR')) && !forced(env('CLICOLOR_FORCE'))) return 'mono';
  if (TRUE_COLOR.test(env('COLORTERM') ?? '')) return 'truecolor';
  return (env('TERM') ?? '').includes('256') ? '256' : '16';
}

/** Light or dark ground, from COLORFGBG only. No terminal query is sent. */
export const detectGround = (env: Env): Ground =>
  LIGHT_BACKGROUND.test(env('COLORFGBG') ?? '') ? 'light' : 'dark';
