import { describe, expect, it } from 'vitest';
import type { LayoutFileList } from '../../../src/logic/layout-files';
import type { SavedLayout } from '../../../src/logic/my-layouts';
import {
  type FileRef,
  freeFile,
  itemsOf,
  payloadOf,
  planChanges,
} from '../../../src/speaker/layouts/files';

const TREE = { v: 1, root: { area: ['current', 'notes'], tabs: true } } as const;
const item = (id: string, name: string, scope = 'user', extra = {}): SavedLayout => ({
  id,
  name,
  tree: TREE,
  meta: { scope, project: scope === 'project' ? 'deck-a' : '', speaker: true, ...extra },
});
const PROJECT = { id: 'deck-a', name: 'Review' };

describe('layout files as saved layouts', () => {
  it('reads the files of both scopes with their id, scope, path and the browser side', () => {
    const list: LayoutFileList = {
      dirs: { user: '~/.config/pnyx/presenter-layouts/', project: './presenter-layouts/' },
      items: [
        {
          scope: 'user',
          file: 'talk.pnyx',
          layout: { name: 'Talk', id: 'l1', tree: TREE, dock: 'top' },
        },
        { scope: 'project', file: 'copy.pnyx', layout: { name: 'Copy', id: 'l1', tree: TREE } },
        {
          scope: 'project',
          file: 'bad.pnyx',
          layout: { name: 'Bad', tree: { v: 1, root: { area: ['slides'] } } },
        },
      ],
      invalid: [],
    };
    const { items, refs } = itemsOf(list, PROJECT, { default: null, used: { l1: 5 } });
    expect(items.map((i) => i.id)).toEqual(['l1', 'f-project-copy']);
    expect(items[0]?.meta).toMatchObject({
      scope: 'user',
      dock: 'top',
      used: 5,
      path: '~/.config/pnyx/presenter-layouts/talk.pnyx',
    });
    expect(items[1]?.meta).toMatchObject({ scope: 'project', project: 'deck-a' });
    expect(refs.get('f-project-copy')).toEqual({ scope: 'project', file: 'copy.pnyx' });
  });

  it('writes the payload of the kind and leaves the time of use out', () => {
    const p = payloadOf(
      item('l1', 'Talk', 'user', { dock: 'left', used: 9, modified: 3, tags: ['a'] }),
    );
    expect(p).toEqual({
      name: 'Talk',
      id: 'l1',
      tree: TREE,
      dock: 'left',
      tags: ['a'],
      modified: 3,
    });
  });

  it('picks a free file name', () => {
    expect(freeFile('Big Room!', new Set())).toBe('big-room.pnyx');
    expect(freeFile('Big room', new Set(['big-room.pnyx', 'big-room-2.pnyx']))).toBe(
      'big-room-3.pnyx',
    );
    expect(freeFile('../..', new Set())).toBe('layout.pnyx');
  });
});

describe('planning file changes', () => {
  const refs = new Map<string, FileRef>([
    ['l1', { scope: 'user', file: 'talk.pnyx' }],
    ['l2', { scope: 'project', file: 'stage.pnyx' }],
  ]);
  const before = [item('l1', 'Talk'), item('l2', 'Stage', 'project')];

  it('writes a new layout, deletes a removed one and writes nothing for a time of use', () => {
    const after = [item('l1', 'Talk', 'user', { used: 77 }), item('l3', 'Stage', 'project')];
    const plan = planChanges(before, after, refs);
    expect(plan.changes).toEqual([
      { op: 'delete', scope: 'project', file: 'stage.pnyx' },
      { op: 'write', scope: 'project', file: 'stage.pnyx', layout: payloadOf(after[1]!) },
    ]);
    expect(plan.refs.get('l3')).toEqual({ scope: 'project', file: 'stage.pnyx' });
  });

  it('renames on a new name and writes the name into the file', () => {
    const after = [item('l1', 'Big room'), before[1]!];
    const plan = planChanges(before, after, refs);
    expect(plan.changes).toEqual([
      { op: 'rename', scope: 'user', file: 'talk.pnyx', to: 'big-room.pnyx' },
      {
        op: 'write',
        scope: 'user',
        file: 'big-room.pnyx',
        layout: payloadOf(after[0]!),
        replace: true,
      },
    ]);
  });

  it('moves to the other scope by writing there first, then deleting', () => {
    const after = [item('l1', 'Talk', 'project'), before[1]!];
    const plan = planChanges(before, after, refs);
    expect(plan.changes.map((c) => `${c.op}:${c.scope}:${c.file}`)).toEqual([
      'write:project:talk.pnyx',
      'delete:user:talk.pnyx',
    ]);
  });

  it('writes again on a new tree or toolbar edge, and plans nothing when nothing changed', () => {
    expect(planChanges(before, before, refs).changes).toEqual([]);
    const after = [item('l1', 'Talk', 'user', { dock: 'right' }), before[1]!];
    expect(planChanges(before, after, refs).changes).toMatchObject([
      { op: 'write', file: 'talk.pnyx', replace: true },
    ]);
  });
});
