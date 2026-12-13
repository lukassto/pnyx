import type { FileChange, FileScope, LayoutFiles } from '../../src/logic/layout-files';

/** A server in memory: two folders of payloads, and a switch that makes the next change fail. */
export function fakeFiles(
  seed: Partial<Record<FileScope, Record<string, Record<string, unknown>>>> = {},
) {
  const dirs: Record<FileScope, Map<string, Record<string, unknown>>> = {
    user: new Map(Object.entries(seed.user ?? {})),
    project: new Map(Object.entries(seed.project ?? {})),
  };
  const log: FileChange[] = [];
  let failNext = false;
  const files: LayoutFiles = {
    list: () =>
      Promise.resolve({
        dirs: { user: '~/u/', project: './p/' },
        items: (['user', 'project'] as const).flatMap((scope) =>
          [...dirs[scope]].map(([file, layout]) => ({ scope, file, layout })),
        ),
        invalid: [],
      }),
    change: (c) => {
      log.push(c);
      if (failNext) {
        failNext = false;
        return Promise.resolve({ ok: false, kind: 'network' });
      }
      const d = dirs[c.scope];
      if (c.op === 'write') {
        if (!c.replace && d.has(c.file)) return Promise.resolve({ ok: false, kind: 'exists' });
        d.set(c.file, c.layout);
      } else if (c.op === 'delete') d.delete(c.file);
      else if (c.op === 'rename') {
        d.set(c.to, d.get(c.file)!);
        d.delete(c.file);
      } else {
        dirs[c.to].set(c.file, d.get(c.file)!);
        d.delete(c.file);
      }
      return Promise.resolve({ ok: true });
    },
  };
  return { files, dirs, log, fail: () => void (failNext = true) };
}
