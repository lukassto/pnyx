// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { ENV_SPEAKER_TIP_DELAY_MS, ENV_SPEAKER_TIP_NEIGHBOUR_MS } from '../../config/generated';
import { clamp, el, kbds } from './dom';
import type { Kit } from './host';

/** Tooltip control: hide it now, for example when a menu opens. */
export interface Tips {
  readonly hide: () => void;
  readonly stop: () => void;
}

/**
 * One tooltip for the whole app. It reads `data-tip`, `data-kbd` and `data-sub` from the
 * element under the pointer, waits before the first one and shows neighbours at once.
 */
export function bindTips(kit: Kit): Tips {
  const { app, tipEl, clock, doc } = kit;
  let cancel: (() => void) | null = null;
  let last = -Infinity;
  let current: HTMLElement | null = null;

  const show = (node: HTMLElement): void => {
    if (!kit.tipsOn() || !node.isConnected) return;
    current = node;
    const d = node.dataset;
    tipEl.replaceChildren(d.tip ?? '');
    if (d.kbd) tipEl.append(...kbds(doc, d.kbd));
    if (d.sub) tipEl.append(el(doc, 'small', {}, d.sub));
    tipEl.classList.toggle('instant', clock.now() - last < ENV_SPEAKER_TIP_NEIGHBOUR_MS);
    tipEl.style.left = '0px';
    tipEl.style.top = '0px';
    const r = kit.rel(node);
    const tw = tipEl.offsetWidth;
    const th = tipEl.offsetHeight;
    const below = d.tipPos === 'below' || r.y < 60;
    tipEl.style.left = `${clamp(r.x + r.w / 2 - tw / 2, 6, app.clientWidth - tw - 6)}px`;
    tipEl.style.top = `${below ? r.y + r.h + 8 : r.y - th - 8}px`;
    tipEl.style.transformOrigin = below ? 'top center' : 'bottom center';
    tipEl.classList.add('show');
  };
  const hide = (): void => {
    cancel?.();
    cancel = null;
    if (tipEl.classList.contains('show')) last = clock.now();
    tipEl.classList.remove('show');
    current = null;
  };
  const tipOf = (t: EventTarget | null): HTMLElement | null =>
    t instanceof Element ? t.closest<HTMLElement>('[data-tip]') : null;
  const over = (e: Event): void => {
    const node = tipOf(e.target);
    if (!node?.dataset.tip || node === current) return;
    hide();
    const instant = clock.now() - last < ENV_SPEAKER_TIP_NEIGHBOUR_MS;
    cancel = clock.after(instant ? 0 : ENV_SPEAKER_TIP_DELAY_MS, () => {
      show(node);
    });
  };
  const out = (e: Event): void => {
    if (!tipOf(e.target)) return;
    if (!tipOf((e as PointerEvent).relatedTarget)) hide();
    else {
      cancel?.();
      cancel = null;
    }
  };
  app.addEventListener('pointerover', over);
  app.addEventListener('pointerout', out);
  app.addEventListener('pointerdown', hide, true);
  return {
    hide,
    stop: () => {
      app.removeEventListener('pointerover', over);
      app.removeEventListener('pointerout', out);
      app.removeEventListener('pointerdown', hide, true);
    },
  };
}
