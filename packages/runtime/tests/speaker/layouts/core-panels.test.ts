import { describe, expect, it } from 'vitest';
import { panelsIn } from '../../../src/speaker/logic/tree';
import { setup } from './core-rig';

describe('the layouts core panels', () => {
  it('shows a hidden panel as a tab, hides one again and keeps one main panel', () => {
    const { core, prefs, toasts } = setup();
    core.showPanel('marks', true);
    expect(panelsIn(core.p.model.base())).toContain('marks');
    core.showPanel('marks', true);
    core.showPanel('marks', false);
    expect(panelsIn(core.p.model.base())).not.toContain('marks');
    core.showPanel('slides', false);
    core.showPanel('notes', false);
    core.showPanel('next', false);
    expect(prefs.get('nextMode')).toBe('off');
    core.showPanel('current', false);
    expect(toasts.at(-1)?.msg).toBe('ui.lw.keepOne');
    core.showPanel('next', true);
    expect(prefs.get('nextMode')).toBe('single');
  });

  it('adds a strip when no panel can take the new one, and restores missing panels', () => {
    const { core, prefs } = setup();
    core.showPanel('slides', false);
    core.showPanel('notes', false);
    core.showPanel('marks', true);
    expect(panelsIn(core.p.model.base())).toContain('marks');
    core.restorePanels();
    expect(panelsIn(core.p.model.base())).toContain('notes');
    core.restorePanels();
    expect(prefs.get('minimised')).toEqual([]);
  });

  it('resets to a default layout, else to the built-in one, and reverts to the base', () => {
    const { core, edits, prefs, toasts, undo } = setup();
    core.reset();
    core.swapSides();
    edits.saveNew('Mine', 'user');
    const mine = core.entries().find((e) => e.kind === 'mine')!;
    edits.toggleDefault(mine);
    core.swapSides();
    core.reset();
    expect(prefs.get('layoutId')).toBe(mine.key);
    core.swapSides();
    core.revert();
    expect(toasts.at(-1)?.msg).toContain('ui.lw.reverted');
    undo();
    prefs.set('layoutId', 'unknown');
    core.revert();
    expect(core.name()).toBeTruthy();
    core.use('missing');
    core.use(mine.key);
  });
});
