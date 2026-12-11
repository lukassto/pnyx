// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { MessageEntry } from './catalog';
import type { OpenCode } from './codes';

/** Messages of free mode and the `scene` slide type. Texts use `{name}` placeholders. */
export const OPEN_MESSAGES: Record<OpenCode, MessageEntry> = {
  E_TRUST_FREE_MODE: {
    message:
      'Free mode: this deck builds at the trust level "{level}", set by {source}. Fit, density and word limits are warnings.',
    fix: 'No action needed. Remove the setting to build at the level the deck declares.',
  },
  E_TRUST_CAPPED: {
    message:
      'The deck asks for the trust level "{asked}", the owner allows up to "{ceiling}" ({source}). It builds at "{ceiling}".',
    fix: 'Ask the person who owns the machine to raise the setting, or lower "trust" in the frontmatter.',
  },
  E_TRUST_CONFIG_IGNORED: {
    message:
      'The trust level "{level}" in {file} was ignored. A project file can set strict or extended only.',
    fix: 'Pass it as --trust {level}, or set PNYX_TRUST.',
  },
};
