// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { importSettingsText, settingsFileText } from '../../../src/speaker/settings/files';
import { lastToast, row, testUi, tr, withSettings } from './helpers';

const $ = (sel: string, root: ParentNode = document) => root.querySelector<HTMLElement>(sel)!;
const undo = () =>
  [...document.querySelectorAll<HTMLElement>('.pnx-ui-toast button')].at(-1)!.click();

describe('the settings dialog', () => {
  it('opens on a tab with its title, rows and the moving indicator', () => {
    const { ui } = withSettings();
    ui.act.openSettings('timer');
    expect(ui.ovl.current()).toBe('settings');
    expect($('.pnx-ui-shead h2').textContent).toBe('Timer');
    expect($('.pnx-ui-navb[aria-selected="true"]').dataset.tab).toBe('timer');
    expect($('.pnx-ui-tprev .l').textContent).toBe(tr('ui.settings.prev.left', { t: '02:30' }));
    expect(row('overrides').querySelectorAll('.pnx-ui-brow')).toHaveLength(4);
  });

  it('changes a preference from a segmented row and marks the row and its tab', () => {
    const { ui } = withSettings();
    ui.act.openSettings('appearance');
    $('button[data-v="compact"]', row('density')).click();
    expect(ui.prefs.get('density')).toBe('compact');
    expect(row('density').hasAttribute('data-mod')).toBe(true);
    const badge = $('.pnx-ui-navb[data-tab="appearance"] .cnt');
    expect(badge.hidden).toBe(false);
    expect(badge.textContent).toBe('1');
  });

  it('changes a product setting from a row of the look and the presenter tabs', () => {
    const { ui } = withSettings();
    ui.act.openSettings('presenter');
    $('button[data-v="white"]', row('blackout')).click();
    expect(ui.settings.get('blackout')).toBe('white');
    $('.pnx-ui-tg', row('progressBar')).click();
    expect(ui.settings.get('progressBar')).toBe('off');
    ui.act.openSettings('pointer');
    $('button[data-v="laser"]', $('.pnx-ui-subtabs')).click();
    $('button[data-v="long"]', row('lTrail')).click();
    expect(ui.settings.get('laserTrail')).toBe('long');
  });

  it('shows the named marker colour of the product, also when it is an oklch token', () => {
    const { ui } = withSettings();
    ui.kit.app.style.setProperty('--pnx-chrome-mark-magenta', 'oklch(0.6 0.26 345)');
    ui.act.openSettings('marks');
    expect($('.pnx-ui-colorbtn code', row('markColor')).textContent).not.toBe('#FF4D4F');
    expect($('.pnx-ui-colorbtn code', row('markColor')).textContent).toMatch(/^#[0-9A-F]{6}$/);
  });

  it('resets one row with a toast that undoes it', () => {
    const { ui } = withSettings();
    ui.prefs.set('density', 'compact');
    ui.act.openSettings('appearance');
    $('.pnx-ui-rst', row('density')).click();
    expect(ui.prefs.get('density')).toBe('comfortable');
    expect(lastToast()).toBe('Density reset');
    expect(row('density').hasAttribute('data-mod')).toBe(false);
    undo();
    expect(ui.prefs.get('density')).toBe('compact');
    expect(row('density').hasAttribute('data-mod')).toBe(true);
  });

  it('resets a product setting to no stored value and back', () => {
    const { ui } = withSettings();
    ui.settings.set('markFade', '10');
    ui.act.openSettings('marks');
    $('.pnx-ui-rst', row('markFade')).click();
    expect(ui.settings.raw('markFade')).toBeNull();
    undo();
    expect(ui.settings.get('markFade')).toBe('10');
  });

  it('resets everything at once with Undo', () => {
    const { ui } = withSettings();
    ui.prefs.set('tips', false);
    ui.settings.set('pointerSize', 'xl');
    ui.act.openSettings();
    [...document.querySelectorAll<HTMLElement>('.pnx-ui-snav .foot button')][0]!.click();
    expect(ui.prefs.get('tips')).toBe(true);
    expect(ui.settings.raw('pointerSize')).toBeNull();
    expect(lastToast()).toBe('All settings reset');
    undo();
    expect(ui.prefs.get('tips')).toBe(false);
    expect(ui.settings.get('pointerSize')).toBe('xl');
  });

  it('searches across tabs and lists changed settings for @modified', () => {
    const { ui } = withSettings();
    ui.settings.set('pointerStyle', 'ring');
    ui.act.openSettings();
    const input = $('.pnx-ui-search input') as HTMLInputElement;
    input.value = '@modified';
    input.dispatchEvent(new Event('input'));
    expect($('.pnx-ui-shead h2').textContent).toBe('Search');
    expect(
      [...document.querySelectorAll('.pnx-ui-srowset')].map((e) => (e as HTMLElement).dataset.id),
    ).toEqual(['pStyle']);
    expect($('.pnx-ui-srowset h4').textContent).toBe('Pointer and laserPointer: Style');
    input.value = 'zzz';
    input.dispatchEvent(new Event('input'));
    expect($('.pnx-ui-empty').textContent).toBe('No settings match');
  });

  it('clears the search with Escape, and closes when the search is empty', () => {
    const { ui } = withSettings();
    ui.act.openSettings();
    const input = $('.pnx-ui-search input') as HTMLInputElement;
    input.value = 'laser';
    input.dispatchEvent(new Event('input'));
    const esc = () =>
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    esc();
    expect(input.value).toBe('');
    expect(ui.ovl.current()).toBe('settings');
    esc();
    expect(ui.ovl.current()).toBeNull();
  });

  it('calls the layout deps from the Layout tab', () => {
    const calls: string[] = [];
    const { ui } = withSettings(calls);
    ui.act.openSettings('layout');
    for (const b of row('layoutNow').querySelectorAll<HTMLElement>('button')) b.click();
    expect(calls).toEqual(['layouts', 'restore']);
  });
});

describe('the settings file', () => {
  it('refuses a file that is not a settings file and says so', () => {
    const { ui } = testUi();
    expect(importSettingsText(ui, '{not json')).toBe(false);
    expect(lastToast()).toBe('This is not a pnyx settings file');
    expect(
      importSettingsText(
        ui,
        '{"pnyx":"settings","v":1,"profile":"custom","values":{"pointerStyle":"star"}}',
      ),
    ).toBe(false);
    expect(lastToast()).toBe(tr('set.import.values', { field: 'pointerStyle' }));
    expect(ui.settings.raw('pointerStyle')).toBeNull();
  });

  it('imports its own export with the count of changes and Undo', () => {
    const { ui } = testUi();
    ui.settings.set('pointerStyle', 'cross');
    ui.settings.set('blackout', 'white');
    const text = settingsFileText(ui);
    ui.settings.write('pointerStyle', null);
    ui.settings.write('blackout', null);
    expect(importSettingsText(ui, text)).toBe(true);
    expect(lastToast()).toBe('Imported 2 settings');
    expect(ui.settings.get('pointerStyle')).toBe('cross');
    undo();
    expect(ui.settings.raw('pointerStyle')).toBeNull();
  });
});
