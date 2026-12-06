import { describe, expect, it } from 'vitest';
import {
  type EditJob,
  type EditResult,
  type EditStatus,
  createEditQueue,
} from '../../src/logic/edit';
import { fakeClock } from '../helpers/fakes';

const job = (text: string, slideId = 's1'): EditJob => ({
  slideId,
  field: 'notes',
  patch: { text },
});

function make(results: EditResult[] = []) {
  const clock = fakeClock();
  const sent: { job: EditJob; base: string | null }[] = [];
  const statuses: EditStatus[] = [];
  const q = createEditQueue({
    clock,
    send: (j, base) => {
      sent.push({ job: j, base });
      return Promise.resolve(results.shift() ?? { ok: true, baseHash: `h${sent.length}` });
    },
    onStatus: (s) => statuses.push(s),
  });
  return { clock, sent, statuses, q };
}
const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

describe('edit queue', () => {
  it('waits for the debounce and sends only the newest text', async () => {
    const { clock, sent, q, statuses } = make();
    q.change(job('a'));
    clock.advance(500);
    q.change(job('ab'));
    clock.advance(500);
    expect(sent).toHaveLength(0);
    clock.advance(300);
    await settle();
    expect(sent.map((s) => s.job.patch.text)).toEqual(['ab']);
    expect(statuses).toEqual(['dirty', 'dirty', 'saving', 'saved']);
    expect(q.dirty()).toBe(false);
  });
  it('flushes at once on blur', async () => {
    const { sent, q } = make();
    q.change(job('x'));
    await q.flush();
    expect(sent).toHaveLength(1);
  });
  it('sends the hash the server gave, and the next save carries the new one', async () => {
    const { sent, q } = make();
    q.seed('s1', 'notes', 'h0');
    q.change(job('1'));
    await q.flush();
    q.change(job('2'));
    await q.flush();
    expect(sent.map((s) => s.base)).toEqual(['h0', 'h1']);
  });
  it('keeps fields of different slides apart', async () => {
    const { sent, q } = make();
    q.change(job('a', 's1'));
    q.change(job('b', 's2'));
    await q.flush();
    expect(sent.map((s) => s.job.slideId)).toEqual(['s1', 's2']);
  });
  it('reports a conflict, stops, and keeps the job', async () => {
    const { clock, sent, q, statuses } = make([{ ok: false, kind: 'stale' }]);
    q.change(job('mine'));
    await q.flush();
    expect(q.status()).toBe('conflict');
    expect(q.dirty()).toBe(true);
    q.change(job('more'));
    clock.advance(2000);
    await settle();
    expect(sent).toHaveLength(1);
    expect(statuses.at(-1)).toBe('conflict');
    await q.retry();
    expect(sent).toHaveLength(1);
  });
  it('fails, keeps the job and sends it again on retry', async () => {
    const { sent, q } = make([{ ok: false, kind: 'network' }]);
    q.change(job('keep'));
    await q.flush();
    expect(q.status()).toBe('failed');
    expect(q.dirty()).toBe(true);
    await q.retry();
    expect(q.status()).toBe('saved');
    expect(sent.map((s) => s.job.patch.text)).toEqual(['keep', 'keep']);
  });
  it('lets a newer edit replace a failed one', async () => {
    const { sent, q } = make([{ ok: false, kind: 'invalid' }]);
    q.change(job('old'));
    await q.flush();
    q.change(job('new'));
    await q.flush();
    expect(sent.at(-1)?.job.patch.text).toBe('new');
  });
});
