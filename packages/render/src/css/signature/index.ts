// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { BOLD_GRADIENT_CSS } from './bold-gradient';
import { CLEAN_LIGHT_CSS } from './clean-light';
import { CYAN_MINT_CSS } from './cyan-mint';
import { MONO_BW_CSS } from './mono-bw';
import { MONO_TERMINAL_CSS } from './mono-terminal';
import { WARM_EDITORIAL_CSS } from './warm-editorial';

const SIGNATURES: Readonly<Record<string, string>> = {
  'cyan-mint': CYAN_MINT_CSS,
  'clean-light': CLEAN_LIGHT_CSS,
  'warm-editorial': WARM_EDITORIAL_CSS,
  'mono-terminal': MONO_TERMINAL_CSS,
  'bold-gradient': BOLD_GRADIENT_CSS,
  'mono-bw': MONO_BW_CSS,
};

/** Signatures that move. A stopped slide shows them at rest: `?static` is handled by the runtime, this covers the system setting. */
const REDUCED_MOTION = `@media (prefers-reduced-motion:reduce){
[data-theme="bold-gradient"] .pnx-slide::before,[data-theme="cyan-mint"] .pnx-slide::before,[data-theme="mono-terminal"] .pnx-hero::after{animation:none!important}
}`;

/** The signature element CSS of a built-in theme. Custom themes have none. */
export const signatureCss = (name: string): string =>
  Object.hasOwn(SIGNATURES, name) ? `${SIGNATURES[name]}\n${REDUCED_MOTION}` : '';
