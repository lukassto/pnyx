import { describe, expect, it } from 'vitest';
import { CLI_DEFAULTS } from '../../src/config/defaults';
import { bannerFrames } from '../../src/banner/frames';
import { bannerLines, fullWidth } from '../../src/banner/render';
import type { BannerPlan } from '../../src/banner/types';
import { TAGLINE } from '../../src/messages/banner';
import { strip } from '../../src/term/style';

const plan = (over: Partial<BannerPlan> = {}): BannerPlan => ({
  show: true,
  animate: false,
  profile: 'truecolor',
  ground: 'dark',
  compact: false,
  reason: 'terminal',
  ...over,
});
const ESC = '\u001b';
const text = (p: BannerPlan): string[] => bannerLines(p, '1.2.3').map(strip);

describe('bannerLines', () => {
  it('draws the mark with the wordmark and the tagline, indented by the margin', () => {
    const lines = text(plan());
    expect(lines).toHaveLength(11);
    expect(lines.every((l) => l.startsWith(' '.repeat(CLI_DEFAULTS.banner.margin)))).toBe(true);
    expect(lines.join('\n')).toContain(TAGLINE);
    expect(lines[0]).toContain('██████████████▄');
  });

  it('has the same glyphs in every profile and no escape codes in mono', () => {
    const base = text(plan());
    for (const profile of ['256', '16', 'mono'] as const)
      expect(text(plan({ profile }))).toEqual(base);
    expect(bannerLines(plan({ profile: 'mono' }), '1').join('')).not.toContain(ESC);
  });

  it('uses 24 bit colour for the wordmark, a mint ramp for 256 and basic colours for 16', () => {
    const joined = (profile: BannerPlan['profile']): string =>
      bannerLines(plan({ profile }), '1').join('\n');
    expect(joined('truecolor')).toContain(`${ESC}[38;2;`);
    // eslint-disable-next-line no-control-regex
    expect(joined('256')).toMatch(/\u001b\[38;5;(36|43|79|115|122)m/);
    expect(joined('256')).not.toContain('38;2;');
    // eslint-disable-next-line no-control-regex
    expect(joined('16')).toMatch(/\u001b\[(36|96)m/);
    expect(joined('16')).not.toContain('38;');
  });

  it('shows the tagline dim and closes every style at the end of a row', () => {
    for (const line of bannerLines(plan(), '1')) expect(line.endsWith(`${ESC}[0m`)).toBe(true);
    expect(bannerLines(plan(), '1').join('')).toContain(`${ESC}[2m`);
  });

  it('uses darker teal stops on a light ground', () => {
    const dark = bannerLines(plan(), '1').join('');
    const light = bannerLines(plan({ ground: 'light' }), '1').join('');
    expect(light).not.toBe(dark);
  });

  it('draws the compact mark, the version and the short tagline under the column limit', () => {
    const lines = text(plan({ compact: true }));
    expect(lines).toHaveLength(5);
    expect(lines.join('\n')).toContain('pnyx 1.2.3');
    expect(lines.join('\n')).toContain('agent-made slide decks');
    expect(Math.max(...lines.map((l) => Array.from(l).length))).toBeLessThan(
      CLI_DEFAULTS.term.compactColumns,
    );
  });

  it('knows how wide the full banner is', () => {
    expect(fullWidth()).toBe(Math.max(...text(plan()).map((l) => Array.from(l).length)));
  });
});

describe('bannerFrames', () => {
  const frames = bannerFrames(plan({ animate: true }), '1');

  it('has 25 steps of 30 ms, the last one at 720 ms, under 800 ms in total', () => {
    expect(frames).toHaveLength(25);
    expect(frames.at(-1)?.t).toBe(CLI_DEFAULTS.banner.totalMs);
    expect(frames.at(-1)?.t).toBeLessThan(800);
    expect(frames[1]?.t).toBe(CLI_DEFAULTS.banner.stepMs);
  });

  it('starts empty, builds up and ends with the finished banner', () => {
    // Only the foot of the mark is there at the start.
    expect(frames[0]?.lines.map(strip).join('').replaceAll(' ', '')).toBe('█████████████');
    const ink = frames.map((f) => strip(f.lines.join('')).replaceAll(' ', '').length);
    expect(ink.every((n, i) => i === 0 || n >= (ink[i - 1] ?? 0))).toBe(true);
    expect(frames.at(-1)?.lines).toEqual(bannerLines(plan(), '1'));
  });

  it('has a single frame for mono and for compact', () => {
    expect(bannerFrames(plan({ profile: 'mono' }), '1')).toHaveLength(1);
    expect(bannerFrames(plan({ compact: true }), '1')).toHaveLength(1);
  });
});
