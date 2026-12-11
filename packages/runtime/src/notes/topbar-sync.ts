// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { h } from '../dom/h';
import type { LinkStatus } from '../logic/link';
import type { Ctx } from './ctx';
import type { Popover, PopoverHost } from './popover';

const STATUS = { synced: 'Synced', waiting: 'Waiting', offline: 'Offline' } as const;

export interface SyncChip {
  readonly popover: Popover;
  setStatus(status: LinkStatus): void;
}

/** The link status chip and the popover that explains it and offers a reconnect. */
export function createSyncChip(
  ctx: Ctx,
  pops: PopoverHost,
  d: { reconnect(): void; describe(): string },
): SyncChip {
  const { doc } = ctx.env;
  const { t } = ctx;
  const chip = h(doc, 'button', {
    type: 'button',
    class: 'pnx-status',
    'aria-label': t('bar.sync'),
  });
  const info = h(doc, 'p', { class: 'pnx-sync-text' });
  const again = h(
    doc,
    'button',
    { type: 'button', class: 'pnx-btn pnx-small' },
    t('set.reconnect'),
  );
  again.addEventListener('click', () => {
    d.reconnect();
    ctx.toast.show(t('sync.reconnected'));
  });
  const popover = pops.make({
    trigger: chip,
    panel: h(doc, 'div', { class: 'pnx-sync-panel' }, info, again),
    role: 'dialog',
    label: t('bar.sync'),
    onOpen: () => void (info.textContent = `${chip.textContent ?? ''}. ${d.describe()}`),
  });
  ctx.layout.slots.chip.replaceChildren(popover.root);
  return {
    popover,
    setStatus: (status) => {
      chip.setAttribute('data-status', status);
      chip.textContent = t(`notes.status${STATUS[status]}`);
      chip.setAttribute('data-tip', chip.textContent);
    },
  };
}
