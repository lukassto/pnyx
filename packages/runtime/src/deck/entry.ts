// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { realEnv } from '../dom/env';
import { bootDeck } from './main';

const handle = bootDeck(realEnv(window));
if (handle)
  (window as unknown as { pnyx?: unknown }).pnyx = { onSlideActivate: handle.onSlideActivate };
