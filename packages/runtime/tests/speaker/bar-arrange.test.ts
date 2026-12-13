// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { fixRect, key, ptr } from '../helpers/page';
import { $, $$, boot, en, useNotesPage } from '../helpers/presenter-page';
import { useWidePage } from './wide-page';

const app = (): HTMLElement => $('.pnx-ui-app');
const pill = (): HTMLElement | null => document.querySelector('.pnx-ui-arrpill');
const lastMenu = (): HTMLElement => $$('.pnx-ui-menu').at(-1)!;
const menuItem = (text: string): HTMLElement =>
  [...lastMenu().querySelectorAll('button')].find((b) => b.textContent.includes(text))!;
const pillButton = (text: string): HTMLElement =>
  $$('.pnx-ui-arrpill button').find((b) => b.textContent.includes(text))!;

/** Right click the bar and choose Arrange. */
function arrange(): void {
  $('.pnx-ui-bar').dispatchEvent(
    new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 50, clientY: 20 }),
  );
  menuItem(en['ui.bar.arrange']).click();
}

describe('arranging the bar', () => {
  useNotesPage();
  useWidePage();

  it('shows the pill, swallows clicks on bar items and ends with Done or Escape', () => {
    boot();
    arrange();
    expect(app().classList.contains('arranging')).toBe(true);
    expect(pill()).not.toBeNull();
    const ev = new MouseEvent('click', { bubbles: true, cancelable: true });
    $('.pnx-ui-bar [data-bid]').dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    const free = new MouseEvent('click', { bubbles: true, cancelable: true });
    $('.pnx-ui-work').dispatchEvent(free);
    expect(free.defaultPrevented).toBe(false);
    pillButton(en['ui.arrange.done']).click();
    expect(app().classList.contains('arranging')).toBe(false);
    expect(pill()).toBeNull();
    const ev2 = new MouseEvent('click', { bubbles: true, cancelable: true });
    $('.pnx-ui-bar [data-bid]').dispatchEvent(ev2);
    expect(ev2.defaultPrevented).toBe(false);
    arrange();
    key('Escape');
    expect(app().classList.contains('arranging')).toBe(false);
  });

  it('says when nothing is hidden and resets the bar from the pill', () => {
    boot();
    arrange();
    pillButton(en['ui.arrange.add']).click();
    expect(lastMenu().textContent).toContain(en['ui.arrange.nothingHidden']);
    pillButton(en['ui.arrange.reset']).click();
    expect(pill()).not.toBeNull();
  });

  it('moves a bar item to another zone by dragging while arranging', () => {
    boot();
    arrange();
    const zones = $$('.pnx-ui-bar>.pnx-ui-zone');
    zones.forEach((z, i) => fixRect(z, { left: i * 300, top: 0, width: 300, height: 40 }));
    const item = $('.pnx-ui-bar [data-bid=title]');
    fixRect(item, { left: 10, top: 0, width: 80, height: 40 });
    ptr(item, 'pointerdown', 20, 20);
    ptr(document.body, 'pointermove', 750, 20);
    ptr(document.body, 'pointerup', 750, 20);
    expect($('.pnx-ui-bar [data-bid=title]').closest<HTMLElement>('.pnx-ui-zone')?.dataset.z).toBe(
      'end',
    );
  });
});
