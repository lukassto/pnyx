// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { realEnv } from '../dom/env';
import { bootNotes } from './main';

bootNotes(realEnv(window));
