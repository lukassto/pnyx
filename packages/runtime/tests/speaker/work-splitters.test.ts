// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { fixRect, ptr } from '../helpers/page';
import { $, $$, boot, en, useNotesPage } from '../helpers/presenter-page';
import { useWidePage } from './wide-page';

const toastText = (): string => $('.pnx-ui-toasts').textContent;

describe('the splitters of the work area', () => {
  useNotesPage();
  useWidePage();

  it('drag a gutter, keep the new ratios and restore a double click to even', () => {
    boot();
    const gutter = $('.pnx-ui-gutter');
    const [a] = $$('.pnx-ui-tsplit>.pnx-ui-part');
    const before = a!.style.flexGrow;
    ptr(gutter, 'pointerdown', 700, 100, { button: 2 });
    expect(gutter.classList.contains('drag')).toBe(false);
    ptr(gutter, 'pointerdown', 700, 100);
    expect(gutter.classList.contains('drag')).toBe(true);
    expect(document.body.classList.contains('pnx-ui-grabbing')).toBe(true);
    ptr(document.body, 'pointermove', 600, 100);
    expect(a!.style.flexGrow).not.toBe(before);
    expect(a!.classList.contains('snapping')).toBe(false);
    ptr(document.body, 'pointerup', 600, 100);
    expect(gutter.classList.contains('drag')).toBe(false);
    expect($$('.pnx-ui-tsplit>.pnx-ui-part')[0]!.style.flexGrow).not.toBe(before);
    $('.pnx-ui-gutter').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(toastText()).toContain(en['ui.gutter.evened']);
    document.body.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
  });

  it('leaves the tree alone after a press without a move', () => {
    boot();
    const gutter = $('.pnx-ui-gutter');
    ptr(gutter, 'pointerdown', 700, 100);
    ptr(document.body, 'pointerup', 700, 100);
    expect(gutter.classList.contains('drag')).toBe(false);
    ptr(document.body, 'pointerdown', 5, 5);
  });

  it('snaps an area to a rail when pushed far past its minimum, and restores it by click', () => {
    boot();
    const gutter = $('.pnx-ui-gutter');
    ptr(gutter, 'pointerdown', 700, 100);
    ptr(document.body, 'pointermove', -400, 100);
    expect($$('.pnx-ui-part')[0]!.classList.contains('snapping')).toBe(true);
    ptr(document.body, 'pointermove', 2500, 100);
    expect($$('.pnx-ui-part')[1]!.classList.contains('snapping')).toBe(true);
    ptr(document.body, 'pointermove', -400, 100);
    ptr(document.body, 'pointerup', -400, 100);
    expect($$('.pnx-ui-rail')).toHaveLength(1);
    expect(toastText()).toContain('collapsed to the side');
    $('.pnx-ui-toasts button').click();
    expect(document.querySelector('.pnx-ui-rail:not([data-auto])')).toBeNull();
    ptr($('.pnx-ui-gutter'), 'pointerdown', 700, 100);
    ptr(document.body, 'pointermove', -400, 100);
    ptr(document.body, 'pointerup', -400, 100);
    const railed = $('.pnx-ui-rail');
    railed.click();
    expect(toastText()).toContain('restored');
    $('.pnx-ui-work').click();
  });

  it('refuses to drag a gutter next to a rail', () => {
    boot();
    ptr($('.pnx-ui-gutter'), 'pointerdown', 700, 100);
    ptr(document.body, 'pointermove', -400, 100);
    ptr(document.body, 'pointerup', -400, 100);
    const g = $('.pnx-ui-gutter');
    ptr(g, 'pointerdown', 700, 100);
    expect(g.classList.contains('drag')).toBe(false);
    fixRect($('.pnx-ui-work'), { left: 0, top: 0, width: 1400, height: 800 });
  });
});
