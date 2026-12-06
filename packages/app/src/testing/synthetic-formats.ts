// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { FORMATS } from '../services/formats';
import type { FormatDef } from '../services/formats';

/**
 * Nothing of pnyx is released with an old format yet, so there is no real file to upgrade. This
 * stands in for one: the `*.pnyx` batch format on version 2, with one step that renames `minutes`
 * to `duration`. Pass the result as `deps.formats` to test the upgrade machinery.
 */
export function syntheticFormats(formats: readonly FormatDef[] = FORMATS): readonly FormatDef[] {
  return formats.map((f) =>
    f.id === 'file'
      ? {
          ...f,
          current: 2,
          steps: {
            1: ({ minutes, ...rest }: Record<string, unknown>) => ({ ...rest, duration: minutes }),
          },
        }
      : f,
  );
}
