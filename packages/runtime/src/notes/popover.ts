// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import type { Env } from '../dom/env';
import { h } from '../dom/h';

export interface Popover {
  /** The element to insert: the trigger button and its panel. */
  readonly root: HTMLElement;
  readonly trigger: HTMLButtonElement;
  readonly panel: HTMLElement;
  open(): void;
  close(restoreFocus?: boolean): void;
  isOpen(): boolean;
}

interface PopoverOptions {
  trigger: HTMLButtonElement;
  panel: HTMLElement;
  role: 'menu' | 'dialog';
  label: string;
  /** Called just before the panel opens, to fill it with current values. */
  onOpen?: () => void;
}

export interface PopoverHost {
  make(o: PopoverOptions): Popover;
  /** Closes the newest open popover. Returns false when none was open (for the Escape order). */
  closeTop(): boolean;
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), select, textarea, [tabindex="0"]';

/** Arrow keys inside an open menu, and ArrowDown on its trigger to open it. */
function onMenuKey(
  doc: Document,
  pop: Popover,
  items: () => HTMLElement[],
  e: KeyboardEvent,
): void {
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && pop.isOpen()) {
    e.preventDefault();
    const list = items();
    const at = list.indexOf(doc.activeElement as HTMLElement);
    const next = (at + (e.key === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
    list[next]?.focus();
  } else if (e.key === 'ArrowDown' && e.target === pop.trigger) {
    pop.open();
  }
}

function makePopover(doc: Document, open: Set<Popover>, id: string, o: PopoverOptions): Popover {
  const { trigger, panel, role, label, onOpen } = o;
  panel.id = id;
  panel.hidden = true;
  panel.classList.add('pnx-pop-panel');
  panel.setAttribute('role', role);
  panel.setAttribute('aria-label', label);
  trigger.setAttribute('aria-haspopup', role);
  trigger.setAttribute('aria-controls', id);
  trigger.setAttribute('aria-expanded', 'false');
  const root = h(doc, 'span', { class: 'pnx-pop' }, trigger, panel);
  const items = (): HTMLElement[] =>
    Array.from(
      panel.querySelectorAll<HTMLElement>(
        role === 'menu' ? '[role^="menuitem"]:not([hidden])' : FOCUSABLE,
      ),
    );
  const pop: Popover = {
    root,
    trigger,
    panel,
    isOpen: () => !panel.hidden,
    open: () => {
      open.forEach((p) => p !== pop && p.close());
      onOpen?.();
      panel.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      open.add(pop);
      items()[0]?.focus();
    },
    close: (restoreFocus = false) => {
      if (panel.hidden) return;
      panel.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      open.delete(pop);
      if (restoreFocus) trigger.focus();
    },
  };
  trigger.addEventListener('click', () => (pop.isOpen() ? pop.close(true) : pop.open()));
  root.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pop.isOpen()) {
      e.stopPropagation();
      pop.close(true);
    } else if (role === 'menu') onMenuKey(doc, pop, items, e);
  });
  root.addEventListener('focusout', (e) => {
    const to = e.relatedTarget as Node | null;
    if (to && !root.contains(to)) pop.close();
  });
  doc.addEventListener('pointerdown', (e) => {
    if (pop.isOpen() && !root.contains(e.target as Node)) pop.close();
  });
  return pop;
}

/**
 * Popovers and menus after the WAI-ARIA menu button pattern: the trigger has `aria-expanded`,
 * focus moves into the panel on open, Escape closes and returns focus to the trigger, arrow keys
 * move through menu items, and leaving the panel with Tab or a click outside closes it. One open at a time.
 */
export function createPopoverHost(env: Env): PopoverHost {
  const open = new Set<Popover>();
  let n = 0;
  return {
    closeTop: () => {
      const last = [...open].pop();
      last?.close(true);
      return last !== undefined;
    },
    make: (o) => makePopover(env.doc, open, `pnx-pop-${n++}`, o),
  };
}
