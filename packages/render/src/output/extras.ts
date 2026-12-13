// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { warningIssue } from '@pnyx/core';
import type { Issue } from '@pnyx/core';
import { backgroundCss } from '../css/backgrounds';
import { designCss } from '../css/design';
import { KNOWN_PRESETS, presetCss } from '../css/presets';
import type { Html } from '../html/safe';

const usedPresets = (sections: readonly Html[]): Set<string> =>
  new Set([...sections.join('').matchAll(/ data-anim="([a-z0-9-]+)"/g)].map((m) => m[1] ?? ''));

/**
 * Stylesheet parts that depend on what the deck uses: presets, backgrounds, the rules single
 * slides added (scenes), and author CSS last.
 */
export function extraCss(
  sections: readonly Html[],
  backgrounds: ReadonlySet<string>,
  author: string,
  slides: readonly string[] = [],
): string {
  return [
    presetCss(usedPresets(sections)),
    backgroundCss(backgrounds),
    designCss(sections),
    ...slides,
    author,
  ]
    .filter((part) => part !== '')
    .join('\n');
}

/** Names a stylesheet defines as presets: `pnx-a-<name>` classes of themes, `data-anim` rules and renamed keyframes. */
function definedPresets(css: string): Set<string> {
  const names = new Set<string>(KNOWN_PRESETS);
  const patterns = [
    /pnx-a-([a-z0-9-]+)/g,
    /\[data-anim\s*[~|^$*]?=\s*["']?([a-z0-9-]+)/g,
    /@keyframes\s+pnx-k-(?:theme|deck)-([a-z0-9-]+)/g,
  ];
  for (const pattern of patterns) for (const m of css.matchAll(pattern)) names.add(m[1] ?? '');
  return names;
}

/**
 * A `data-anim` name that no preset, theme, layout or `custom.css` defines would never animate.
 * A rule on `[data-anim="name"]` or keyframes with that name count as a definition.
 */
export function unknownPresets(sections: readonly Html[], css: string): Issue[] {
  const defined = definedPresets(css);
  return [...usedPresets(sections)]
    .filter((name) => !defined.has(name))
    .sort()
    .map((name) => warningIssue('E_RENDER_ANIM_UNKNOWN', { name }));
}
