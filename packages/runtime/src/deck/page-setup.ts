// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Mode } from '../dom/data';
import { markCorner } from '../dom/data';
import type { Env } from '../dom/env';
import type { TbData } from '../types';

/** Page-level attributes and classes the stylesheet keys on: scheme, mark corner, print, motion. */
export function prepareDocument(env: Env, data: TbData, mode: Mode): void {
  const html = env.doc.documentElement;
  html.setAttribute('data-pnx-scheme', data.theme.scheme);
  html.setAttribute('data-pnx-mark', markCorner(env.doc));
  html.classList.toggle('pnx-print', mode.print);
  html.classList.add('pnx-audience');
  html.classList.toggle('pnx-static', mode.isStatic || mode.reduced);
}

/** Print shows every slide and every build step at once. */
export function revealAllForPrint(stage: HTMLElement): void {
  stage.querySelectorAll('.pnx-slide').forEach((s) => s.classList.add('is-active'));
  stage.querySelectorAll('[data-build]').forEach((s) => s.classList.add('is-built'));
}
