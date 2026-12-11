// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { warningIssue } from '@pnyx/core';
import type { Issue } from '@pnyx/core';
import { backgroundCss } from '../css/backgrounds';
import { designCss } from '../css/design';
import { KNOWN_PRESETS, presetCss } from '../css/presets';
import type { Assembled } from '../extend/assemble';
import type { Html } from '../html/safe';

const usedPresets = (sections: readonly Html[]): Set<string> =>
  new Set([...sections.join('').matchAll(/ data-anim="([a-z0-9-]+)"/g)].map((m) => m[1] ?? ''));

/** Stylesheet parts that depend on what the deck uses: presets, backgrounds and author CSS. */
export function extraCss(
  sections: readonly Html[],
  backgrounds: ReadonlySet<string>,
  author: string,
): string {
  return [presetCss(usedPresets(sections)), backgroundCss(backgrounds), designCss(sections), author]
    .filter((part) => part !== '')
    .join('\n');
}

/** A `data-anim` name that no preset or theme defines would never animate. */
export function unknownPresets(sections: readonly Html[], ext: Assembled): Issue[] {
  const defined = new Set([
    ...KNOWN_PRESETS,
    ...[...ext.css.matchAll(/pnx-a-([a-z0-9-]+)/g)].map((m) => m[1] ?? ''),
  ]);
  return [...usedPresets(sections)]
    .filter((name) => !defined.has(name))
    .sort()
    .map((name) => warningIssue('E_RENDER_ANIM_UNKNOWN', { name }));
}
