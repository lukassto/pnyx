import { describe, expect, it } from 'vitest';
import { bannerLines } from '../../src/banner/render';
import { RESTORE_CURSOR, showBanner } from '../../src/banner/play';
import type { BannerPlan } from '../../src/banner/types';
import { strip } from '../../src/term/style';

const plan = (over: Partial<BannerPlan> = {}): BannerPlan => ({
  kind: 'full',
  animate: true,
  profile: 'truecolor',
  ground: 'dark',
  unicode: true,
  columns: 99,
  reason: 'terminal',
  ...over,
});
const content = { version: '1', hint: '' };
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
  it('writes nothing when the plan says none', async () => {
    const r = rig();
    await showBanner(r.io, plan({ kind: 'none' }), content);
    expect(r.writes).toEqual([]);
  });

  it('prints one header line for a later command of the session', async () => {
    const r = rig();
    await showBanner(r.io, plan({ kind: 'header', profile: 'mono' }), content);
    expect(r.writes).toEqual(['  ◆ pnyx 1\n\n']);
  });

  it('prints a static banner between blank lines without touching the cursor', async () => {
    const r = rig();
    await showBanner(r.io, plan({ animate: false }), content);
    expect(r.writes).toEqual([`\n${bannerLines(plan(), content).join('\n')}\n\n`]);
    expect(r.slept).toEqual([]);
  });

  it('moves up by the same row count in every frame, hides and restores the cursor', async () => {
    const r = rig();
    await showBanner(r.io, plan(), content);
    const all = r.writes.join('');
    const rows = bannerLines(plan(), content).length;
    expect(all).toContain('\u001b[?25l');
    expect(r.writes.at(-1)).toBe(RESTORE_CURSOR);
    const frames = r.writes.filter((w) => w.startsWith('\u001b[?2026h\r'));
    expect(frames.length).toBeGreaterThan(5);
    for (const f of frames.slice(0, -1)) {
      expect(f.split('\n')).toHaveLength(rows);
      expect(f).toContain(`\u001b[${rows - 1}A`);
    }
    expect(r.slept.reduce((a, b) => a + b, 0)).toBeLessThan(500);
    expect(strip(all)).toContain('agent-made slide decks, synced speaker page');
  });

  it('prints the final frame and restores the cursor when aborted', async () => {
    const r = rig();
    const abort = new AbortController();
    abort.abort();
    await showBanner(r.io, plan(), content, abort.signal);
    expect(r.slept).toEqual([]);
    expect(r.writes.at(-1)).toBe(RESTORE_CURSOR);
    expect(strip(r.writes.join(''))).toContain('pnyx 1');
  });

  it('restores the cursor when the sleep throws', async () => {
    const r = rig();
    const io = { write: r.io.write, sleep: () => Promise.reject(new Error('stop')) };
    await expect(showBanner(io, plan(), content)).rejects.toThrow('stop');
    expect(r.writes.at(-1)).toBe(RESTORE_CURSOR);
  });
});
