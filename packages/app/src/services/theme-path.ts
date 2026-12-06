// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { APP_DEFAULTS } from '../config/defaults';
import { join } from '../paths';
import type { FsPort } from '../ports';

const F = APP_DEFAULTS.files;

/** True when the text names a theme file by its extension. */
export const hasThemeExtension = (spec: string): boolean => spec.endsWith('.pnyx');

/**
 * Finds a theme file for what a person typed, relative to `base`. The order is: the file
 * itself, then `<name>.pnyx`, then the folder `<name>/theme.pnyx`.
 * Returns the path as the deck writes it, relative to `base`.
 */
export async function resolveThemeFile(
  fs: Pick<FsPort, 'exists'>,
  base: string,
  spec: string,
): Promise<string | undefined> {
  const candidates = hasThemeExtension(spec) ? [spec] : [`${spec}.pnyx`, join(spec, F.theme)];
  for (const candidate of candidates) if (await fs.exists(join(base, candidate))) return candidate;
  return undefined;
}
