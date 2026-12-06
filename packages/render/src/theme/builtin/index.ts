// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import { BOLD_GRADIENT } from './bold-gradient';
import { CLEAN_LIGHT } from './clean-light';
import { CYAN_MINT } from './cyan-mint';
import { MONO_BW } from './mono-bw';
import { MONO_TERMINAL } from './mono-terminal';
import { WARM_EDITORIAL } from './warm-editorial';

/** The six built-in themes as data. They are validated by core's theme schema in the tests. */
export const BUILTIN_THEMES = {
  'cyan-mint': CYAN_MINT,
  'clean-light': CLEAN_LIGHT,
  'warm-editorial': WARM_EDITORIAL,
  'mono-terminal': MONO_TERMINAL,
  'bold-gradient': BOLD_GRADIENT,
  'mono-bw': MONO_BW,
} as const satisfies Record<string, Theme>;

export type BuiltinThemeName = keyof typeof BUILTIN_THEMES;
