// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Translate } from '../../dom/data';
import type { Env } from '../../dom/env';
import type { Clock } from '../../types';
import { el } from './dom';

/** A box in app pixels. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** What every speaker page component needs: the document, the app root, its layers and strings. */
export interface Kit {
  readonly env: Env;
  readonly doc: Document;
  readonly clock: Clock;
  readonly t: Translate;
  /** The app root, `.pnx-ui-app`. Everything positions relative to it. */
  readonly app: HTMLElement;
  /** Holder of popovers and floating previews. */
  readonly layer: HTMLElement;
  readonly tipEl: HTMLElement;
  readonly toastsEl: HTMLElement;
  /** Whether tooltips are on. */
  readonly tipsOn: () => boolean;
  /** Box of an element relative to the app. */
  readonly rel: (node: Element) => Box;
}

/** Build the kit for an app root. The layers are appended to it. */
export function createKit(env: Env, t: Translate, app: HTMLElement, tipsOn: () => boolean): Kit {
  const { doc } = env;
  const layer = el(doc, 'div', { class: 'pnx-ui-layer' });
  const tipEl = el(doc, 'div', { class: 'pnx-ui-tip', role: 'tooltip' });
  const toastsEl = el(doc, 'div', { class: 'pnx-ui-toasts', 'aria-live': 'polite' });
  app.append(layer, tipEl, toastsEl);
  const rel = (node: Element): Box => {
    const a = app.getBoundingClientRect();
    const r = node.getBoundingClientRect();
    return { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height };
  };
  return { env, doc, clock: env.clock, t, app, layer, tipEl, toastsEl, tipsOn, rel };
}
