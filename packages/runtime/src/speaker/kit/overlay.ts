// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { el } from './dom';
import type { Kit } from './host';

/** Names of the full-screen dialogs. */
type OverlayId = 'settings' | 'layout' | 'overview' | 'help' | 'palette';

/** The dialogs: one open at a time, a click on the backdrop closes it. */
export interface Overlays {
  /** The modal box of a dialog, to fill. */
  readonly modal: (id: OverlayId) => HTMLElement;
  readonly open: (id: OverlayId) => void;
  readonly close: () => void;
  readonly current: () => OverlayId | null;
  /** Run before a dialog opens, to render it fresh. */
  readonly onOpen: (id: OverlayId, fn: () => void) => void;
}

const MODAL_CLASS: Readonly<Record<OverlayId, string>> = {
  settings: 'settings',
  layout: 'layouts',
  overview: 'overview',
  help: 'help',
  palette: 'palette',
};

/** Build the dialogs in the app. `before` runs on every open, to close popovers and tooltips. */
export function createOverlays(kit: Kit, before: () => void): Overlays {
  const { doc, app } = kit;
  const ovls = new Map<OverlayId, HTMLElement>();
  const modals = new Map<OverlayId, HTMLElement>();
  const hooks = new Map<OverlayId, () => void>();
  let cur: OverlayId | null = null;
  const close = (): void => {
    for (const o of ovls.values()) o.classList.remove('open');
    cur = null;
    // Keys go back to the page, not to a control of the closed dialog.
    const focused = doc.activeElement as HTMLElement | null;
    if (focused?.closest('.pnx-ui-ovl')) focused.blur();
  };
  for (const id of Object.keys(MODAL_CLASS) as OverlayId[]) {
    const modal = el(doc, 'div', { class: `pnx-ui-modal ${MODAL_CLASS[id]}`, role: 'dialog' });
    const o = el(doc, 'div', { class: `pnx-ui-ovl${id === 'palette' ? ' top' : ''}` }, modal);
    o.addEventListener('pointerdown', (e) => {
      if (e.target === o) close();
    });
    ovls.set(id, o);
    modals.set(id, modal);
    app.append(o);
  }
  const open = (id: OverlayId): void => {
    before();
    hooks.get(id)?.();
    close();
    ovls.get(id)?.classList.add('open');
    cur = id;
    ovls
      .get(id)
      ?.querySelector<HTMLInputElement>('input[type=text],input:not([type])')
      ?.focus({ preventScroll: true });
  };
  return {
    modal: (id) => modals.get(id)!,
    open,
    close,
    current: () => cur,
    onOpen: (id, fn) => {
      hooks.set(id, fn);
    },
  };
}
