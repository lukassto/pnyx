// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { OwnerTrust } from '@pnyx/core';
import { APP_DEFAULTS } from '../config/defaults';
import type { Problem } from '../errors';
import type { TrustPort } from '../ports';

/**
 * The trust setting of one command, as the owner made it with the flag, the environment or the
 * config file. The deck cannot add to it, so a received deck never raises its own level.
 */
export function createTrust(
  owner: OwnerTrust | undefined,
  ignored: readonly { readonly level: string; readonly file: string }[] = [],
): TrustPort {
  const resolved = { owner, ignored: [...ignored] };
  return { resolve: () => resolved };
}

const RELAXED: readonly string[] = APP_DEFAULTS.freeModeWarnings;

/**
 * In free mode the lint findings about fit and density are warnings, so a free design is not
 * blocked by them. Everything else, such as contrast, safety and missing files, keeps its weight.
 */
export function relaxForFreeMode(findings: readonly Problem[], free: boolean): Problem[] {
  if (!free) return [...findings];
  return findings.map((p) =>
    p.severity === 'error' && RELAXED.includes(p.code) ? { ...p, severity: 'warning' } : p,
  );
}
