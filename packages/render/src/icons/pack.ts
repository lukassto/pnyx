// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { sanitizeHtml, warningIssue } from '@pnyx/core';
import type { Issue } from '@pnyx/core';
import { staticHtml } from '../html/safe';
import type { Html } from '../html/safe';

const NAME = /^[a-z0-9][a-z0-9-]{0,47}$/;

/** Icons read from SVG files, with what was skipped. */
export interface IconPack {
  readonly icons: Readonly<Record<string, Html>>;
  readonly issues: readonly Issue[];
}

/**
 * Turns local `icons/<name>.svg` files into a pack. Each file goes through the HTML sanitizer, so
 * scripts, event handlers and external references are removed, and it must be a single `<svg>`.
 * The renderer adds its own class, because authors cannot use the reserved `pnx-` names.
 */
export function iconPackFromSvg(files: Readonly<Record<string, string>>): IconPack {
  const icons: Record<string, Html> = {};
  const issues: Issue[] = [];
  for (const [name, source] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    if (!NAME.test(name)) {
      issues.push(
        warningIssue('E_TRUST_FILE_IGNORED', {
          file: `icons/${name}.svg`,
          level: 'any',
          needed: 'a name like "my-icon"',
        }),
      );
      continue;
    }
    const clean = sanitizeHtml(source);
    for (const problem of clean.problems)
      issues.push(warningIssue(problem.code, problem.params, { path: `icons/${name}.svg` }));
    const svg = clean.html.trim();
    if (!svg.startsWith('<svg') || !svg.endsWith('</svg>')) {
      issues.push(
        warningIssue('E_TRUST_FILE_IGNORED', {
          file: `icons/${name}.svg`,
          level: 'any',
          needed: 'one <svg> element',
        }),
      );
      continue;
    }
    icons[name] = staticHtml(svg.replace('<svg', '<svg class="pnx-ico" aria-hidden="true"'));
  }
  return { icons, issues };
}
