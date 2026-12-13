// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { $, $$, boot, en, useNotesPage } from '../helpers/presenter-page';
import { key } from '../helpers/page';
import type { Cmd } from '../../src/speaker/palette/commands';
import { rankCmds } from '../../src/speaker/palette/palette';

const cmd = (id: string, group: Cmd['group'], label: string): Cmd => ({
  id,
  group,
  label,
  icon: 'gear',
  keys: '',
  run: () => undefined,
});
const CMDS = [
  cmd('a', 'navigate', 'Next slide'),
  cmd('b', 'timer', 'Reset timer'),
  cmd('c', 'setting', 'Pace chip'),
  cmd('d', 'tools', 'Black screen'),
];
const group = (c: Cmd): string => c.group;

describe('palette ranking', () => {
  it('leaves the settings out without a query and puts the recent commands first', () => {
    expect(rankCmds(CMDS, '', group, ['d', 'b']).map((c) => c.id)).toEqual(['d', 'b', 'a']);
  });

  it('needs every typed word in the label or the group, settings included', () => {
    expect(rankCmds(CMDS, 'pace', group, []).map((c) => c.id)).toEqual(['c']);
    expect(rankCmds(CMDS, 'timer reset', group, []).map((c) => c.id)).toEqual(['b']);
    expect(rankCmds(CMDS, 'nothing here', group, [])).toEqual([]);
  });
});

describe('the palette, the shortcut sheet and the settings key', () => {
  useNotesPage();

  it('opens on Ctrl+K, filters, marks the words and runs the command on Enter', () => {
    boot();
    key('k', { ctrlKey: true });
    const input = $<HTMLInputElement>('.pnx-ui-modal.palette input');
    expect(input.closest('.pnx-ui-ovl')?.classList.contains('open')).toBe(true);
    input.value = 'black';
    input.dispatchEvent(new Event('input'));
    expect($$('.pnx-ui-pitem')[0]?.querySelector('mark')?.textContent.toLowerCase()).toBe('black');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(input.closest('.pnx-ui-ovl')?.classList.contains('open')).toBe(false);
  });

  it('shows the empty state when nothing matches', () => {
    boot();
    key('k', { ctrlKey: true });
    const input = $<HTMLInputElement>('.pnx-ui-modal.palette input');
    input.value = 'zzzz qqqq';
    input.dispatchEvent(new Event('input'));
    expect($('.pnx-ui-plist .pnx-ui-empty').textContent).toBe(en['ui.cmd.none']);
  });

  it('opens the shortcut sheet on ? and the settings on comma', () => {
    boot();
    key('?');
    expect($('.pnx-ui-modal.help h2').textContent).toBe(en['ui.cmd.shortcuts']);
    expect($$('.pnx-ui-modal.help .pnx-ui-keys > div').length).toBeGreaterThan(10);
    key(',');
    expect($('.pnx-ui-modal.settings').closest('.pnx-ui-ovl')?.classList.contains('open')).toBe(
      true,
    );
  });

  it('cycles the theme with Shift+D', () => {
    boot();
    key('D', { shiftKey: true });
    expect($$('.pnx-ui-toast > span').at(-1)?.textContent).toBe('Theme: Midnight');
  });
});
