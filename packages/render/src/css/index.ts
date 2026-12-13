// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { LayoutRegistry } from '../layouts/registry';
import { compileThemeCss } from '../theme/compile';
import type { ResolvedTheme } from '../types';
import { animationCss } from './animations';
import type { AnimationPreset } from './animations';
import { BASE_CSS } from './base';
import { fillCss, STAGE_UNITS_CSS } from './fill';
import { printCss } from './print';
import { COMMAND_CSS } from '../layouts/command';
import type { AspectName, Stage } from '../output/stage';
import { fitCss } from '../layouts/fit';
import { signatureCss } from './signature/index';
import { liftCss, tokenCss } from './tokens';

/** How the deck CSS is assembled. */
export interface DeckCssOptions {
  readonly fonts: 'inline' | 'files';
  readonly aspect: AspectName;
  /** The stage size, the page size of print and PDF. */
  readonly stage: Stage;
  readonly layouts: LayoutRegistry;
  readonly animations?: Readonly<Record<string, AnimationPreset>>;
  /** CSS of presets, backgrounds and author files, placed after the signature rules. */
  readonly extra?: string;
}

/** Strips indentation and blank lines. The CSS is generated, so nothing else needs minifying. */
const tidy = (css: string): string =>
  css
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
    .join('\n');

/** Theme tokens, fonts, base styles, the CSS of every layout, the signature and print rules. */
export function buildDeckCss(theme: ResolvedTheme, options: DeckCssOptions): string {
  return tidy(
    [
      compileThemeCss(theme, { fonts: options.fonts }),
      tokenCss(),
      BASE_CSS,
      COMMAND_CSS,
      STAGE_UNITS_CSS,
      options.aspect === 'fill' ? fillCss() : liftCss(options.aspect),
      fitCss(),
      ...options.layouts.list().map((layout) => layout.css),
      signatureCss(theme.name),
      animationCss(options.animations),
      options.extra ?? '',
      printCss(options.stage),
    ].join('\n'),
  );
}
