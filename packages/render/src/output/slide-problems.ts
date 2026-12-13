// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { errorIssue, trustRank, warningIssue } from '@pnyx/core';
import type { Issue, Look, Slide, TrustLevel } from '@pnyx/core';
import type { IconRegistry } from '../icons/registry';
import { similarNames } from '../icons/suggest';
import type { Layout, LayoutRegistry } from '../layouts/registry';

/** The layout key a slide resolves through: custom slides name theirs, the rest use their type. */
export function layoutKey(slide: Slide): string {
  return slide.type === 'custom' ? slide.layout : slide.type;
}

/** The error for an html or custom slide in a deck below the `extended` trust level. */
export function trustProblem(slide: Slide, number: number, level: TrustLevel): Issue | undefined {
  const extended = slide.type === 'html' || slide.type === 'custom';
  if (!extended || trustRank(level) >= trustRank('extended')) return undefined;
  return errorIssue(
    'E_TRUST_REQUIRED',
    { feature: `A "${slide.type}" slide`, needed: 'extended', level },
    { slide: number, path: 'type' },
  );
}

/** The error for a slide whose layout is unknown, or a custom slide whose layout has no template. */
export function layoutProblem(
  slide: Slide,
  number: number,
  layout: Layout | undefined,
  registry: LayoutRegistry,
): Issue | undefined {
  if (layout !== undefined && !(slide.type === 'custom' && layout.def === undefined))
    return undefined;
  if (slide.type !== 'custom')
    return errorIssue(
      'E_SCHEMA_UNKNOWN_SLIDE_TYPE',
      {
        type: slide.type,
        near: '',
        allowed: registry
          .list()
          .map((l) => `"${l.type}"`)
          .join(', '),
      },
      { slide: number, path: 'type' },
    );
  const available = registry
    .list()
    .filter((l) => l.def !== undefined)
    .map((l) => l.type)
    .join(', ');
  return errorIssue(
    'E_TEMPLATE_UNKNOWN_LAYOUT',
    { layout: slide.layout, available: available || 'none' },
    { slide: number, path: 'layout' },
  );
}

/** One error per inline icon name the registry does not know, with close names as a hint. */
export function unknownIconProblems(
  unknown: readonly string[],
  icons: IconRegistry,
  number: number,
): Issue[] {
  return unknown.map((icon) => {
    const near = similarNames(icon.split(':').pop() ?? icon, icons.names?.() ?? []);
    const suggestion =
      near.length === 0 ? '' : ` Did you mean ${near.map((n) => `"${n}"`).join(', ')}?`;
    return errorIssue(
      'E_RENDER_ICON_UNKNOWN',
      { icon, suggestion },
      { slide: number, path: 'text' },
    );
  });
}

/** The warning for a `video:` background whose file did not resolve. */
export function missingVideoProblem(
  look: Look,
  usedFiles: readonly string[],
  number: number,
): Issue | undefined {
  if (!look.background?.startsWith('video:') || usedFiles.length > 0) return undefined;
  return warningIssue(
    'E_RENDER_IMAGE_MISSING',
    { src: look.background.slice('video:'.length) },
    { slide: number, path: 'background' },
  );
}
