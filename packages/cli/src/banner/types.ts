// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ground, Profile } from '../term/style';

/** What to print and how, decided once by `decideBanner`. */
export interface BannerPlan {
  readonly show: boolean;
  /** The 700 ms reveal. Only on the first run on a machine, on a capable terminal. */
  readonly animate: boolean;
  readonly profile: Profile;
  readonly ground: Ground;
  /** The 8x5 mark with the short tagline, for narrow terminals. */
  readonly compact: boolean;
  /** Why the banner is shown or skipped, for tests and `--verbose`. */
  readonly reason: string;
}
