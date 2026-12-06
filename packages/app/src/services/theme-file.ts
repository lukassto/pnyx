// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Theme } from '@pnyx/core';
import type { Res } from '../errors';
import type { ServiceDeps } from '../ports';
import { readDesign } from './design-file';

/** Reads and validates a theme file. */
export const readThemeFile = (fs: ServiceDeps['fs'], file: string): Promise<Res<Theme>> =>
  readDesign(fs, file, 'theme');
