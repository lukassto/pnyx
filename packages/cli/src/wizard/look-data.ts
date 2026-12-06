// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { BUILTIN_THEMES } from '@pnyx/render';
import type { BuiltinThemeName } from '@pnyx/render';
import type { WizardKey } from '../messages/wizard';

/** Colours of the 3-line preview: the colours of the built-in theme. */
export interface ThemeLook {
  readonly name: string;
  readonly label: WizardKey;
  readonly desc: WizardKey;
  readonly bg: string;
  readonly surface: string;
  readonly ink: string;
  readonly muted: string;
  readonly accent: string;
}

const look = (name: BuiltinThemeName, label: WizardKey, desc: WizardKey): ThemeLook => {
  const { bg, surface, ink, muted, accent } = BUILTIN_THEMES[name].colors;
  return { name, label, desc, bg, surface, ink, muted, accent };
};

/** The built-in themes in the order the list shows them. A test checks the names against core. */
export const THEME_LOOKS: readonly ThemeLook[] = [
  look('cyan-mint', 'themeCyanMint', 'descCyanMint'),
  look('clean-light', 'themeCleanLight', 'descCleanLight'),
  look('warm-editorial', 'themeWarmEditorial', 'descWarmEditorial'),
  look('bold-gradient', 'themeBoldGradient', 'descBoldGradient'),
  look('mono-terminal', 'themeMonoTerminal', 'descMonoTerminal'),
  look('mono-bw', 'themeMonoBw', 'descMonoBw'),
];
