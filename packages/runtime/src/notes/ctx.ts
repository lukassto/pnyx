// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import type { hintStore } from '../dom/prefs';
import type { Toaster } from '../dom/toast';
import type { Session } from '../logic/session-types';
import type { Settings } from '../logic/settings';
import type { TbData } from '../types';
import type { Layout } from './layout';

/** What every notes module needs, passed once instead of as long parameter lists. */
export interface Ctx {
  readonly env: Env;
  readonly data: TbData;
  readonly t: Translate;
  readonly session: Session;
  readonly toast: Toaster;
  readonly layout: Layout;
  readonly settings: Settings;
  readonly hints: ReturnType<typeof hintStore>;
}
