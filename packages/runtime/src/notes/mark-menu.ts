// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { Ctx } from './ctx';

function openMarkMenu(ctx: Ctx, at: { x: number; y: number }, onDelete: () => void): HTMLElement {
  const { doc } = ctx.env;
  const del = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-menuitem', role: 'menuitem' },
    ctx.t('mark.delete'),
  );
  del.addEventListener('click', onDelete);
  const menu = h(doc, 'div', { class: 'pnx-ctx pnx-pop-panel', role: 'menu' }, del);
  menu.style.setProperty('left', `${at.x}px`);
  menu.style.setProperty('top', `${at.y}px`);
  doc.body.append(menu);
  return menu;
}

export interface MarkMenu {
  /** Show the menu at the pointer, replacing an open one. */
  open(at: { x: number; y: number }, onDelete: () => void): void;
  close(): void;
  isOpen(): boolean;
}

/** The context menu of a mark. At most one is open. */
export function createMarkMenu(ctx: Ctx): MarkMenu {
  let menu: HTMLElement | null = null;
  const close = (): void => {
    menu?.remove();
    menu = null;
  };
  return {
    open: (at, onDelete) => {
      close();
      menu = openMarkMenu(ctx, at, onDelete);
    },
    close,
    isOpen: () => menu !== null,
  };
}
