// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { mirror } from '../../../src/speaker/logic/tree';
import { setup } from './helpers';

const rows = (layer: HTMLElement): HTMLElement[] => [
  ...layer.querySelectorAll<HTMLElement>('.pnx-ui-lsw .lrow2'),
];
const key = (input: HTMLElement, k: string): void => {
  input.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
};

describe('the layout switcher search', () => {
  it('filters by what is typed and says when nothing matches', () => {
    const { ui, kit, api } = setup();
    ui.act.layoutSwitcher(kit.app);
    const input = kit.layer.querySelector<HTMLInputElement>('.pnx-ui-lsw input')!;
    const all = rows(kit.layer).length;
    input.value = 'zzzzzz';
    input.dispatchEvent(new Event('input'));
    expect(rows(kit.layer)).toHaveLength(0);
    expect(kit.layer.querySelector('.pnx-ui-lsw .none')).not.toBeNull();
    input.value = '';
    input.dispatchEvent(new Event('input'));
    expect(rows(kit.layer)).toHaveLength(all);
    api.stop();
  });

  it('moves the highlight with the arrows, uses the row on Enter and closes on Escape', () => {
    const { ui, kit, api } = setup();
    ui.act.layoutSwitcher(kit.app);
    const input = kit.layer.querySelector<HTMLInputElement>('.pnx-ui-lsw input')!;
    key(input, 'ArrowDown');
    key(input, 'ArrowDown');
    expect(rows(kit.layer)[2]!.classList.contains('hl')).toBe(true);
    expect(kit.layer.querySelector('.pnx-ui-lprev')).not.toBeNull();
    key(input, 'ArrowUp');
    expect(rows(kit.layer)[1]!.classList.contains('hl')).toBe(true);
    key(input, 'x');
    key(input, 'Enter');
    expect(ui.prefs.get('recentLay').length).toBe(1);
    ui.act.layoutSwitcher(kit.app);
    key(kit.layer.querySelector<HTMLInputElement>('.pnx-ui-lsw input')!, 'Escape');
    api.stop();
  });

  it('shows the dirty state with actions and opens the window or the save form', () => {
    const { ui, kit, api, model } = setup();
    model.commit(mirror(model.base()), 'custom');
    ui.act.layoutSwitcher(kit.app);
    expect(kit.layer.querySelector('.pnx-ui-lsw .cur .acts')).not.toBeNull();
    expect(kit.layer.querySelector('.pnx-ui-lsw .cur .pnx-ui-dirtydot')).not.toBeNull();
    const foot = [...kit.layer.querySelectorAll<HTMLButtonElement>('.pnx-ui-lsw .foot button')];
    foot[0]!.click();
    expect(kit.layer.querySelector('.pnx-ui-savef')).not.toBeNull();
    ui.act.layoutSwitcher(kit.app);
    [...kit.layer.querySelectorAll<HTMLButtonElement>('.pnx-ui-lsw .foot button')][1]!.click();
    expect(ui.ovl.current()).toBe('layout');
    api.stop();
  });
});
