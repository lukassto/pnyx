// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { clamp, el, icon, type Kid } from './dom';
import type { Kit } from './host';
import type { IconName } from './icon-data';

/** An open popover. */
export interface Pop {
  readonly el: HTMLElement;
  readonly anchor: Element;
  readonly close: () => void;
}

/** Where a popover opens relative to its anchor. */
interface PopOptions {
  readonly align?: 'start' | 'end' | 'center';
  readonly above?: boolean;
  readonly cls?: string;
  readonly onClose?: () => void;
}

/** One menu row, a section label, or `'-'` for a rule. */
export type MenuItem =
  | '-'
  | { readonly label: string }
  | {
      readonly text: string;
      readonly run: () => void;
      readonly icon?: IconName;
      readonly kbd?: string;
      readonly checked?: boolean;
    };

/** Popovers and menus stacked in the app layer. A click outside closes the top one. */
export interface Pops {
  readonly open: (anchor: Element, content: Kid, o?: PopOptions) => Pop;
  readonly menu: (anchor: Element, items: readonly MenuItem[], o?: PopOptions) => Pop;
  readonly closeAll: () => void;
  readonly count: () => number;
  readonly stop: () => void;
}

const CLOSE_MS = 100;

function place(kit: Kit, p: HTMLElement, anchor: Element, o: PopOptions): void {
  const { app } = kit;
  const a = kit.rel(anchor);
  const w = p.offsetWidth;
  const ph = p.offsetHeight;
  const x = o.align === 'end' ? a.x + a.w - w : o.align === 'center' ? a.x + a.w / 2 - w / 2 : a.x;
  let y = o.above ? a.y - ph - 8 : a.y + a.h + 8;
  if (y + ph > app.clientHeight - 8) y = Math.max(8, a.y - ph - 8);
  const left = clamp(x, 8, app.clientWidth - w - 8);
  p.style.left = `${left}px`;
  p.style.top = `${clamp(y, 8, app.clientHeight - ph - 8)}px`;
  p.style.transformOrigin = `${clamp(a.x + a.w / 2 - left, 0, w)}px ${y > a.y ? 0 : ph}px`;
}

/** Create the popover stack for a kit. */
export function createPops(kit: Kit): Pops {
  const { doc, layer, clock } = kit;
  const stack: Pop[] = [];
  const open = (anchor: Element, content: Kid, o: PopOptions = {}): Pop => {
    const p = el(doc, 'div', { class: `pnx-ui-pop ${o.cls ?? ''}` }, content);
    layer.append(p);
    place(kit, p, anchor, o);
    kit.env.win.requestAnimationFrame(() => p.classList.add('in'));
    const api: Pop = {
      el: p,
      anchor,
      close: () => {
        const i = stack.indexOf(api);
        if (i < 0) return;
        stack.splice(i, 1);
        p.classList.remove('in');
        clock.after(CLOSE_MS, () => {
          p.remove();
        });
        o.onClose?.();
      },
    };
    stack.push(api);
    return api;
  };
  const menuRow = (it: MenuItem, close: () => void): HTMLElement => {
    if (it === '-') return el(doc, 'hr');
    if (!('run' in it)) return el(doc, 'div', { class: 'lbl' }, it.label);
    const run = (): void => {
      close();
      it.run();
    };
    return el(
      doc,
      'button',
      { type: 'button', onclick: run },
      el(doc, 'span', { class: 'check' }, it.checked ? icon(doc, 'check') : null),
      it.icon ? el(doc, 'span', {}, icon(doc, it.icon)) : null,
      it.text,
      it.kbd ? el(doc, 'span', { class: 'k' }, it.kbd) : null,
    );
  };
  const menu = (anchor: Element, items: readonly MenuItem[], o: PopOptions = {}): Pop => {
    const box = el(doc, 'div', { class: 'pnx-ui-menu' });
    // The rows are in the box before it opens, so the popover is placed by its real height.
    let api: Pop | null = null;
    box.append(...items.map((it) => menuRow(it, () => api?.close())));
    api = open(anchor, box, { ...o, cls: 'menu-pop' });
    return api;
  };
  const down = (e: Event): void => {
    const top = stack.at(-1);
    const target = e.target as Node;
    if (!top || top.el.contains(target) || top.anchor.contains(target)) return;
    const hit = stack.find((p) => p.el.contains(target));
    if (hit) {
      while (stack.at(-1) !== hit) stack.at(-1)?.close();
      return;
    }
    top.close();
  };
  doc.addEventListener('pointerdown', down, true);
  const closeAll = (): void => {
    [...stack].reverse().forEach((p) => {
      p.close();
    });
  };
  return {
    open,
    menu,
    closeAll,
    count: () => stack.length,
    stop: () => {
      doc.removeEventListener('pointerdown', down, true);
    },
  };
}
