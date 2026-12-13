// @vitest-environment happy-dom
import { describe, expect, it, vi } from 'vitest';
import { type CmdPorts, paletteCommands } from '../../src/speaker/palette/commands';
import type { Ui } from '../../src/speaker/ui';
import { testUi } from './settings/helpers';

/** A palette over a page interface with a scriptable talk and recording ports. */
function setup() {
  const { ui: base } = testUi();
  const talk = {
    ...base.talk,
    run: () => 'ready',
    toggle: vi.fn(),
    reset: vi.fn(),
    finish: vi.fn(),
  };
  const ui = { ...base, talk } as unknown as Ui;
  const calls: string[] = [];
  const log = (name: string) => (): void => void calls.push(name);
  const ports = {
    step: (to: string) => calls.push(`step.${to}`),
    setTool: (tool: string) => calls.push(`tool.${tool}`),
    clear: (scope: string) => calls.push(`clear.${scope}`),
    blank: (mode: string) => calls.push(`blank.${mode}`),
    overview: log('overview'),
    edit: log('edit'),
    resetBar: log('resetBar'),
    exportSettings: log('exportSettings'),
    anchor: () => ui.kit.app,
    layouts: {
      save: log('save'),
      revert: log('revert'),
      restorePanels: log('restorePanels'),
      applyPreset: (id: string) => calls.push(`preset.${id}`),
    },
    view: { deck: log('view.deck'), link: log('view.link') },
  } as unknown as CmdPorts;
  return { ui, calls, cmds: paletteCommands(ui, ports) };
}

describe('the palette commands', () => {
  it('lists unique commands with labels for every group, and the view ports given', () => {
    const { cmds } = setup();
    const ids = cmds.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('view.deck');
    expect(ids).not.toContain('view.second');
    expect(cmds.every((c) => c.label !== '')).toBe(true);
    expect(ids.filter((i) => i.startsWith('layout.')).length).toBeGreaterThan(5);
  });

  it('run through the ports and the page interface', () => {
    const { cmds, calls, ui } = setup();
    const opened: string[] = [];
    ui.act.openSettings = (tab) => opened.push(String(tab));
    ui.act.openLayouts = () => opened.push('layouts');
    ui.act.openHelp = () => opened.push('help');
    ui.act.layoutSwitcher = () => opened.push('switcher');
    ui.act.arrange = () => opened.push('arrange');
    for (const c of cmds) c.run();
    expect(calls).toEqual(
      expect.arrayContaining(['step.next', 'step.last', 'tool.pen', 'clear.all', 'blank.white']),
    );
    expect(calls).toEqual(expect.arrayContaining(['overview', 'edit', 'resetBar', 'view.deck']));
    expect(opened).toEqual(
      expect.arrayContaining(['layouts', 'help', 'switcher', 'arrange', 'cues', 'bar', 'sync']),
    );
    expect(ui.prefs.get('dock')).toBe('right');
    expect(ui.prefs.get('nextMode')).toBe('strip');
  });

  it('sets a timer mode and a theme with a toast', () => {
    const { cmds, ui } = setup();
    cmds.find((c) => c.id === 'show.remaining')!.run();
    expect(ui.prefs.get('timerMode')).toBe('remaining');
    cmds.find((c) => c.id === 'theme.paper')!.run();
    expect(ui.prefs.get('theme')).toBe('paper');
    cmds.find((c) => c.id === 'nextToggle')!.run();
    expect(ui.prefs.get('nextMode')).toBe('off');
    cmds.find((c) => c.id === 'nextToggle')!.run();
    expect(ui.prefs.get('nextMode')).toBe('single');
  });
});
