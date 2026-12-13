import { createSettings } from '../../../src/logic/settings';
import { type Core, createCore } from '../../../src/speaker/layouts/core';
import { createEdits } from '../../../src/speaker/layouts/edit';
import { presetTree } from '../../../src/speaker/logic/presets';
import { createPrefStore } from '../../../src/speaker/logic/prefs-store';
import { memoryStorage } from '../../helpers/fakes';

/** A layouts core over in-memory preferences, recording its toasts. */
export function setup(project = 'deck-a') {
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
