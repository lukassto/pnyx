import { describe, expect, it } from 'vitest';
import { bannerLines } from '../../src/banner/render';
import { RESTORE_CURSOR, showBanner } from '../../src/banner/play';
import type { BannerPlan } from '../../src/banner/types';
import { strip } from '../../src/term/style';

const plan = (over: Partial<BannerPlan> = {}): BannerPlan => ({
  show: true,
  animate: true,
  profile: 'truecolor',
  ground: 'dark',
  compact: false,
  reason: 'terminal',
  ...over,
});
const rig = () => {
  const writes: string[] = [];
  const slept: number[] = [];
  return {
    writes,
    slept,
    io: {
      write: (t: string) => void writes.push(t),
      sleep: (ms: number) => {
        slept.push(ms);
        return Promise.resolve();
      },
    },
  };
};

describe('showBanner', () => {
  it('writes nothing when the plan says skip', async () => {
    const r = rig();
    await showBanner(r.io, plan({ show: false }), '1');
    expect(r.writes).toEqual([]);
  });

  it('prints a static banner between blank lines without touching the cursor', async () => {
    const r = rig();
    await showBanner(r.io, plan({ animate: false }), '1');
    expect(r.writes).toEqual([`\n${bannerLines(plan(), '1').join('\n')}\n\n`]);
    expect(r.slept).toEqual([]);
  });

  it('hides the cursor, writes one synchronized update per frame and restores the cursor', async () => {
    const r = rig();
    await showBanner(r.io, plan(), '1');
    const all = r.writes.join('');
    expect(all).toContain('\u001b[?25l');
    expect(r.writes.at(-1)).toBe(RESTORE_CURSOR);
    expect(r.writes.filter((w) => w.startsWith('\u001b[?2026h')).length).toBeGreaterThan(10);
    expect(r.slept.reduce((a, b) => a + b, 0)).toBeLessThan(800);
    expect(strip(all)).toContain('agent-made slide decks, synced speaker page');
  });

  it('prints the final frame and restores the cursor when aborted', async () => {
    const r = rig();
    const abort = new AbortController();
    abort.abort();
    await showBanner(r.io, plan(), '1', abort.signal);
    expect(r.slept).toEqual([]);
    expect(r.writes.at(-1)).toBe(RESTORE_CURSOR);
    expect(r.writes.join('')).toContain(bannerLines(plan(), '1')[0]?.slice(0, 20));
  });

  it('restores the cursor when the sleep throws', async () => {
    const r = rig();
    const io = { write: r.io.write, sleep: () => Promise.reject(new Error('stop')) };
    await expect(showBanner(io, plan(), '1')).rejects.toThrow('stop');
    expect(r.writes.at(-1)).toBe(RESTORE_CURSOR);
  });
});
