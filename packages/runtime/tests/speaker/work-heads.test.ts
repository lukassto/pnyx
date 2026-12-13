// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, $$, boot, en, useNotesPage } from '../helpers/presenter-page';
import { useWidePage } from './wide-page';

const toastText = (): string => $('.pnx-ui-toasts').textContent;
const notes = (): HTMLElement => $('.pnx-ui-panel.notes');
const act = (name: string): HTMLElement =>
  notes().querySelector<HTMLElement>(`[data-act=${name}]`)!;
const menuItems = (): HTMLElement[] => $$('.pnx-ui-menu button');
const menuItem = (text: string): HTMLElement =>
  menuItems().find((b) => b.textContent.includes(text))!;

describe('the panel heads', () => {
  useNotesPage();
  useWidePage();

  it('minimise and restore a panel with Undo', () => {
    boot();
    act('min').click();
    expect(toastText()).toContain(en['ui.panel.minimised'].split('{')[0]!.trim());
    expect($('.pnx-ui-area[data-min]')).toBeDefined();
    $('.pnx-ui-toasts button').click();
    expect(document.querySelector('.pnx-ui-area[data-min]')).toBeNull();
    act('min').click();
    act('min').click();
    expect(toastText()).toContain('restored');
  });

  it('maximise and restore the size of a panel', () => {
    boot();
    act('max').click();
    expect(notes().classList.contains('max')).toBe(true);
    expect(act('max').dataset.tip).toBe(en['ui.panel.restoreSize']);
    act('max').click();
    expect(notes().classList.contains('max')).toBe(false);
    expect(act('max').dataset.tip).toBe(en['ui.panel.max']);
    notes().click();
    $('.pnx-ui-panel.cur .cgrip').click();
  });

  it('lists the panel actions in the More menu and collapses the panel to a rail', () => {
    boot();
    act('ovf').click();
    expect(menuItems().length).toBeGreaterThan(2);
    menuItem(en['ui.notes.largerText']).click();
    act('ovf').click();
    menuItem(en['ui.notes.smallerText']).click();
    act('ovf').click();
    menuItem(en['ui.notes.resetMenu']).click();
    act('ovf').click();
    menuItem(en['ui.panel.collapse']).click();
    expect($$('.pnx-ui-rail').length).toBeGreaterThan(0);
    expect(toastText()).toContain('collapsed');
  });

  it('opens the same menu on a right click on the head and collapses nothing for the slide', () => {
    boot();
    const head = notes().querySelector('.ph')!;
    const ev = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    head.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(true);
    expect(menuItems().length).toBeGreaterThan(0);
    const cur = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    $('.pnx-ui-panel.cur').dispatchEvent(cur);
    expect(cur.defaultPrevented).toBe(false);
  });
});
