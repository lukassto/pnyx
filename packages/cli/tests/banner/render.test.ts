import { describe, expect, it } from 'vitest';
import { bannerFrames } from '../../src/banner/frames';
import { bannerLines, headerLine } from '../../src/banner/render';
import type { BannerPlan } from '../../src/banner/types';
import { CLI_DEFAULTS } from '../../src/config/defaults';
import { TAGLINE } from '../../src/messages/banner';
import { strip, visibleLength } from '../../src/term/style';

const plan = (over: Partial<BannerPlan> = {}): BannerPlan => ({
  kind: 'full',
  animate: false,
  profile: 'truecolor',
  ground: 'dark',
  unicode: true,
  columns: 99,
  reason: 'terminal',
  ...over,
});
const content = { version: '1.2.3', hint: 'Run pnyx new to start a deck.' };
const text = (p: BannerPlan): string[] => bannerLines(p, content).map(strip);

describe('bannerLines', () => {
  it('is three rows: the mark beside the name, the tagline and the hint', () => {
    const lines = text(plan());
    expect(lines).toEqual([
      '  ▀█▀▀█▀▀▄   pnyx 1.2.3',
      `   █  █▄▄▀   ${TAGLINE}`,
      '  ▄█▄▄█▄     Run pnyx new to start a deck.',
    ]);
  });

  it('has the same text in every profile and no escape codes in mono', () => {
    for (const profile of ['truecolor', '256', '16'] as const)
      expect(text(plan({ profile }))).toEqual(text(plan({ profile: 'mono' })));
    expect(bannerLines(plan({ profile: 'mono' }), content).join('')).not.toContain('\u001b');
  });

  it('paints the mark in the gradient and the version dim', () => {
    const raw = bannerLines(plan(), content);
    expect(raw[0]).toContain('\u001b[38;2;');
    expect(raw[0]).toContain('\u001b[2m1.2.3');
  });

  it('never gets wider than its columns, so a row cannot wrap', () => {
    for (const columns of [20, 40, 60, 79]) {
      const lines = bannerLines(plan({ columns }), content);
      expect(lines.every((l) => visibleLength(l) <= columns)).toBe(true);
    }
    expect(text(plan({ columns: 50 }))[1]).toContain('agent-made slide decks');
    expect(text(plan({ columns: 50 }))[1]).not.toContain('synced');
  });

  it('leaves the mark out without Unicode', () => {
    const lines = text(plan({ unicode: false }));
    expect(lines[0]).toBe('  pnyx 1.2.3');
    expect(lines.join('')).toMatch(/^[\x20-\x7e]+$/);
  });

  it('has a one-line header for later commands of the session, ASCII when asked', () => {
    expect(strip(headerLine(plan(), '1.2.3'))).toBe('  ◆ pnyx 1.2.3');
    expect(strip(headerLine(plan({ unicode: false }), '1.2.3'))).toBe('  * pnyx 1.2.3');
  });
});

describe('bannerFrames', () => {
  it('is one frame when not animated', () => {
    expect(bannerFrames(plan(), content)).toHaveLength(1);
  });

  it('reveals the mark from the left within the reveal time and ends on the finished banner', () => {
    const frames = bannerFrames(plan({ animate: true }), content);
    const B = CLI_DEFAULTS.banner;
    expect(frames.length).toBe(Math.ceil(B.revealMs / B.stepMs) + 1);
    expect(strip(frames[0]?.lines[0] ?? '').trim()).toBe('');
    expect(frames.at(-1)?.lines).toEqual(bannerLines(plan({ animate: true }), content));
    expect(frames.every((f) => f.t <= B.revealMs)).toBe(true);
  });
});
