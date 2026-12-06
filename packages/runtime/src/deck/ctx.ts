// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../dom/data';
import type { Env } from '../dom/env';
import type { PageOverlay } from '../dom/ink';
import type { PageSession } from '../logic/session-types';
import type { Settings } from '../logic/settings';
import type { TbData } from '../types';
import type { Chrome } from './chrome';
import type { Slides } from './slides';

/** What the parts of a presented deck share, passed once instead of as long parameter lists. */
export interface DeckCtx {
  readonly env: Env;
  readonly data: TbData;
  readonly t: Translate;
  readonly session: PageSession;
  readonly settings: Settings;
  readonly slides: Slides;
  readonly chrome: Chrome;
  readonly overlay: PageOverlay;
}
