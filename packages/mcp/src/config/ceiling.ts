// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { MCP_DEFAULTS } from './defaults';
import type { TrustCeiling } from './defaults';

const LEVELS: readonly string[] = ['strict', 'extended', 'custom'];

/** The trust ceiling from the environment value. Anything else is the default, which is `strict`. */
export function trustCeiling(value: string | undefined): TrustCeiling {
  return value !== undefined && LEVELS.includes(value)
    ? (value as TrustCeiling)
    : MCP_DEFAULTS.trustCeiling;
}
