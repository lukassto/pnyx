// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { motionOff } from '../../logic/settings';

/** The product's `motion` setting: `on` reduces motion, `off` animates, `auto` follows the system. */
export type MotionSetting = 'auto' | 'on' | 'off';

/** Whether the speaker page animates, read from the product setting through `motionOff`. */
export const animates = (motion: MotionSetting, systemReduced: boolean): boolean =>
  !motionOff(motion, systemReduced, false);

/** The product value that makes the page animate (`animate`) or reduce motion. */
export const motionFor = (animate: boolean): MotionSetting => (animate ? 'off' : 'on');

/** The parts of the page that decide whether it animates. */
export interface MotionHost {
  readonly settings: { readonly get: (id: 'motion') => MotionSetting };
  readonly env: {
    readonly win: { readonly matchMedia: (q: string) => { readonly matches: boolean } };
  };
}

/** Whether the page animates now: the setting, or the system choice while it is automatic. */
export const animatesNow = (h: MotionHost): boolean =>
  animates(
    h.settings.get('motion'),
    h.env.win.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
