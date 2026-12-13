// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import type { BarZones } from '../../../src/speaker/logic/prefs';
import { nudgeItem, placeItem } from '../../../src/speaker/settings/bar';
import { fixRect, ptr } from '../../helpers/page';
import { withSettings } from './helpers';

const bar: BarZones = { start: ['a', 'b'], center: ['c', 'd'], end: ['e'], off: ['f', 'g'] };

describe('placing and nudging bar items', () => {
  it('puts an item into a zone at an index, clamped to the zone', () => {
    expect(placeItem(bar, 'a', 'end', 0).end).toEqual(['a', 'e']);
    expect(placeItem(bar, 'a', 'end', 0).start).toEqual(['b']);
    expect(placeItem(bar, 'f', 'center', 99).center).toEqual(['c', 'd', 'f']);
    expect(placeItem(bar, 'e', 'off', -4).off).toEqual(['e', 'f', 'g']);
  });

  it('swaps inside a zone and crosses to the next zone at its ends', () => {
    expect(nudgeItem(bar, 'a', 1)?.start).toEqual(['b', 'a']);
    expect(nudgeItem(bar, 'b', -1)?.start).toEqual(['b', 'a']);
    expect(nudgeItem(bar, 'b', 1)?.center).toEqual(['b', 'c', 'd']);
    expect(nudgeItem(bar, 'c', -1)?.start).toEqual(['a', 'b', 'c']);
    expect(nudgeItem(bar, 'd', 1)?.end).toEqual(['d', 'e']);
    expect(nudgeItem(bar, 'e', -1)?.center).toEqual(['c', 'd', 'e']);
  });

  it('stops at the outer ends, keeps hidden items hidden and ignores unknown items', () => {
    expect(nudgeItem(bar, 'a', -1)).toBeNull();
    expect(nudgeItem(bar, 'e', 1)).toBeNull();
    expect(nudgeItem(bar, 'f', -1)).toBeNull();
    expect(nudgeItem(bar, 'g', 1)).toBeNull();
    expect(nudgeItem(bar, 'zz', 1)).toBeNull();
  });
});

describe('the Bar tab', () => {
  const items = (): HTMLElement[] => [
    ...document.querySelectorAll<HTMLElement>('.pnx-ui-barctl .pnx-ui-bitem'),
  ];
  const zoneOf = (id: string): string =>
    document
      .querySelector<HTMLElement>(`.pnx-ui-bitem[data-id="${id}"]`)!
      .closest<HTMLElement>('.pnx-ui-zonebox')!.dataset.z!;

  it('moves an item with the arrows and resets the bar', () => {
    const { ui } = withSettings();
    ui.act.openSettings('bar');
    const first = items()[0]!;
    const id = first.dataset.id!;
    const before = ui.prefs.get('bar');
    first.querySelectorAll('button')[1]!.click();
    expect(ui.prefs.get('bar')).not.toEqual(before);
    const moved = document.querySelector<HTMLElement>(`.pnx-ui-bitem[data-id="${id}"]`)!;
    moved.querySelector<HTMLElement>('.up')!.click();
    expect(ui.prefs.get('bar')).toEqual(before);
    items()[0]!.querySelector<HTMLElement>('.up')!.click();
    document.querySelector<HTMLElement>('.pnx-ui-barfoot button')!.click();
    expect(ui.prefs.get('bar')).toEqual(before);
  });

  it('moves an item to another zone by dragging', () => {
    const { ui } = withSettings();
    ui.act.openSettings('bar');
    const boxes = [...document.querySelectorAll<HTMLElement>('.pnx-ui-zonebox')];
    boxes.forEach((b, i) => fixRect(b, { left: 0, top: i * 100, width: 300, height: 90 }));
    const from = document.querySelector<HTMLElement>(
      '.pnx-ui-zonebox[data-z="start"] .pnx-ui-bitem',
    )!;
    const id = from.dataset.id!;
    fixRect(from, { left: 0, top: 10, width: 300, height: 30 });
    ptr(from.querySelector('.nm')!, 'pointerdown', 20, 20);
    ptr(document.body, 'pointermove', 20, 330);
    ptr(document.body, 'pointerup', 20, 330);
    expect(zoneOf(id)).toBe('off');
  });
});
