// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { sortable, type SortOptions } from '../../src/speaker/kit/sortable';
import { insertIndex, lineBox, pickTarget } from '../../src/speaker/kit/sortable-pick';
import { fixRect, ptr } from '../helpers/page';
import { testKit } from './kit-helpers';

const rect = (left: number, top: number, width: number, height: number): DOMRect => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
  x: left,
  y: top,
  toJSON: () => ({}),
});

/** A zone with three 100 px wide items in a row. */
function row(parent: HTMLElement, cls = 'zone'): { zone: HTMLElement; items: HTMLElement[] } {
  const zone = document.createElement('div');
  zone.className = cls;
  const items = ['a', 'b', 'c'].map((id) => {
    const n = document.createElement('div');
    n.className = 'it';
    n.id = id;
    n.innerHTML = '<i class="grip"></i><u class="no"></u>';
    zone.append(n);
    return n;
  });
  parent.append(zone);
  fixRect(zone, { left: 0, top: 0, width: 300, height: 40 });
  items.forEach((n, i) => {
    fixRect(n, { left: i * 100, top: 0, width: 100, height: 40 });
    n.getClientRects = () => [rect(i * 100, 0, 100, 40)] as unknown as DOMRectList;
  });
  return { zone, items };
}

function setup(o: Partial<SortOptions> = {}) {
  const { kit, clock } = testKit();
  const { zone, items } = row(kit.app);
  const drops: { from: number; to: number; same: boolean }[] = [];
  const stop = sortable(kit, zone, {
    item: '.it',
    onDrop: (d) =>
      drops.push({ from: d.from.index, to: d.to.index, same: d.from.zone === d.to.zone }),
    ...o,
  });
  return { kit, clock, zone, items, drops, stop };
}

describe('insertIndex', () => {
  const rs = [rect(0, 0, 100, 40), rect(100, 0, 100, 40), rect(0, 50, 100, 40)];
  it('finds the slot on each axis', () => {
    expect(insertIndex(rs, 20, 70, 'y')).toBe(3);
    expect(insertIndex(rs, 20, 10, 'y')).toBe(0);
    expect(insertIndex(rs, 120, 10, 'x')).toBe(1);
    expect(insertIndex(rs, 500, 10, 'x')).toBe(3);
    expect(insertIndex(rs, 160, 10, 'grid')).toBe(2);
    expect(insertIndex(rs, 20, -5, 'grid')).toBe(0);
    expect(insertIndex(rs, 20, 45, 'grid')).toBe(2);
  });
});

describe('pickTarget and lineBox', () => {
  it('picks the nearest zone within the padding and draws the line', () => {
    const { kit } = testKit();
    const { zone, items } = row(kit.app);
    const at = { x: 180, y: 10, pad: 8, nearest: false, axis: 'x' as const };
    const t = pickTarget([zone], items[0]!, '.it', at)!;
    expect(t.idx).toBe(1);
    expect(pickTarget([zone], items[0]!, '.it', { ...at, y: 200 })).toBeNull();
    expect(pickTarget([zone], items[0]!, '.it', { ...at, y: 200, nearest: true })).not.toBeNull();
    expect(pickTarget([], items[0]!, '.it', at)).toBeNull();
    const zr = kit.rel(zone);
    expect(lineBox(t, zr, kit.rel, 'x').w).toBe(3);
    const end = { ...t, idx: t.its.length };
    expect(lineBox(end, zr, kit.rel, 'x').w).toBe(3);
    expect(lineBox(end, zr, kit.rel, 'y').h).toBe(3);
    expect(lineBox({ ...t, idx: 0 }, zr, kit.rel, 'y').h).toBe(3);
    const empty = { z: zone, idx: 0, its: [] };
    expect(lineBox(empty, zr, kit.rel, 'grid').h).toBeGreaterThanOrEqual(20);
    expect(lineBox(empty, zr, kit.rel, 'y').h).toBe(3);
  });
});

describe('sortable', () => {
  it('drags an item to a new slot and guards the next click', () => {
    const { kit, clock, zone, items, drops } = setup();
    ptr(items[0]!, 'pointerdown', 10, 10);
    ptr(document.body, 'pointermove', 12, 10);
    expect(kit.layer.querySelector('.pnx-ui-dghost2')).toBeNull();
    ptr(document.body, 'pointermove', 250, 10);
    expect(items[0]!.classList.contains('pnx-ui-dragging')).toBe(true);
    expect(kit.layer.querySelector('.pnx-ui-dghost2')).not.toBeNull();
    expect(kit.layer.querySelector<HTMLElement>('.pnx-ui-dline')!.style.opacity).toBe('1');
    ptr(document.body, 'pointerup', 250, 10);
    expect(drops).toEqual([{ from: 0, to: 2, same: true }]);
    expect(kit.layer.querySelector('.pnx-ui-dghost2')).toBeNull();
    let clicks = 0;
    zone.addEventListener('click', () => clicks++);
    items[1]!.click();
    expect(clicks).toBe(0);
    clock.advance(60);
    items[1]!.click();
    expect(clicks).toBe(1);
  });

  it('hides the line away from every zone and drops nothing there', () => {
    const { kit, items, drops } = setup();
    ptr(items[1]!, 'pointerdown', 150, 10);
    ptr(document.body, 'pointermove', 150, 300);
    expect(kit.layer.querySelector<HTMLElement>('.pnx-ui-dline')!.style.opacity).toBe('0');
    ptr(document.body, 'pointerup', 150, 300);
    expect(drops).toEqual([]);
  });

  it('cancels with Escape', () => {
    const { kit, items, drops } = setup();
    ptr(items[0]!, 'pointerdown', 10, 10);
    ptr(document.body, 'pointermove', 250, 10);
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'a', bubbles: true }));
    expect(kit.layer.querySelector('.pnx-ui-dghost2')).not.toBeNull();
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(kit.layer.querySelector('.pnx-ui-dghost2')).toBeNull();
    ptr(document.body, 'pointerup', 250, 10);
    expect(drops).toEqual([]);
  });

  it('ignores presses that are disabled, skipped, off the handle or not primary', () => {
    let on = false;
    let started = 0;
    const { kit, items, drops } = setup({
      handle: '.grip',
      skip: '.no',
      enabled: () => on,
      onStart: () => started++,
    });
    const grip = items[0]!.querySelector('.grip')!;
    ptr(grip, 'pointerdown', 10, 10);
    ptr(document.body, 'pointermove', 250, 10);
    ptr(document.body, 'pointerup', 250, 10);
    on = true;
    ptr(items[0]!, 'pointerdown', 10, 10);
    ptr(document.body, 'pointermove', 250, 10);
    ptr(document.body, 'pointerup', 250, 10);
    ptr(grip, 'pointerdown', 10, 10, { button: 2 });
    ptr(kit.app, 'pointerdown', 10, 10);
    expect(started).toBe(0);
    expect(drops).toEqual([]);
    ptr(grip, 'pointerdown', 10, 10);
    ptr(document.body, 'pointermove', 250, 10);
    ptr(document.body, 'pointerup', 250, 10);
    expect(started).toBe(1);
    expect(drops).toHaveLength(1);
  });

  it('highlights the zone among several and stops listening when disposed', () => {
    const { kit, clock } = testKit();
    const root = document.createElement('div');
    kit.app.append(root);
    const a = row(root, 'z');
    const b = row(root, 'z');
    fixRect(b.zone, { left: 0, top: 100, width: 300, height: 40 });
    b.items.forEach((n) => fixRect(n, { left: 0, top: 100, width: 100, height: 40 }));
    const drops: string[] = [];
    const stop = sortable(kit, root, {
      item: '.it',
      zone: '.z',
      axis: 'y',
      zoneHl: true,
      onDrop: (d) => drops.push(`${d.from.index}>${d.to.index}:${d.to.zone === b.zone}`),
    });
    ptr(a.items[0]!, 'pointerdown', 10, 10);
    ptr(document.body, 'pointermove', 10, 105);
    expect(b.zone.classList.contains('pnx-ui-dropover')).toBe(true);
    ptr(document.body, 'pointerup', 10, 105);
    expect(drops).toHaveLength(1);
    expect(b.zone.classList.contains('pnx-ui-dropover')).toBe(false);
    clock.advance(60);
    stop();
    ptr(a.items[0]!, 'pointerdown', 10, 10);
    ptr(document.body, 'pointermove', 10, 105);
    ptr(document.body, 'pointerup', 10, 105);
    expect(drops).toHaveLength(1);
  });
});
