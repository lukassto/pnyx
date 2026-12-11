// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { OwnerTrust } from '@pnyx/core';

/**
 * Reads the trust setting of the owner of the machine: `--trust`, PNYX_TRUST or `trust.default` in
 * `pnyx.config.yaml`. It is the ceiling and the default of every deck. A deck never sets it, and a
 * project config file may name `strict` or `extended` only.
 */
export interface TrustPort {
  resolve(): {
    /** The setting and where it came from, or undefined when the owner set none. */
    readonly owner: OwnerTrust | undefined;
    /** A level of a project config file that was left out, with the file. */
    readonly ignored: readonly { readonly level: string; readonly file: string }[];
  };
}
