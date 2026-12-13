// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { seg, select, toggle } from '../../src/speaker/kit/controls';
import { openColourPicker } from '../../src/speaker/kit/cpick';
import { btn, ibtn, icon, mark } from '../../src/speaker/kit/dom';
import { createOverlays } from '../../src/speaker/kit/overlay';
import { createPops } from '../../src/speaker/kit/pop';
import { insertIndex } from '../../src/speaker/kit/sortable-pick';
import { bindTips } from '../../src/speaker/kit/tip';
import { createToasts } from '../../src/speaker/kit/toast';
import type { Oklch } from '../../src/speaker/logic/colour';
import { testKit } from './kit-helpers';

const over = (node: Element) =>
  node.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
const out = (node: Element, to: Element | null) =>
  node.dispatchEvent(new PointerEvent('pointerout', { bubbles: true, relatedTarget: to }));

describe('icons', () => {
  it('draws paths, circles and filled rectangles', () => {
    expect(icon(document, 'search').querySelectorAll('circle,path')).toHaveLength(2);
    expect(icon(document, 'blank').querySelector('rect')?.getAttribute('fill')).toBe(
      'currentColor',
    );
    expect(icon(document, 'grip').querySelector('path')?.getAttribute('stroke-width')).toBe('2.6');
    expect(mark(document).getAttribute('viewBox')).toBe('14 8 68 84');
  });
});

describe('tooltips', () => {
  it('wait before the first one and show neighbours at once', () => {
    const { kit, clock } = testKit();
    const tips = bindTips(kit);
    const a = ibtn(document, 'pen', 'Pen', () => undefined, { 'data-kbd': 'D' });
    const b = btn(document, '', 'B', () => undefined, { 'data-tip': 'Bee', 'data-sub': 'sub' });
    kit.app.append(a, b);
    over(a);
    clock.advance(449);
    expect(kit.tipEl.classList.contains('show')).toBe(false);
    clock.advance(1);
    expect(kit.tipEl.textContent).toBe('PenD');
    out(a, b);
    over(b);
    clock.advance(0);
    expect(kit.tipEl.classList.contains('instant')).toBe(true);
    expect(kit.tipEl.querySelector('small')?.textContent).toBe('sub');
    out(b, null);
    expect(kit.tipEl.classList.contains('show')).toBe(false);
    tips.stop();
  });

  it('stay quiet when switched off', () => {
    const { kit, clock } = testKit(false);
    bindTips(kit);
    const a = ibtn(document, 'pen', 'Pen', () => undefined);
    kit.app.append(a);
    over(a);
    clock.advance(1000);
    expect(kit.tipEl.classList.contains('show')).toBe(false);
  });
});

describe('toasts', () => {
  it('close after their time, pause on hover and offer undo', () => {
    const { kit, clock } = testKit();
    const toast = createToasts(kit);
    let undone = 0;
    toast('Saved', { undo: () => undone++ });
    const node = kit.toastsEl.firstElementChild as HTMLElement;
    node.dispatchEvent(new MouseEvent('mouseenter'));
    clock.advance(10_000);
    expect(kit.toastsEl.children).toHaveLength(1);
    node.dispatchEvent(new MouseEvent('mouseleave'));
    clock.advance(1500 + 400);
    expect(kit.toastsEl.children).toHaveLength(0);
    toast('Again', { undo: () => undone++ });
    kit.toastsEl.querySelector('button')!.click();
    expect(undone).toBe(1);
    clock.advance(400);
    expect(kit.toastsEl.children).toHaveLength(0);
  });
});

describe('popovers, menus and dialogs', () => {
  it('stack popovers and close the top one on an outside click', () => {
    const { kit } = testKit();
    const pops = createPops(kit);
    const anchor = btn(document, '', 'A', () => undefined);
    kit.app.append(anchor);
    let closed = 0;
    pops.open(anchor, 'one', { onClose: () => closed++ });
    let ran = '';
    const m = pops.menu(anchor, [
      { label: 'Section' },
      { text: 'Run', run: () => (ran = 'run'), checked: true, kbd: 'R' },
      '-',
    ]);
    expect(pops.count()).toBe(2);
    m.el.querySelector('button')!.click();
    expect(ran).toBe('run');
    expect(pops.count()).toBe(1);
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
    expect(closed).toBe(1);
    pops.stop();
  });

  it('open one dialog at a time and run its open hook', () => {
    const { kit } = testKit();
    let before = 0;
    const o = createOverlays(kit, () => before++);
    let hook = 0;
    o.onOpen('settings', () => hook++);
    o.open('settings');
    o.open('help');
    expect(o.current()).toBe('help');
    expect(kit.app.querySelectorAll('.pnx-ui-ovl.open')).toHaveLength(1);
    expect([before, hook]).toEqual([2, 1]);
    expect(o.modal('layout').classList.contains('layouts')).toBe(true);
    o.close();
    expect(o.current()).toBeNull();
  });

  it('gives the keys back to the page when a dialog closes', () => {
    const { kit } = testKit();
    const o = createOverlays(kit, () => undefined);
    const b = document.createElement('button');
    o.modal('settings').append(b);
    o.open('settings');
    b.focus();
    expect(document.activeElement).toBe(b);
    o.close();
    expect(document.activeElement).not.toBe(b);
  });
});

describe('controls', () => {
  it('segmented control, switch and select report changes', () => {
    const seen: unknown[] = [];
    const s = seg(
      document,
      [
        ['a', 'A'],
        ['b', 'B', 'tip'],
      ],
      'a',
      (v) => seen.push(v),
    );
    s.el.querySelector<HTMLElement>('[data-v=b]')!.click();
    expect(s.el.querySelector('[aria-checked=true]')?.textContent).toBe('B');
    s.set('a');
    const tg = toggle(document, false, (v) => seen.push(v));
    tg.el.click();
    const sel = select(
      document,
      [
        ['x', 'X'],
        ['y', 'Y'],
      ],
      'x',
      (v) => seen.push(v),
    );
    sel.value = 'y';
    sel.dispatchEvent(new Event('change'));
    expect(seen).toEqual(['b', true, 'y']);
  });

  it('finds the insertion index on each axis', () => {
    const r = (left: number, top: number) => new DOMRect(left, top, 10, 10);
    const rects = [r(0, 0), r(20, 0), r(0, 20)];
    expect(insertIndex(rects, 2, 0, 'x')).toBe(0);
    expect(insertIndex(rects, 18, 0, 'x')).toBe(1);
    expect(insertIndex(rects, 0, 30, 'y')).toBe(3);
    expect(insertIndex(rects, 22, 22, 'grid')).toBe(3);
    expect(insertIndex(rects, 2, 22, 'grid')).toBe(2);
  });
});

describe('colour picker', () => {
  it('previews typed hex, commits swatches and remembers the colour', () => {
    const { kit } = testKit();
    const pops = createPops(kit);
    const anchor = btn(document, '', 'C', () => undefined);
    kit.app.append(anchor);
    const store = new Map<string, Oklch[]>();
    const changes: [unknown, boolean][] = [];
    const p = openColourPicker(
      {
        kit,
        pops,
        toast: () => () => undefined,
        recent: { get: (k) => store.get(k) ?? [], set: (k, l) => store.set(k, [...l]) },
      },
      anchor,
      {
        value: '#ff0000',
        palette: [['Blue', '#0000ff']],
        recentKey: 'pen',
        onChange: (v, commit) => changes.push([v, commit]),
      },
    );
    const hex = p.el.querySelector<HTMLInputElement>('.pnx-ui-hex')!;
    hex.value = '#00ff00';
    hex.dispatchEvent(new Event('input'));
    expect(changes.at(-1)).toEqual(['#00ff00', false]);
    hex.value = 'nope';
    hex.dispatchEvent(new Event('input'));
    expect(hex.classList.contains('bad')).toBe(true);
    p.el.querySelector<HTMLElement>('.pnx-ui-cs')!.click();
    expect(changes.at(-1)).toEqual(['#0000ff', true]);
    p.close();
    expect(store.get('pen')).toHaveLength(1);
  });
});
