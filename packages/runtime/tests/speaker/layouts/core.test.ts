import { describe, expect, it } from 'vitest';
import { readLayouts } from '../../../src/logic/my-layouts';
import { createSettings } from '../../../src/logic/settings';
import { type Core, createCore } from '../../../src/speaker/layouts/core';
import { canSaveOver, createEdits, curState } from '../../../src/speaker/layouts/edit';
import { presetTree } from '../../../src/speaker/logic/presets';
import { createPrefStore } from '../../../src/speaker/logic/prefs-store';
import { mirror } from '../../../src/speaker/logic/tree';
import { memoryStorage } from '../../helpers/fakes';

function setup(project = 'deck-a') {
  const storage = memoryStorage();
  const prefs = createPrefStore(storage, () => undefined);
  const settings = createSettings(storage, project);
  const toasts: { msg: string; undo: (() => void) | undefined }[] = [];
  let n = 0;
  const core: Core = createCore({
    prefs,
    settings,
    model: {
      base: () => prefs.get('tree') ?? presetTree(prefs.get('layoutId')),
      commit: (tree, id) => {
        prefs.set('tree', tree);
        if (id !== 'custom') prefs.set('layoutId', id);
      },
    },
    toast: (msg, o) => {
      toasts.push({ msg, undo: o?.undo });
      return () => undefined;
    },
    t: (k, v) => (v ? `${k} ${JSON.stringify(v)}` : k),
    now: () => 1000,
    newId: () => `l${n++}`,
    project: { id: project, name: 'Quarterly review' },
  });
  const undo = () => toasts.at(-1)?.undo?.();
  return { core, edits: createEdits(core), prefs, settings, toasts, undo };
}

describe('saving layouts', () => {
  it('marks a moved preset as changed and saves it as a new layout of the scope, with Undo', () => {
    const { core, edits, prefs, undo } = setup();
    expect(core.isDirty()).toBe(false);
    prefs.set('tree', mirror(presetTree('notes-first')));
    expect(core.isDirty()).toBe(true);
    expect(curState(core).msg).toContain('ui.lw.st.presetDirty');
    expect(canSaveOver(core)).toBe(false);
    edits.saveNew('Lectern', 'project');
    expect(prefs.get('layoutId')).toBe('my:l0');
    expect(prefs.get('recentLay')[0]).toBe('my:l0');
    expect(core.isDirty()).toBe(false);
    expect(core.name()).toBe('Lectern');
    expect(core.base()?.scope).toBe('project');
    undo();
    expect(core.list().items).toEqual([]);
    expect(prefs.get('layoutId')).toBe('notes-first');
  });

  it('saves over its own layout once changed, and reverts', () => {
    const { core, edits, prefs } = setup();
    edits.saveNew('Lectern', 'user');
    prefs.set('dock', 'top');
    expect(canSaveOver(core)).toBe(true);
    expect(curState(core).msg).toContain('lectern.pnyx');
    edits.saveOver();
    expect(core.isDirty()).toBe(false);
    prefs.set('tree', presetTree('stage'));
    expect(core.isDirty()).toBe(true);
    core.revert();
    expect(core.isDirty()).toBe(false);
    expect(prefs.get('dock')).toBe('top');
  });

  it('renames and deletes with Undo, and a deleted pin comes back with Undo', () => {
    const { core, edits, prefs, undo } = setup();
    edits.saveNew('Lectern', 'user');
    const e = () => core.entry('my:l0')!;
    edits.rename(e(), '  Big room ');
    expect(e().name).toBe('Big room');
    undo();
    expect(e().name).toBe('Lectern');
    edits.togglePin('my:l0');
    edits.remove(e());
    expect(core.entry('my:l0')).toBeUndefined();
    expect(prefs.get('pins')).not.toContain('my:l0');
    expect(curState(core).saved).toBe(false);
    undo();
    expect(e().name).toBe('Lectern');
    expect(prefs.get('pins')).toContain('my:l0');
  });

  it('gives a saved name a number when it is taken, and copies a built-in layout as mine', () => {
    const { core, edits } = setup();
    edits.saveNew('Lectern', 'user');
    edits.saveNew('lectern', 'project');
    edits.copy(core.entry('p:stage')!, 'user', false);
    const names = core.list().items.map((i) => i.name);
    expect(names.slice(0, 2)).toEqual(['Lectern', 'lectern 2']);
    expect(names[2]).toMatch(/^ui\.lw\.copyName/);
    expect(core.entry('my:l2')?.scope).toBe('user');
  });

  it('keeps a project layout of another deck out of this one, greyed out', () => {
    const a = setup('deck-a');
    a.edits.saveNew('Workshop', 'project');
    const raw = a.settings.get('myLayouts');
    const b = setup('deck-b');
    b.settings.set('myLayouts', raw);
    b.prefs.set('layoutId', 'my:l0');
    expect(b.core.entry('my:l0')?.scope).toBe('other');
    expect(b.core.base()).toBeNull();
    expect(b.core.name()).toBe('ui.lw.unsaved');
    b.edits.copy(b.core.entry('my:l0')!, 'project', false);
    expect(readLayouts(b.settings.get('myLayouts')).items).toHaveLength(2);
    expect(b.core.entries().filter((e) => e.scope === 'project')).toHaveLength(1);
  });

  it('notes recent layouts when one is used, within the configured count', () => {
    const { core, prefs } = setup();
    for (const id of ['mark', 'stage', 'notes', 'preview', 'next', 'balanced']) core.use(`p:${id}`);
    expect(prefs.get('recentLay')).toEqual([
      'p:balanced',
      'p:next',
      'p:preview',
      'p:notes',
      'p:stage',
    ]);
    expect(prefs.get('layoutId')).toBe('balanced');
  });
});
