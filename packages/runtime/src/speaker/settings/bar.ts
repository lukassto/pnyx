// SPDX-FileCopyrightText: 2026 Lukas Stoll
// SPDX-License-Identifier: MIT

import { btn, el, ibtn, icon } from '../kit/dom';
import { sortable } from '../kit/sortable';
import { type BarZones, DEFAULT_PREFS, withFixedBar } from '../logic/prefs';
import type { Ctl, CtlInput } from './types';

/** A bar zone. `off` holds the hidden items. */
export type Zone = keyof BarZones;
const ZONES: readonly Zone[] = ['start', 'center', 'end', 'off'];

const clone = (b: BarZones): Record<Zone, string[]> => ({
  start: [...b.start],
  center: [...b.center],
  end: [...b.end],
  off: [...b.off],
});

/** The bar with item `id` put into `zone` at `index` (the end when the index is past it). */
export function placeItem(bar: BarZones, id: string, zone: Zone, index: number): BarZones {
  const b = clone(bar);
  for (const z of ZONES) b[z] = b[z].filter((x) => x !== id);
  b[zone].splice(Math.max(0, Math.min(index, b[zone].length)), 0, id);
  return b;
}

/**
 * The bar with item `id` moved one place up or down. Past the start of a zone it goes to the end
 * of the zone before, past its end to the start of the zone after; hidden items stay hidden.
 */
export function nudgeItem(bar: BarZones, id: string, d: -1 | 1): BarZones | null {
  const z = ZONES.find((k) => bar[k].includes(id));
  if (!z) return null;
  const a = [...bar[z]];
  const i = a.indexOf(id);
  const j = i + d;
  if (j >= 0 && j < a.length) {
    [a[i], a[j]] = [a[j]!, a[i]!];
    return { ...bar, [z]: a };
  }
  if (z === 'off') return null;
  if (j < 0 && z !== 'start')
    return placeItem(bar, id, z === 'end' ? 'center' : 'start', Number.MAX_SAFE_INTEGER);
  if (j >= a.length && z !== 'end') return placeItem(bar, id, z === 'start' ? 'center' : 'end', 0);
  return null;
}

/** The Bar tab: three zones and Hidden, items move by drag or by the arrows. */
export function barCtl({ ui, deps }: CtlInput): Ctl {
  const { doc, t, prefs } = ui;
  const wrap = el(doc, 'div', { class: 'pnx-ui-barctl' });
  const put = (b: BarZones | null): void => {
    if (!b) return;
    prefs.set('bar', withFixedBar({ ...prefs.all(), bar: b }).bar);
    draw();
  };
  const item = (id: string, z: Zone): HTMLElement => {
    const it = deps.barItems()[id];
    const up = ibtn(
      doc,
      'chev',
      t('ui.settings.bar.up'),
      () => put(nudgeItem(prefs.get('bar'), id, -1)),
      { class: 'up' },
    );
    const down = ibtn(doc, 'chev', t('ui.settings.bar.down'), () =>
      put(nudgeItem(prefs.get('bar'), id, 1)),
    );
    return el(
      doc,
      'div',
      { class: 'pnx-ui-bitem', 'data-id': id, 'data-off': String(z === 'off') },
      el(doc, 'span', { class: 'gr' }, icon(doc, 'grip')),
      it ? icon(doc, it.icon) : null,
      el(doc, 'span', { class: 'nm' }, it?.name ?? id),
      up,
      down,
    );
  };
  const zone = (z: Zone): HTMLElement => {
    const box = el(
      doc,
      'div',
      { class: `pnx-ui-zonebox${z === 'off' ? ' hidden-zone' : ''}`, 'data-z': z },
      el(doc, 'h5', {}, t(`ui.settings.bar.zone.${z}`)),
    );
    for (const id of prefs.get('bar')[z]) box.append(item(id, z));
    return box;
  };
  function draw(): void {
    wrap.replaceChildren(
      el(doc, 'p', { class: 'pnx-ui-hint' }, t('ui.settings.bar.hint')),
      el(doc, 'div', { class: 'pnx-ui-barlist' }, zone('start'), zone('center'), zone('end')),
      zone('off'),
      el(
        doc,
        'div',
        { class: 'pnx-ui-barfoot' },
        btn(doc, '', [icon(doc, 'reset'), t('ui.bar.resetMenu')], () =>
          ui.set('bar', DEFAULT_PREFS.bar, t('ui.bar.reset')),
        ),
      ),
    );
  }
  sortable(ui.kit, wrap, {
    zone: '.pnx-ui-zonebox',
    item: '.pnx-ui-bitem',
    skip: 'button',
    axis: 'y',
    pad: 10,
    onDrop: ({ item: it, to }) => {
      const id = it.dataset.id;
      const z = to.zone.dataset.z as Zone | undefined;
      if (id && z) put(placeItem(prefs.get('bar'), id, z, to.index));
    },
  });
  draw();
  return { el: wrap, sync: draw };
}
