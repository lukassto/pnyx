import { describe, expect, it } from 'vitest';
import { readSession, removeSession, writeSession } from '../../src/services/session-file';
import { makeDeps } from '../../src/testing/deps';

describe('session file', () => {
  it('writes, reads while the process runs and removes the file', async () => {
    const { deps } = makeDeps({});
    const live = { ...deps, system: { ...deps.system, alive: () => true } };
    expect((await writeSession(live, { port: 4000, token: 't', lan: false })).ok).toBe(true);
    const read = await readSession(live);
    expect(read).toMatchObject({ ok: true, value: { port: 4000, token: 't', pid: 4242 } });
    await removeSession(live);
    expect(await readSession(live)).toEqual({ ok: true, value: undefined });
  });
  it('ignores a leftover file of a process that is gone and files of another kind', async () => {
    const { deps } = makeDeps({});
    await writeSession(deps, { port: 1, token: 't', lan: false });
    expect(await readSession(deps)).toEqual({ ok: true, value: undefined });
    const other = makeDeps({ '.pnyx/session.pnyx': 'not json' });
    expect(await readSession(other.deps)).toEqual({ ok: true, value: undefined });
  });
});
