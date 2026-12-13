// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Ground, Profile } from '../term/style';

/** `full` is the three-row banner, `header` one line for a later command of the same session. */
type BannerKind = 'full' | 'header' | 'none';

/** What to print and how, decided once by `decideBanner`. */
export interface BannerPlan {
  readonly kind: BannerKind;
  /** The short reveal. Only for the first banner of a terminal session, on a capable terminal. */
  readonly animate: boolean;
  readonly profile: Profile;
  readonly ground: Ground;
  readonly unicode: boolean;
  /** Columns the banner may use. Every row is cut to this, so no row can wrap. */
  readonly columns: number;
  /** Why the banner is shown or skipped, for tests and `--verbose`. */
  readonly reason: string;
}

/** The last banner: a hash of the terminal session id and the time it was shown. */
export interface SessionRecord {
  readonly key: string;
  readonly at: number;
}
