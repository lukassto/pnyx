// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';

/** The modifier of the palette key as the keyboard prints it: the command sign on Apple systems, else Ctrl. */
export function modKey(env: Env): string {
  const nav = env.win.navigator as Navigator | undefined;
  const platform = `${nav?.platform ?? ''} ${nav?.userAgent ?? ''}`;
  return /Mac|iPhone|iPad/.test(platform) ? '⌘' : 'Ctrl ';
}
